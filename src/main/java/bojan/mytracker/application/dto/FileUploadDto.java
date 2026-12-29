package bojan.mytracker.application.dto;

/** A file as received from the client, independent of the web framework. */
public record FileUploadDto(String filename, String contentType, byte[] data) {
}
