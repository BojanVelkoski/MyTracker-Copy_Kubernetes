package bojan.mytracker.application.service;

import bojan.mytracker.application.dto.CredentialsDto;
import bojan.mytracker.application.dto.SessionDto;
import bojan.mytracker.application.dto.UserDto;
import bojan.mytracker.domain.exception.ConflictException;
import bojan.mytracker.domain.exception.UnauthorizedException;
import bojan.mytracker.domain.model.AppUser;
import bojan.mytracker.domain.model.AuthToken;
import bojan.mytracker.domain.repository.AppUserRepository;
import bojan.mytracker.domain.repository.AuthTokenRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Optional;

@Service
@Transactional
public class AuthService {
    private static final SecureRandom RANDOM = new SecureRandom();

    private final AppUserRepository users;
    private final AuthTokenRepository tokens;
    private final PasswordEncoder encoder;

    public AuthService(AppUserRepository users, AuthTokenRepository tokens, PasswordEncoder encoder) {
        this.users = users;
        this.tokens = tokens;
        this.encoder = encoder;
    }

    public SessionDto register(CredentialsDto credentials) {
        String username = AppUser.normalizeUsername(credentials.username());
        AppUser.validatePassword(credentials.password());
        if (users.findByUsernameIgnoreCase(username).isPresent()) {
            throw new ConflictException("Корисничкото име е зафатено.");
        }
        AppUser user = users.save(new AppUser(username, encoder.encode(credentials.password())));
        return startSession(user);
    }

    public SessionDto login(CredentialsDto credentials) {
        String username = credentials.username() == null ? "" : credentials.username().trim();
        AppUser user = users.findByUsernameIgnoreCase(username)
                .filter(u -> credentials.password() != null && encoder.matches(credentials.password(), u.getPasswordHash()))
                .orElseThrow(() -> new UnauthorizedException("Погрешно корисничко име или лозинка."));
        return startSession(user);
    }

    public void logout(String token) {
        if (token != null) tokens.deleteById(token);
    }

    /** The user id of a valid session; expired sessions are removed. */
    public Optional<Long> authenticate(String token) {
        if (token == null || token.isBlank()) return Optional.empty();
        Optional<AuthToken> found = tokens.findById(token);
        if (found.isPresent() && found.get().isExpired(Instant.now())) {
            tokens.delete(found.get());
            return Optional.empty();
        }
        return found.map(AuthToken::getUserId);
    }

    @Transactional(readOnly = true)
    public UserDto currentUser(Long userId) {
        return users.findById(userId).map(UserDto::from)
                .orElseThrow(() -> new UnauthorizedException("Корисникот не постои."));
    }

    private SessionDto startSession(AppUser user) {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String token = HexFormat.of().formatHex(bytes);
        tokens.save(new AuthToken(token, user.getId()));
        return new SessionDto(token, AuthToken.LIFETIME, UserDto.from(user));
    }
}
