package fr.epita.nutrivision.itadaki.infra.persistence.entity;

import fr.epita.nutrivision.itadaki.domain.model.AnalysisSource;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import org.hibernate.annotations.BatchSize;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "meal_analyses")
public class MealAnalysisEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "meal_id", nullable = false)
    private MealEntity meal;

    @Column(nullable = false)
    private int version;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32, columnDefinition = "varchar(32)")
    private AnalysisSource source;

    @Column(nullable = false)
    private String dishName;

    @Column(nullable = false)
    private double carbsG;

    @Column(nullable = false)
    private double fatG;

    @Column(nullable = false)
    private double proteinG;

    @Column(nullable = false)
    private double calories;

    @Column(length = 1000)
    private String healthTip;

    @Column(length = 2000)
    private String userFeedback;

    @Column(nullable = false)
    private LocalDateTime analyzedAt;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "meal_analysis_ingredients", joinColumns = @JoinColumn(name = "analysis_id"))
    @OrderColumn(name = "idx")
    @BatchSize(size = 50)
    private List<IngredientEmbeddable> ingredients = new ArrayList<>();

    public MealAnalysisEntity() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public MealEntity getMeal() {
        return meal;
    }

    public void setMeal(MealEntity meal) {
        this.meal = meal;
    }

    public int getVersion() {
        return version;
    }

    public void setVersion(int version) {
        this.version = version;
    }

    public AnalysisSource getSource() {
        return source;
    }

    public void setSource(AnalysisSource source) {
        this.source = source;
    }

    public String getDishName() {
        return dishName;
    }

    public void setDishName(String dishName) {
        this.dishName = dishName;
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

    public String getHealthTip() {
        return healthTip;
    }

    public void setHealthTip(String healthTip) {
        this.healthTip = healthTip;
    }

    public String getUserFeedback() {
        return userFeedback;
    }

    public void setUserFeedback(String userFeedback) {
        this.userFeedback = userFeedback;
    }

    public LocalDateTime getAnalyzedAt() {
        return analyzedAt;
    }

    public void setAnalyzedAt(LocalDateTime analyzedAt) {
        this.analyzedAt = analyzedAt;
    }

    public List<IngredientEmbeddable> getIngredients() {
        return ingredients;
    }

    public void setIngredients(List<IngredientEmbeddable> ingredients) {
        this.ingredients = ingredients;
    }
}
