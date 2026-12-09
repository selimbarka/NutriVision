package fr.epita.nutrivision.itadaki.infra.persistence.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
public class IngredientEmbeddable {

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private double quantityGrams;

    @Column(nullable = false)
    private double carbsG;

    @Column(nullable = false)
    private double fatG;

    @Column(nullable = false)
    private double proteinG;

    @Column(nullable = false)
    private double calories;

    public IngredientEmbeddable() {
    }

    public IngredientEmbeddable(String name, double quantityGrams, double carbsG, double fatG, double proteinG, double calories) {
        this.name = name;
        this.quantityGrams = quantityGrams;
        this.carbsG = carbsG;
        this.fatG = fatG;
        this.proteinG = proteinG;
        this.calories = calories;
    }

    public String getName() {
        return name;
    }

    public double getQuantityGrams() {
        return quantityGrams;
    }

    public double getCarbsG() {
        return carbsG;
    }

    public double getFatG() {
        return fatG;
    }

    public double getProteinG() {
        return proteinG;
    }

    public double getCalories() {
        return calories;
    }
}
