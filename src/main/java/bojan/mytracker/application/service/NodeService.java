package bojan.mytracker.application.service;

import bojan.mytracker.application.dto.CreateNodeRequest;
import bojan.mytracker.application.dto.NodeContentDto;
import bojan.mytracker.application.dto.NodeDto;
import bojan.mytracker.application.dto.UpdateNodeRequest;
import bojan.mytracker.domain.exception.NotFoundException;
import bojan.mytracker.domain.exception.ValidationException;
import bojan.mytracker.domain.model.NoteNode;
import bojan.mytracker.domain.repository.ImageFileRepository;
import bojan.mytracker.domain.repository.NoteNodeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

/** Folders and files of the notebook. */
@Service
@Transactional
public class NodeService {
    private final NoteNodeRepository nodes;
    private final ImageFileRepository images;

    public NodeService(NoteNodeRepository nodes, ImageFileRepository images) {
        this.nodes = nodes;
        this.images = images;
    }

    @Transactional(readOnly = true)
    public List<NodeDto> list(Long userId) {
        return nodes.findByUserIdOrderByTypeAscNameAsc(userId).stream().map(NodeDto::from).toList();
    }

    @Transactional(readOnly = true)
    public NodeContentDto get(Long userId, Long id) {
        return NodeContentDto.from(find(userId, id));
    }

    public NodeDto create(Long userId, CreateNodeRequest request) {
        NoteNode.Type type;
        try {
            type = NoteNode.Type.valueOf(request.type());
        } catch (IllegalArgumentException | NullPointerException e) {
            throw new ValidationException("Непознат тип: " + request.type());
        }
        Long parentId = request.parentId() == null ? null : requireFolder(userId, request.parentId()).getId();
        return NodeDto.from(nodes.save(new NoteNode(userId, parentId, type, request.name())));
    }

    public NodeDto update(Long userId, Long id, UpdateNodeRequest request) {
        NoteNode node = find(userId, id);
        if (request.name() != null && !request.name().isBlank()) node.rename(request.name());
        if (request.content() != null) node.writeContent(request.content());
        if (Boolean.TRUE.equals(request.moveToRoot())) {
            node.moveTo(null);
        } else if (request.parentId() != null) {
            NoteNode target = requireFolder(userId, request.parentId());
            if (isInside(userId, target, node)) {
                throw new ValidationException("Папката не може да оди во самата себе.");
            }
            node.moveTo(target);
        }
        return NodeDto.from(nodes.save(node));
    }

    /** Deletes the node, everything under it and the pictures kept in those folders; returns the deleted ids. */
    public List<Long> delete(Long userId, Long id) {
        NoteNode root = find(userId, id);
        Map<Long, List<NoteNode>> children = new HashMap<>();
        for (NoteNode n : nodes.findByUserIdOrderByTypeAscNameAsc(userId)) {
            if (n.getParentId() != null) children.computeIfAbsent(n.getParentId(), k -> new ArrayList<>()).add(n);
        }
        List<NoteNode> doomed = new ArrayList<>();
        Deque<NoteNode> stack = new ArrayDeque<>(List.of(root));
        while (!stack.isEmpty()) {
            NoteNode n = stack.pop();
            doomed.add(n);
            stack.addAll(children.getOrDefault(n.getId(), List.of()));
        }
        List<Long> ids = doomed.stream().map(NoteNode::getId).toList();
        images.deleteInFolders(userId, ids);
        nodes.deleteAll(doomed);
        return ids;
    }

    /** The user's folder with this id, for other services that put things into folders. */
    @Transactional(readOnly = true)
    public NoteNode requireFolder(Long userId, Long folderId) {
        NoteNode folder = nodes.findByIdAndUserId(folderId, userId)
                .orElseThrow(() -> new NotFoundException("Папката не постои."));
        if (!folder.isFolder()) throw new ValidationException("Тоа не е папка.");
        return folder;
    }

    /** True when target is node itself or lies somewhere below it. */
    private boolean isInside(Long userId, NoteNode target, NoteNode node) {
        Map<Long, NoteNode> all = new HashMap<>();
        nodes.findByUserIdOrderByTypeAscNameAsc(userId).forEach(n -> all.put(n.getId(), n));
        for (NoteNode p = target; p != null; p = p.getParentId() == null ? null : all.get(p.getParentId())) {
            if (p.getId().equals(node.getId())) return true;
        }
        return false;
    }

    private NoteNode find(Long userId, Long id) {
        return nodes.findByIdAndUserId(id, userId).orElseThrow(() -> new NotFoundException("Текстот не постои."));
    }
}
