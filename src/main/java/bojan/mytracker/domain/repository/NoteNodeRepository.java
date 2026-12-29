package bojan.mytracker.domain.repository;

import bojan.mytracker.domain.model.NoteNode;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface NoteNodeRepository extends JpaRepository<NoteNode, Long> {
    List<NoteNode> findByUserIdOrderByTypeAscNameAsc(Long userId);

    Optional<NoteNode> findByIdAndUserId(Long id, Long userId);
}
