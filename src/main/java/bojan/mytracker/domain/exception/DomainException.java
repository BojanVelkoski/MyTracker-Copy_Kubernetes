package bojan.mytracker.domain.exception;

/** Base class for business-rule violations; the web layer turns them into HTTP errors. */
public abstract class DomainException extends RuntimeException {
    protected DomainException(String message) {
        super(message);
    }
}
