package fr.epita.nutrivision.itadaki.domain.model;

import java.util.Objects;

public record Ingredient(
        String name,
        double quantityGrams,
        Macros macros,
        double calories
) {
    public Ingredient {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Le nom d'un ingrédient est obligatoire.");
        }
        name = name.strip();
        if (Double.isNaN(quantityGrams) || Double.isInfinite(quantityGrams) || quantityGrams < 0.0) {
            throw new IllegalArgumentException("La quantité d'un ingrédient doit être positive ou nulle.");
        }
        quantityGrams = Macros.round1(quantityGrams);
        macros = Objects.requireNonNull(macros, "Les macros de l'ingrédient sont obligatoires.");
        if (Double.isNaN(calories) || Double.isInfinite(calories) || calories < 0.0) {
            throw new IllegalArgumentException("Les calories d'un ingrédient doivent être positives ou nulles.");
        }
        calories = Macros.round1(calories);
    }
}
