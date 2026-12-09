package fr.epita.nutrivision.itadaki.domain.model;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

public record Meal(
        Long id,
        String imagePath,
        LocalDateTime eatenAt,
        List<MealAnalysis> analyses
) {
    public Meal {
        if (imagePath == null || imagePath.isBlank()) {
            throw new IllegalArgumentException("Le chemin de l'image est obligatoire.");
        }
        eatenAt = Objects.requireNonNull(eatenAt, "La date du repas est obligatoire.");
        analyses = analyses == null
                ? List.of()
                : analyses.stream()
                        .sorted(Comparator.comparingInt(MealAnalysis::version).reversed()
                                .thenComparing(MealAnalysis::analyzedAt, Comparator.reverseOrder()))
                        .toList();
    }

    /** Retourne la version d'analyse actuellement en vigueur (version la plus haute). */
    public Optional<MealAnalysis> latestAnalysis() {
        return analyses.isEmpty() ? Optional.empty() : Optional.of(analyses.getFirst());
    }

    public int nextVersion() {
        return latestAnalysis().map(a -> a.version() + 1).orElse(1);
    }
}
