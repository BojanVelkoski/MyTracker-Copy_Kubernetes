package bojan.mytracker.domain.model;

import jakarta.persistence.*;

import java.time.Duration;
import java.time.Instant;

/** A login session. */
@Entity
@Table(name = "auth_token")
public class AuthToken {
    public static final Duration LIFETIME = Duration.ofDays(30);

    @Id
    @Column(length = 64)
    private String token;

    @Column(nullable = false)
    private Long userId;

    private Instant createdAt = Instant.now();

    protected AuthToken() {
    }

    public AuthToken(String token, Long userId) {
        this.token = token;
        this.userId = userId;
    }

    public boolean isExpired(Instant now) {
        return createdAt.plus(LIFETIME).isBefore(now);
    }

    public String getToken() { return token; }
    public Long getUserId() { return userId; }
    public Instant getCreatedAt() { return createdAt; }
}
