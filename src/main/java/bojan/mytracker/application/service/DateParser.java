package bojan.mytracker.application.service;

import bojan.mytracker.domain.exception.ValidationException;

import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.YearMonth;

/** Turns client input into dates, with a business error instead of a parse exception. */
public final class DateParser {
    private DateParser() {
    }

    public static LocalDate day(String iso) {
        try {
            return LocalDate.parse(iso);
        } catch (DateTimeException | NullPointerException e) {
            throw new ValidationException("Невалиден датум: " + iso);
        }
    }

    public static YearMonth month(int year, int month) {
        try {
            return YearMonth.of(year, month);
        } catch (DateTimeException e) {
            throw new ValidationException("Невалиден месец: " + month + "/" + year);
        }
    }
}
