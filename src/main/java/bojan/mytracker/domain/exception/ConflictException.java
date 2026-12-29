package bojan.mytracker.domain.exception;

/** The operation conflicts with existing data (e.g. a taken username). */
public class ConflictException extends DomainException {
    public ConflictException(String message) {
        super(message);
    }
}
