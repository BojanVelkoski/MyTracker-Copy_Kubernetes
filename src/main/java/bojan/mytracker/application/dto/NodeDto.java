package bojan.mytracker.application.dto;

import bojan.mytracker.domain.model.NoteNode;

public record NodeDto(Long id, Long parentId, String type, String name, String updatedAt) {
    public static NodeDto from(NoteNode n) {
        return new NodeDto(n.getId(), n.getParentId(), n.getType().name(), n.getName(), n.getUpdatedAt().toString());
    }
}
