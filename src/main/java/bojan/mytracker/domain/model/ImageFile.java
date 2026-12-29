package bojan.mytracker.domain.model;

import bojan.mytracker.domain.exception.ValidationException;
import jakarta.persistence.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/**
 * An uploaded picture. It belongs to a calendar day (day != null), to the notebook
 * (inNotebook = true, folderId null = root), or is only embedded in a text file.
 */
@Entity
@Table(name = "image_file")
public class ImageFile {
    @Id
    private UUID id = UUID.randomUUID();

    @Column(nullable = false)
    private Long userId;

    private String filename;
    private String contentType;

    @Column(name = "day")
    private LocalDate day;

    private Long folderId;

    private boolean inNotebook;

    @Column(nullable = false)
    private byte[] data;

    private Instant createdAt = Instant.now();

    protected ImageFile() {
    }

    public ImageFile(Long userId, String filename, String contentType, byte[] data) {
        if (!isImage(contentType)) throw new ValidationException("Само слики се дозволени.");
        if (data == null || data.length == 0) throw new ValidationException("Сликата е празна.");
        this.userId = userId;
        this.filename = filename;
        this.contentType = contentType;
        this.data = data;
    }

    public static boolean isImage(String contentType) {
        return contentType != null && contentType.startsWith("image/");
    }

    public void attachToDay(LocalDate day) {
        this.day = day;
    }

    /** @param folder the notebook folder, or null for the notebook root */
    public void placeInNotebook(NoteNode folder) {
        if (folder != null && !folder.isFolder()) throw new ValidationException("Тоа не е папка.");
        this.inNotebook = true;
        this.folderId = folder == null ? null : folder.getId();
    }

    public UUID getId() { return id; }
    public Long getUserId() { return userId; }
    public String getFilename() { return filename; }
    public String getContentType() { return contentType; }
    public LocalDate getDay() { return day; }
    public Long getFolderId() { return folderId; }
    public boolean isInNotebook() { return inNotebook; }
    public byte[] getData() { return data; }
    public Instant getCreatedAt() { return createdAt; }
}
