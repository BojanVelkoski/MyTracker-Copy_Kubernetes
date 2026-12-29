package bojan.mytracker.domain.repository;

import bojan.mytracker.domain.model.ImageFile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ImageFileRepository extends JpaRepository<ImageFile, UUID> {
    String INFO = "select new bojan.mytracker.domain.repository.ImageInfo(i.id, i.filename, i.day, i.folderId, i.inNotebook, i.createdAt) from ImageFile i ";

    @Query(INFO + "where i.userId = :userId and i.day = :day order by i.createdAt")
    List<ImageInfo> findDayInfo(Long userId, LocalDate day);

    @Query(INFO + "where i.userId = :userId and i.day between :from and :to order by i.day, i.createdAt")
    List<ImageInfo> findRangeInfo(Long userId, LocalDate from, LocalDate to);

    @Query(INFO + "where i.userId = :userId and i.inNotebook = true order by i.createdAt")
    List<ImageInfo> findNotebookInfo(Long userId);

    @Query(INFO + "where i.userId = :userId and i.id = :id")
    Optional<ImageInfo> findInfo(Long userId, UUID id);

    @Query("select distinct i.day from ImageFile i where i.userId = :userId and i.day is not null")
    List<LocalDate> findDays(Long userId);

    Optional<ImageFile> findByIdAndUserId(UUID id, Long userId);

    @Modifying
    @Query("delete from ImageFile i where i.userId = :userId and i.folderId in :folderIds")
    void deleteInFolders(Long userId, Collection<Long> folderIds);
}
