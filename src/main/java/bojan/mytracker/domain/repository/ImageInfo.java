package bojan.mytracker.domain.repository;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/** Read model of a picture without its bytes, so lists stay light. */
public record ImageInfo(UUID id, String filename, LocalDate day, Long folderId, boolean inNotebook, Instant createdAt) {
}
