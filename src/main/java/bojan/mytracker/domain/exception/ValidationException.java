package bojan.mytracker.domain.exception;

/** Input breaks a business rule. */
public class ValidationException extends DomainException {
    public ValidationException(String message) {
        super(message);
    }
}
