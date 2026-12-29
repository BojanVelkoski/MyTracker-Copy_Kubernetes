package bojan.mytracker.application.dto;

/** type is FOLDER or FILE; parentId null = root; a blank name gets the default one. */
public record CreateNodeRequest(Long parentId, String type, String name) {
}
