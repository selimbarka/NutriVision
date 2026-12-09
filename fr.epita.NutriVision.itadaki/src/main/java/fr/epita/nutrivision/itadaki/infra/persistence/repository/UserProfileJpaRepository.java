package fr.epita.nutrivision.itadaki.infra.persistence.repository;

import fr.epita.nutrivision.itadaki.infra.persistence.entity.UserProfileEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserProfileJpaRepository extends JpaRepository<UserProfileEntity, Long> {
    Optional<UserProfileEntity> findFirstByOrderByIdAsc();
}
