package fr.epita.nutrivision.itadaki.repository;

import fr.epita.nutrivision.itadaki.model.Utilisateur;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UtilisateurRepository extends JpaRepository<Utilisateur, Long> {

    Optional<Utilisateur> findFirstByNom(String nom);
}
