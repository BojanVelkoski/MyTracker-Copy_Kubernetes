package bojan.mytracker.application.dto;

import bojan.mytracker.domain.model.AppUser;

public record UserDto(Long id, String username) {
    public static UserDto from(AppUser u) {
        return new UserDto(u.getId(), u.getUsername());
    }
}
