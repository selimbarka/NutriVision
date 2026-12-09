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

    public void setName(String name) {
        this.name = name;
    }

    public double getQuantityGrams() {
        return quantityGrams;
    }

    public void setQuantityGrams(double quantityGrams) {
        this.quantityGrams = quantityGrams;
    }

    public double getCarbsG() {
        return carbsG;
    }

    public void setCarbsG(double carbsG) {
        this.carbsG = carbsG;
    }

    public double getFatG() {
        return fatG;
    }

    public void setFatG(double fatG) {
        this.fatG = fatG;
    }

    public double getProteinG() {
        return proteinG;
    }

    public void setProteinG(double proteinG) {
        this.proteinG = proteinG;
    }

    public double getCalories() {
        return calories;
    }

    public void setCalories(double calories) {
        this.calories = calories;
    }
}
