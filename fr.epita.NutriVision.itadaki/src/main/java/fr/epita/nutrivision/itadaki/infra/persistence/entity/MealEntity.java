package fr.epita.nutrivision.itadaki.infra.persistence.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "meals")
public class MealEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String imagePath;

    @Column(nullable = false)
    private LocalDateTime eatenAt;

    @OneToMany(mappedBy = "meal", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("version DESC, analyzedAt DESC")
    private List<MealAnalysisEntity> analyses = new ArrayList<>();

    public MealEntity() {
    }

    public MealEntity(String imagePath, LocalDateTime eatenAt) {
        this.imagePath = imagePath;
        this.eatenAt = eatenAt;
    }

    public void addAnalysis(MealAnalysisEntity analysis) {
        analysis.setMeal(this);
        this.analyses.add(analysis);
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getImagePath() {
        return imagePath;
    }

    public void setImagePath(String imagePath) {
        this.imagePath = imagePath;
    }

    public LocalDateTime getEatenAt() {
        return eatenAt;
    }

    public void setEatenAt(LocalDateTime eatenAt) {
        this.eatenAt = eatenAt;
    }

    public List<MealAnalysisEntity> getAnalyses() {
        return analyses;
    }

    public void setAnalyses(List<MealAnalysisEntity> analyses) {
        this.analyses = analyses;
    }
}
