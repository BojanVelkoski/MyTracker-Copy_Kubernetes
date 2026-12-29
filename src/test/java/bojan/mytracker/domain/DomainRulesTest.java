package bojan.mytracker.domain;

import bojan.mytracker.domain.exception.ValidationException;
import bojan.mytracker.domain.model.AppUser;
import bojan.mytracker.domain.model.DayEntry;
import bojan.mytracker.domain.model.ImageFile;
import bojan.mytracker.domain.model.NoteNode;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class DomainRulesTest {

    @Test
    void emptyDayHasNoContent() {
        assertFalse(DayEntry.hasContent("  ", List.of("", " "), Arrays.asList((String) null)));
        assertTrue(DayEntry.hasContent("", List.of("", "Јаболко"), List.of()));
    }

    @Test
    void dayKeepsRowsButSummaryUsesOnlyFilledOnes() {
        DayEntry day = new DayEntry(1L, LocalDate.of(2026, 12, 1));
        day.update(null, List.of(" Каша ", ""), Arrays.asList("Витамин Д", null));
        assertEquals("", day.getNotes());
        assertEquals(List.of(" Каша ", ""), day.getMeals());
        assertEquals(List.of("Каша"), day.filledMeals());
        assertEquals(List.of("Витамин Д"), day.filledSupplements());
    }

    @Test
    void nodeNamesAreCheckedAndDefaulted() {
        assertEquals("Нова папка", new NoteNode(1L, null, NoteNode.Type.FOLDER, " ").getName());
        NoteNode file = new NoteNode(1L, null, NoteNode.Type.FILE, "  Рецепт ");
        assertEquals("Рецепт", file.getName());
        assertThrows(ValidationException.class, () -> file.rename(""));
    }

    @Test
    void folderHasNoContentAndFileIsNoParent() {
        NoteNode folder = new NoteNode(1L, null, NoteNode.Type.FOLDER, "Папка");
        NoteNode file = new NoteNode(1L, null, NoteNode.Type.FILE, "Фајл");
        assertThrows(ValidationException.class, () -> folder.writeContent("<b>x</b>"));
        assertThrows(ValidationException.class, () -> folder.moveTo(file));
    }

    @Test
    void onlyNonEmptyImagesAreAccepted() {
        assertThrows(ValidationException.class, () -> new ImageFile(1L, "a.txt", "text/plain", new byte[]{1}));
        assertThrows(ValidationException.class, () -> new ImageFile(1L, "a.png", "image/png", new byte[0]));
        ImageFile img = new ImageFile(1L, "a.png", "image/png", new byte[]{1});
        img.placeInNotebook(null);
        assertTrue(img.isInNotebook());
        assertNull(img.getFolderId());
    }

    @Test
    void usernameAndPasswordRules() {
        assertEquals("ana", AppUser.normalizeUsername("  ana "));
        assertThrows(ValidationException.class, () -> AppUser.normalizeUsername("ab"));
        assertThrows(ValidationException.class, () -> AppUser.validatePassword("12345"));
    }
}
