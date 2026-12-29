package bojan.mytracker.application.dto;

import bojan.mytracker.domain.repository.ImageInfo;

public record ImageDto(String id, String filename, String day, Long folderId, boolean inNotebook, String createdAt) {
    public static ImageDto from(ImageInfo i) {
        return new ImageDto(i.id().toString(), i.filename(), i.day() == null ? null : i.day().toString(),
                i.folderId(), i.inNotebook(), i.createdAt().toString());
    }
}
