package bojan.mytracker.domain.exception;

/** The requested object does not exist or does not belong to the user. */
public class NotFoundException extends DomainException {
    public NotFoundException(String message) {
        super(message);
    }
}
