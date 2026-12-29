package bojan.mytracker.application.service;

import bojan.mytracker.application.dto.DayDto;
import bojan.mytracker.application.dto.SummaryDayDto;
import bojan.mytracker.domain.model.DayEntry;
import bojan.mytracker.domain.repository.DayEntryRepository;
import bojan.mytracker.domain.repository.ImageFileRepository;
import bojan.mytracker.domain.repository.ImageInfo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional
public class DayService {
    private final DayEntryRepository days;
    private final ImageFileRepository images;

    public DayService(DayEntryRepository days, ImageFileRepository images) {
        this.days = days;
        this.images = images;
    }

    /** Every date with notes, meals, supplements or pictures, newest first. */
    @Transactional(readOnly = true)
    public List<String> datesWithContent(Long userId) {
        TreeSet<LocalDate> all = new TreeSet<>(Comparator.reverseOrder());
        all.addAll(days.findDays(userId));
        all.addAll(images.findDays(userId));
        return all.stream().map(LocalDate::toString).toList();
    }

    @Transactional(readOnly = true)
    public DayDto getDay(Long userId, LocalDate day) {
        return days.findByUserIdAndDay(userId, day).map(DayDto::from).orElseGet(() -> DayDto.empty(day));
    }

    /** Stores the day; a day with nothing in it is deleted instead of kept empty. */
    public DayDto saveDay(Long userId, LocalDate day, DayDto input) {
        Optional<DayEntry> existing = days.findByUserIdAndDay(userId, day);
        if (!DayEntry.hasContent(input.notes(), input.meals(), input.supplements())) {
            existing.ifPresent(days::delete);
            return new DayDto(day.toString(), input.notes() == null ? "" : input.notes(),
                    input.meals() == null ? List.of() : input.meals(),
                    input.supplements() == null ? List.of() : input.supplements());
        }
        DayEntry entry = existing.orElseGet(() -> new DayEntry(userId, day));
        entry.update(input.notes(), input.meals(), input.supplements());
        return DayDto.from(days.save(entry));
    }

    /** Built fresh on every call: every day of the month that has something in it, oldest first. */
    @Transactional(readOnly = true)
    public List<SummaryDayDto> summarizeMonth(Long userId, YearMonth month) {
        LocalDate from = month.atDay(1), to = month.atEndOfMonth();
        Map<LocalDate, DayEntry> entries = days.findByUserIdAndDayBetweenOrderByDayAsc(userId, from, to).stream()
                .collect(Collectors.toMap(DayEntry::getDay, e -> e));
        Map<LocalDate, List<String>> pictures = images.findRangeInfo(userId, from, to).stream()
                .collect(Collectors.groupingBy(ImageInfo::day,
                        Collectors.mapping(i -> i.id().toString(), Collectors.toList())));

        TreeSet<LocalDate> all = new TreeSet<>(entries.keySet());
        all.addAll(pictures.keySet());
        return all.stream().map(d -> {
            DayEntry e = entries.get(d);
            return new SummaryDayDto(d.toString(),
                    e == null ? "" : e.getNotes(),
                    e == null ? List.of() : e.filledMeals(),
                    e == null ? List.of() : e.filledSupplements(),
                    pictures.getOrDefault(d, List.of()));
        }).toList();
    }
}
