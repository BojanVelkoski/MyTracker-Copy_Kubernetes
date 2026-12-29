package bojan.mytracker.domain.repository;

import bojan.mytracker.domain.model.DayEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface DayEntryRepository extends JpaRepository<DayEntry, Long> {
    Optional<DayEntry> findByUserIdAndDay(Long userId, LocalDate day);

    List<DayEntry> findByUserIdAndDayBetweenOrderByDayAsc(Long userId, LocalDate from, LocalDate to);

    @Query("select d.day from DayEntry d where d.userId = :userId")
    List<LocalDate> findDays(Long userId);
}
