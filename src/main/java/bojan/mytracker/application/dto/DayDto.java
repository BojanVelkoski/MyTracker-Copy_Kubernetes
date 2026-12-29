package bojan.mytracker.application.dto;

import bojan.mytracker.domain.model.DayEntry;

import java.time.LocalDate;
import java.util.List;

/** One calendar day: notes (Белешки), meals (Оброци) and supplements (Суплементи). */
public record DayDto(String date, String notes, List<String> meals, List<String> supplements) {
    public static DayDto from(DayEntry e) {
        return new DayDto(e.getDay().toString(), e.getNotes(), e.getMeals(), e.getSupplements());
    }

    public static DayDto empty(LocalDate day) {
        return new DayDto(day.toString(), "", List.of(), List.of());
    }
}
