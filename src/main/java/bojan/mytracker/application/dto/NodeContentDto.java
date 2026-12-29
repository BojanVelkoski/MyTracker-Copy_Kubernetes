package bojan.mytracker.application.dto;

import bojan.mytracker.domain.model.NoteNode;

public record NodeContentDto(Long id, Long parentId, String type, String name, String content) {
    public static NodeContentDto from(NoteNode n) {
        return new NodeContentDto(n.getId(), n.getParentId(), n.getType().name(), n.getName(), n.getContent());
    }
}
