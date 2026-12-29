package bojan.mytracker.domain.exception;

/** Missing or wrong credentials. */
public class UnauthorizedException extends DomainException {
    public UnauthorizedException(String message) {
        super(message);
    }
}
