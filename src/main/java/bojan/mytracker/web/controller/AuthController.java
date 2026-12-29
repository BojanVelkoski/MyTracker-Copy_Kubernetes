package bojan.mytracker.web.controller;

import bojan.mytracker.application.dto.CredentialsDto;
import bojan.mytracker.application.dto.SessionDto;
import bojan.mytracker.application.dto.UserDto;
import bojan.mytracker.application.service.AuthService;
import bojan.mytracker.web.security.AuthInterceptor;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public UserDto register(@RequestBody CredentialsDto credentials, HttpServletResponse response) {
        return withCookie(authService.register(credentials), response);
    }

    @PostMapping("/login")
    public UserDto login(@RequestBody CredentialsDto credentials, HttpServletResponse response) {
        return withCookie(authService.login(credentials), response);
    }

    @PostMapping("/logout")
    public void logout(HttpServletRequest request, HttpServletResponse response) {
        authService.logout(AuthInterceptor.extractToken(request));
        response.addHeader(HttpHeaders.SET_COOKIE, cookie("", Duration.ZERO).toString());
    }

    @GetMapping("/me")
    public UserDto me(@RequestAttribute(AuthInterceptor.USER_ID) Long userId) {
        return authService.currentUser(userId);
    }

    private static UserDto withCookie(SessionDto session, HttpServletResponse response) {
        response.addHeader(HttpHeaders.SET_COOKIE, cookie(session.token(), session.lifetime()).toString());
        return session.user();
    }

    private static ResponseCookie cookie(String value, Duration maxAge) {
        return ResponseCookie.from(AuthInterceptor.COOKIE, value)
                .httpOnly(true).path("/").sameSite("Lax").maxAge(maxAge).build();
    }
}
