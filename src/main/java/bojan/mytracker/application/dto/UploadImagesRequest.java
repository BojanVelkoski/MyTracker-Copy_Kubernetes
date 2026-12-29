package bojan.mytracker.application.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * Where the uploaded pictures go: a calendar day (date), the notebook (notebook = true, folderId or the root),
 * or nowhere, when they are only embedded in a text file.
 */
public record UploadImagesRequest(List<FileUploadDto> files, LocalDate date, Long folderId, boolean notebook) {
}
