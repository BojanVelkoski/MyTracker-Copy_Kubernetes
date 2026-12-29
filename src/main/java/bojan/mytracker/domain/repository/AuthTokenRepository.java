package bojan.mytracker.domain.repository;

import bojan.mytracker.domain.model.AuthToken;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AuthTokenRepository extends JpaRepository<AuthToken, String> {
}
