package bojan.mytracker.web.controller;

import bojan.mytracker.application.dto.*;
import bojan.mytracker.application.service.DateParser;
import bojan.mytracker.application.service.ImageService;
import bojan.mytracker.web.security.AuthInterceptor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.Duration;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/images")
public class ImageController {
    private final ImageService imageService;

    public ImageController(ImageService imageService) {
        this.imageService = imageService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public List<ImageDto> upload(@RequestAttribute(AuthInterceptor.USER_ID) Long userId,
                                 @RequestParam("files") List<MultipartFile> files,
                                 @RequestParam(required = false) String date,
                                 @RequestParam(required = false) Long folderId,
                                 @RequestParam(defaultValue = "false") boolean notebook) {
        List<FileUploadDto> uploads = files.stream().map(ImageController::toUpload).toList();
        var request = new UploadImagesRequest(uploads,
                date == null || date.isBlank() ? null : DateParser.day(date), folderId, notebook);
        return imageService.upload(userId, request);
    }

    @GetMapping
    public List<ImageDto> forDay(@RequestAttribute(AuthInterceptor.USER_ID) Long userId, @RequestParam String date) {
        return imageService.forDay(userId, DateParser.day(date));
    }

    @GetMapping("/notebook")
    public List<ImageDto> notebook(@RequestAttribute(AuthInterceptor.USER_ID) Long userId) {
        return imageService.inNotebook(userId);
    }

    @GetMapping("/{id}/raw")
    public ResponseEntity<byte[]> raw(@RequestAttribute(AuthInterceptor.USER_ID) Long userId, @PathVariable UUID id) {
        ImageContentDto img = imageService.content(userId, id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(img.contentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePrivate())
                .body(img.data());
    }

    @PutMapping("/{id}/move")
    public ImageDto move(@RequestAttribute(AuthInterceptor.USER_ID) Long userId, @PathVariable UUID id,
                         @RequestBody MoveImageRequest body) {
        return imageService.move(userId, id, body);
    }

    @DeleteMapping("/{id}")
    public void delete(@RequestAttribute(AuthInterceptor.USER_ID) Long userId, @PathVariable UUID id) {
        imageService.delete(userId, id);
    }

    private static FileUploadDto toUpload(MultipartFile f) {
        try {
            return new FileUploadDto(f.getOriginalFilename(), f.getContentType(), f.getBytes());
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
