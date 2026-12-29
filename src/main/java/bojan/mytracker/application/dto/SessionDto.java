package bojan.mytracker.application.dto;

import java.time.Duration;

/** Result of a login or registration: the session token and who it belongs to. */
public record SessionDto(String token, Duration lifetime, UserDto user) {
}
