package bojan.mytracker.application.dto;

import java.util.List;

/** One day in the month summary; empty meal and supplement fields are left out. */
public record SummaryDayDto(String date, String notes, List<String> meals, List<String> supplements,
                            List<String> imageIds) {
}
