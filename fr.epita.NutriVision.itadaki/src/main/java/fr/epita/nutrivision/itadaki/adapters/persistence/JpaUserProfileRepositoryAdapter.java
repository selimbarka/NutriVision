package fr.epita.nutrivision.itadaki.adapters.persistence;

import fr.epita.nutrivision.itadaki.domain.model.UserProfile;
import fr.epita.nutrivision.itadaki.domain.port.out.UserProfileRepositoryPort;
import fr.epita.nutrivision.itadaki.infra.persistence.entity.UserProfileEntity;
import fr.epita.nutrivision.itadaki.infra.persistence.repository.UserProfileJpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Repository
public class JpaUserProfileRepositoryAdapter implements UserProfileRepositoryPort {

    private final UserProfileJpaRepository repository;
    private final MealPersistenceMapper mapper;

    public JpaUserProfileRepositoryAdapter(UserProfileJpaRepository repository, MealPersistenceMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<UserProfile> findDefault() {
        return repository.findFirstByOrderByIdAsc().map(mapper::toDomain);
    }

    @Override
    @Transactional
    public UserProfile save(UserProfile profile) {
        UserProfileEntity entity = repository.findFirstByOrderByIdAsc()
                .orElseGet(UserProfileEntity::new);
        mapper.copyToEntity(profile, entity);
        return mapper.toDomain(repository.saveAndFlush(entity));
    }
}
