package bojan.mytracker.domain.model;

import bojan.mytracker.domain.exception.ValidationException;
import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "app_user")
public class AppUser {
    public static final int MIN_USERNAME = 3;
    public static final int MAX_USERNAME = 100;
    public static final int MIN_PASSWORD = 6;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = MAX_USERNAME)
    private String username;

    @Column(nullable = false)
    private String passwordHash;

    private Instant createdAt = Instant.now();

    protected AppUser() {
    }

    /** @param passwordHash an already hashed password; the raw one is checked with {@link #validatePassword}. */
    public AppUser(String username, String passwordHash) {
        this.username = normalizeUsername(username);
        this.passwordHash = passwordHash;
    }

    public static String normalizeUsername(String username) {
        String u = username == null ? "" : username.trim();
        if (u.length() < MIN_USERNAME || u.length() > MAX_USERNAME) {
            throw new ValidationException("Корисничкото име мора да има од " + MIN_USERNAME + " до " + MAX_USERNAME + " знаци.");
        }
        return u;
    }

    public static void validatePassword(String rawPassword) {
        if (rawPassword == null || rawPassword.length() < MIN_PASSWORD) {
            throw new ValidationException("Лозинката мора да има барем " + MIN_PASSWORD + " знаци.");
        }
    }

    public Long getId() { return id; }
    public String getUsername() { return username; }
    public String getPasswordHash() { return passwordHash; }
    public Instant getCreatedAt() { return createdAt; }
}
