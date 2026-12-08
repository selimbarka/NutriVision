package fr.epita.nutrivision.itadaki.repository;

import fr.epita.nutrivision.itadaki.model.Correction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CorrectionRepository extends JpaRepository<Correction, Long> {
}
