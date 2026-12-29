package bojan.mytracker.application.service;

import bojan.mytracker.application.dto.*;
import bojan.mytracker.domain.exception.NotFoundException;
import bojan.mytracker.domain.exception.ValidationException;
import bojan.mytracker.domain.model.ImageFile;
import bojan.mytracker.domain.model.NoteNode;
import bojan.mytracker.domain.repository.ImageFileRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class ImageService {
    private final ImageFileRepository images;
    private final NodeService nodeService;

    public ImageService(ImageFileRepository images, NodeService nodeService) {
        this.images = images;
        this.nodeService = nodeService;
    }

    /** Saves the pictures among the files (others are skipped) where the request says. */
    public List<ImageDto> upload(Long userId, UploadImagesRequest request) {
        NoteNode folder = request.folderId() == null ? null : nodeService.requireFolder(userId, request.folderId());
        boolean toNotebook = request.notebook() || folder != null;

        List<ImageFile> saved = request.files().stream()
                .filter(f -> ImageFile.isImage(f.contentType()) && f.data() != null && f.data().length > 0)
                .map(f -> {
                    ImageFile img = new ImageFile(userId, f.filename(), f.contentType(), f.data());
                    if (request.date() != null) img.attachToDay(request.date());
                    if (toNotebook) img.placeInNotebook(folder);
                    return images.save(img);
                })
                .toList();
        if (saved.isEmpty()) throw new ValidationException("Нема валидни слики.");
        return saved.stream().map(i -> info(userId, i.getId())).toList();
    }

    @Transactional(readOnly = true)
    public List<ImageDto> forDay(Long userId, LocalDate day) {
        return images.findDayInfo(userId, day).stream().map(ImageDto::from).toList();
    }

    @Transactional(readOnly = true)
    public List<ImageDto> inNotebook(Long userId) {
        return images.findNotebookInfo(userId).stream().map(ImageDto::from).toList();
    }

    @Transactional(readOnly = true)
    public ImageContentDto content(Long userId, UUID id) {
        ImageFile img = find(userId, id);
        return new ImageContentDto(img.getContentType(), img.getData());
    }

    /** Puts the picture into a notebook folder (null = root). */
    public ImageDto move(Long userId, UUID id, MoveImageRequest request) {
        ImageFile img = find(userId, id);
        NoteNode folder = request.folderId() == null ? null : nodeService.requireFolder(userId, request.folderId());
        img.placeInNotebook(folder);
        images.save(img);
        return info(userId, id);
    }

    public void delete(Long userId, UUID id) {
        images.delete(find(userId, id));
    }

    private ImageDto info(Long userId, UUID id) {
        return images.findInfo(userId, id).map(ImageDto::from).orElseThrow(() -> new NotFoundException("Сликата не постои."));
    }

    private ImageFile find(Long userId, UUID id) {
        return images.findByIdAndUserId(id, userId).orElseThrow(() -> new NotFoundException("Сликата не постои."));
    }
}
