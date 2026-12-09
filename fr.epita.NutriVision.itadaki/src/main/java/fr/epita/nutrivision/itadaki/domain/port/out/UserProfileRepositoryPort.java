package fr.epita.nutrivision.itadaki.domain.port.out;

import fr.epita.nutrivision.itadaki.domain.model.UserProfile;

import java.util.Optional;

public interface UserProfileRepositoryPort {
    Optional<UserProfile> findDefault();
    UserProfile save(UserProfile profile);
}
