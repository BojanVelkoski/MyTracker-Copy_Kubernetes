package bojan.mytracker.domain.model;

import bojan.mytracker.domain.exception.ValidationException;
import jakarta.persistence.*;

import java.time.Instant;

/** A folder or a rich-text file in the notebook (Тетратка). */
@Entity
@Table(name = "note_node")
public class NoteNode {
    public enum Type {
        FOLDER("Нова папка"), FILE("Нов текст");

        private final String defaultName;

        Type(String defaultName) { this.defaultName = defaultName; }

        public String defaultName() { return defaultName; }
    }

    public static final int MAX_NAME = 255;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long userId;

    /** null = root of the notebook */
    private Long parentId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private Type type;

    @Column(nullable = false)
    private String name;

    @Column(columnDefinition = "text")
    private String content = "";

    private Instant createdAt = Instant.now();
    private Instant updatedAt = Instant.now();

    protected NoteNode() {
    }

    public NoteNode(Long userId, Long parentId, Type type, String name) {
        this.userId = userId;
        this.parentId = parentId;
        this.type = type;
        this.name = (name == null || name.isBlank()) ? type.defaultName() : cleanName(name);
    }

    public boolean isFolder() { return type == Type.FOLDER; }

    public void rename(String newName) {
        this.name = cleanName(newName);
        touch();
    }

    public void writeContent(String html) {
        if (isFolder()) throw new ValidationException("Папка нема содржина.");
        this.content = html == null ? "" : html;
        touch();
    }

    /** @param folder the new parent, or null for the root; the caller checks it is not inside this node. */
    public void moveTo(NoteNode folder) {
        if (folder != null && !folder.isFolder()) throw new ValidationException("Тоа не е папка.");
        if (folder != null && folder.getId().equals(id)) {
            throw new ValidationException("Папката не може да оди во самата себе.");
        }
        this.parentId = folder == null ? null : folder.getId();
        touch();
    }

    private static String cleanName(String name) {
        String n = name == null ? "" : name.trim();
        if (n.isEmpty()) throw new ValidationException("Името не може да биде празно.");
        if (n.length() > MAX_NAME) throw new ValidationException("Името е предолго.");
        return n;
    }

    private void touch() { this.updatedAt = Instant.now(); }

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public Long getParentId() { return parentId; }
    public Type getType() { return type; }
    public String getName() { return name; }
    public String getContent() { return content; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
