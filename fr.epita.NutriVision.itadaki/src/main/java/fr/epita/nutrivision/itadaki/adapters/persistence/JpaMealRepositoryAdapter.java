package fr.epita.nutrivision.itadaki.adapters.persistence;

import fr.epita.nutrivision.itadaki.domain.exception.ResourceNotFoundException;
import fr.epita.nutrivision.itadaki.domain.model.Meal;
import fr.epita.nutrivision.itadaki.domain.model.MealAnalysis;
import fr.epita.nutrivision.itadaki.domain.port.out.MealRepositoryPort;
import fr.epita.nutrivision.itadaki.infra.persistence.entity.MealAnalysisEntity;
import fr.epita.nutrivision.itadaki.infra.persistence.entity.MealEntity;
import fr.epita.nutrivision.itadaki.infra.persistence.repository.MealJpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public class JpaMealRepositoryAdapter implements MealRepositoryPort {

    private final MealJpaRepository mealJpaRepository;
    private final MealPersistenceMapper mapper;

    public JpaMealRepositoryAdapter(MealJpaRepository mealJpaRepository, MealPersistenceMapper mapper) {
        this.mealJpaRepository = mealJpaRepository;
        this.mapper = mapper;
    }

    @Override
    @Transactional
    public Meal saveMealWithAnalysis(Meal meal, MealAnalysis initialAnalysis) {
        MealEntity mealEntity = new MealEntity(meal.imagePath(), meal.eatenAt());
        mealEntity.addAnalysis(mapper.toEntity(initialAnalysis));
        MealEntity saved = mealJpaRepository.saveAndFlush(mealEntity);
        return mapper.toDomain(saved);
    }

    @Override
    @Transactional
    public MealAnalysis addAnalysis(Long mealId, MealAnalysis analysis) {
        MealEntity mealEntity = mealJpaRepository.findByIdWithAnalyses(mealId)
                .orElseThrow(() -> new ResourceNotFoundException("Repas " + mealId + " introuvable."));
        MealAnalysisEntity analysisEntity = mapper.toEntity(analysis);
        mealEntity.addAnalysis(analysisEntity);
        mealJpaRepository.saveAndFlush(mealEntity);
        return mapper.toDomain(analysisEntity);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Meal> findById(Long mealId) {
        return mealJpaRepository.findByIdWithAnalyses(mealId)
                .map(mapper::toDomain);
    }

    @Override
    @Transactional(readOnly = true)
    public List<Meal> findAllOrderByEatenAtDesc() {
        return mealJpaRepository.findAllWithAnalysesDesc().stream()
                .map(mapper::toDomain)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<Meal> findAllByEatenAtBetween(LocalDateTime start, LocalDateTime end) {
        return mealJpaRepository.findAllWithAnalysesBetween(start, end).stream()
                .map(mapper::toDomain)
                .toList();
    }

    @Override
    @Transactional
    public void deleteById(Long mealId) {
        mealJpaRepository.deleteById(mealId);
    }

    @Override
    @Transactional(readOnly = true)
    public long count() {
        return mealJpaRepository.count();
    }
}
