package bojan.mytracker.domain.model;

import jakarta.persistence.*;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/** What the user wrote for one calendar day: notes, meals and supplements. */
@Entity
@Table(name = "day_entry", uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "day"}))
public class DayEntry {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "day", nullable = false)
    private LocalDate day;

    @Column(columnDefinition = "text")
    private String notes = "";

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "day_meal", joinColumns = @JoinColumn(name = "day_entry_id"))
    @OrderColumn(name = "position")
    @Column(name = "text", columnDefinition = "text")
    private List<String> meals = new ArrayList<>();

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "day_supplement", joinColumns = @JoinColumn(name = "day_entry_id"))
    @OrderColumn(name = "position")
    @Column(name = "text", columnDefinition = "text")
    private List<String> supplements = new ArrayList<>();

    protected DayEntry() {
    }

    public DayEntry(Long userId, LocalDate day) {
        this.userId = userId;
        this.day = day;
    }

    /** True when there is anything worth keeping; an empty day is not stored. */
    public static boolean hasContent(String notes, List<String> meals, List<String> supplements) {
        return (notes != null && !notes.isBlank()) || !filled(meals).isEmpty() || !filled(supplements).isEmpty();
    }

    /** Replaces the content. Empty fields in the lists are kept, so the user's open rows stay in place. */
    public void update(String notes, List<String> meals, List<String> supplements) {
        this.notes = notes == null ? "" : notes;
        replace(this.meals, meals);
        replace(this.supplements, supplements);
    }

    public List<String> filledMeals() { return filled(meals); }
    public List<String> filledSupplements() { return filled(supplements); }

    private static void replace(List<String> target, List<String> source) {
        target.clear();
        if (source != null) source.forEach(s -> target.add(s == null ? "" : s));
    }

    private static List<String> filled(List<String> list) {
        if (list == null) return List.of();
        return list.stream().filter(s -> s != null && !s.isBlank()).map(String::trim).toList();
    }

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public LocalDate getDay() { return day; }
    public String getNotes() { return notes; }
    public List<String> getMeals() { return List.copyOf(meals); }
    public List<String> getSupplements() { return List.copyOf(supplements); }
}
