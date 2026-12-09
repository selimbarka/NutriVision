package fr.epita.nutrivision.itadaki.infra.persistence.repository;

import fr.epita.nutrivision.itadaki.infra.persistence.entity.MealEntity;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface MealJpaRepository extends JpaRepository<MealEntity, Long> {

    @EntityGraph(attributePaths = "analyses")
    @Query("select distinct m from MealEntity m order by m.eatenAt desc, m.id desc")
    List<MealEntity> findAllWithAnalysesDesc();

    @EntityGraph(attributePaths = "analyses")
    @Query("select distinct m from MealEntity m where m.eatenAt >= :start and m.eatenAt <= :end order by m.eatenAt desc, m.id desc")
    List<MealEntity> findAllWithAnalysesBetween(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @EntityGraph(attributePaths = "analyses")
    @Query("select m from MealEntity m where m.id = :id")
    Optional<MealEntity> findByIdWithAnalyses(@Param("id") Long id);
}
