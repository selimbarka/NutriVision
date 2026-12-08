package fr.epita.nutrivision.itadaki.repository;

import fr.epita.nutrivision.itadaki.model.Photo;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PhotoRepository extends JpaRepository<Photo, Long> {
}
