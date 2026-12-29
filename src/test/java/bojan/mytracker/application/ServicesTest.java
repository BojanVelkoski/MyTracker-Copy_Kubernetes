package bojan.mytracker.application;

import bojan.mytracker.application.dto.*;
import bojan.mytracker.application.service.AuthService;
import bojan.mytracker.application.service.DayService;
import bojan.mytracker.application.service.ImageService;
import bojan.mytracker.application.service.NodeService;
import bojan.mytracker.domain.exception.ConflictException;
import bojan.mytracker.domain.exception.UnauthorizedException;
import bojan.mytracker.domain.exception.ValidationException;
import bojan.mytracker.domain.model.AppUser;
import bojan.mytracker.domain.model.DayEntry;
import bojan.mytracker.domain.repository.*;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class ServicesTest {
    private static final LocalDate DAY = LocalDate.of(2026, 12, 1);

    private final DayEntryRepository days = mock(DayEntryRepository.class);
    private final ImageFileRepository images = mock(ImageFileRepository.class);
    private final NoteNodeRepository nodes = mock(NoteNodeRepository.class);
    private final DayService dayService = new DayService(days, images);

    @Test
    void savingAnEmptyDayDeletesIt() {
        DayEntry existing = new DayEntry(1L, DAY);
        when(days.findByUserIdAndDay(1L, DAY)).thenReturn(Optional.of(existing));

        dayService.saveDay(1L, DAY, new DayDto(null, " ", List.of(""), List.of()));

        verify(days).delete(existing);
        verify(days, never()).save(any());
    }

    @Test
    void savingADayStoresIt() {
        when(days.findByUserIdAndDay(1L, DAY)).thenReturn(Optional.empty());
        when(days.save(any())).thenAnswer(inv -> inv.getArgument(0));

        DayDto saved = dayService.saveDay(1L, DAY, new DayDto(null, "Белешка", List.of("Каша"), List.of("Омега 3")));

        assertEquals("2026-12-01", saved.date());
        assertEquals(List.of("Каша"), saved.meals());
    }

    @Test
    void summaryJoinsDaysAndPicturesInDateOrder() {
        DayEntry second = new DayEntry(1L, DAY.plusDays(1));
        second.update("Втор", List.of("", "Супа"), List.of("Цинк"));
        when(days.findByUserIdAndDayBetweenOrderByDayAsc(eq(1L), any(), any())).thenReturn(List.of(second));
        var picture = new ImageInfo(java.util.UUID.randomUUID(), "a.png", DAY, null, false, java.time.Instant.now());
        when(images.findRangeInfo(eq(1L), any(), any())).thenReturn(List.of(picture));

        List<SummaryDayDto> summary = dayService.summarizeMonth(1L, YearMonth.of(2026, 12));

        assertEquals(List.of("2026-12-01", "2026-12-02"), summary.stream().map(SummaryDayDto::date).toList());
        assertEquals(List.of(picture.id().toString()), summary.get(0).imageIds());
        assertEquals(List.of("Супа"), summary.get(1).meals());
    }

    @Test
    void registerRejectsTakenNameAndLoginChecksPassword() {
        AppUserRepository users = mock(AppUserRepository.class);
        AuthTokenRepository tokens = mock(AuthTokenRepository.class);
        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
        AuthService auth = new AuthService(users, tokens, encoder);
        AppUser ana = new AppUser("ana", encoder.encode("secret12"));
        when(users.findByUsernameIgnoreCase("ana")).thenReturn(Optional.of(ana));

        assertThrows(ConflictException.class, () -> auth.register(new CredentialsDto("ana", "secret12")));
        assertThrows(UnauthorizedException.class, () -> auth.login(new CredentialsDto("ana", "wrong")));
        SessionDto session = auth.login(new CredentialsDto(" ana ", "secret12"));
        assertEquals(64, session.token().length());
        verify(tokens).save(any());
    }

    @Test
    void uploadWithoutPicturesIsRejected() {
        ImageService imageService = new ImageService(images, new NodeService(nodes, images));
        var request = new UploadImagesRequest(List.of(new FileUploadDto("a.txt", "text/plain", new byte[]{1})),
                null, null, false);
        assertThrows(ValidationException.class, () -> imageService.upload(1L, request));
    }

    @Test
    void unknownNodeTypeIsRejected() {
        NodeService nodeService = new NodeService(nodes, images);
        assertThrows(ValidationException.class, () -> nodeService.create(1L, new CreateNodeRequest(null, "DOC", "x")));
    }
}
