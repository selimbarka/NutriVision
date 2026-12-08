package fr.epita.nutrivision.itadaki.repository;

import fr.epita.nutrivision.itadaki.model.Analyse;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AnalyseRepository extends JpaRepository<Analyse, Long> {

    /** Toutes les analyses avec leur photo (une seule requête), photos et analyses les plus récentes en premier. */
    @Query("""
            select a from Analyse a join fetch a.photo p
            order by p.dateUpload desc, p.id desc, a.dateAnalyse desc, a.id desc
            """)
    List<Analyse> findAllAvecPhotoPlusRecentesDabord();
}
