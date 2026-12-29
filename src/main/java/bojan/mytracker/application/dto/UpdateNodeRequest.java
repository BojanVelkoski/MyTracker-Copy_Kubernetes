package bojan.mytracker.application.dto;

/** Only the fields that are present change; moveToRoot = true moves the node to the root. */
public record UpdateNodeRequest(String name, String content, Long parentId, Boolean moveToRoot) {
}
