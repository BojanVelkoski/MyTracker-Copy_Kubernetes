package bojan.mytracker.web.controller;

import bojan.mytracker.application.dto.CreateNodeRequest;
import bojan.mytracker.application.dto.NodeContentDto;
import bojan.mytracker.application.dto.NodeDto;
import bojan.mytracker.application.dto.UpdateNodeRequest;
import bojan.mytracker.application.service.NodeService;
import bojan.mytracker.web.security.AuthInterceptor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/nodes")
public class NodeController {
    private final NodeService nodeService;

    public NodeController(NodeService nodeService) {
        this.nodeService = nodeService;
    }

    @GetMapping
    public List<NodeDto> list(@RequestAttribute(AuthInterceptor.USER_ID) Long userId) {
        return nodeService.list(userId);
    }

    @GetMapping("/{id}")
    public NodeContentDto get(@RequestAttribute(AuthInterceptor.USER_ID) Long userId, @PathVariable Long id) {
        return nodeService.get(userId, id);
    }

    @PostMapping
    public NodeDto create(@RequestAttribute(AuthInterceptor.USER_ID) Long userId, @RequestBody CreateNodeRequest body) {
        return nodeService.create(userId, body);
    }

    @PutMapping("/{id}")
    public NodeDto update(@RequestAttribute(AuthInterceptor.USER_ID) Long userId, @PathVariable Long id,
                         @RequestBody UpdateNodeRequest body) {
        return nodeService.update(userId, id, body);
    }

    @DeleteMapping("/{id}")
    public List<Long> delete(@RequestAttribute(AuthInterceptor.USER_ID) Long userId, @PathVariable Long id) {
        return nodeService.delete(userId, id);
    }
}
