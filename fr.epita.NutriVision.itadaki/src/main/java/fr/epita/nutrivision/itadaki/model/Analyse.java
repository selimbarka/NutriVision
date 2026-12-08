package fr.epita.nutrivision.itadaki.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;

import java.time.LocalDateTime;

@Entity
public class Analyse {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // ManyToOne : chaque correction crée une nouvelle Analyse pour la même photo
    @ManyToOne(optional = false)
    @JoinColumn(name = "photo_id", nullable = false)
    private Photo photo;

    private String nomPlat;

    /** En grammes. */
    private Double glucides;

    /** En grammes. */
    private Double lipides;

    /** En grammes. */
    private Double proteines;

    /** En kcal. */
    private Double calories;

    @Column(nullable = false)
    private LocalDateTime dateAnalyse;

    @Column(nullable = false)
    private boolean corrigee = false;

    public Analyse() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Photo getPhoto() {
        return photo;
    }

    public void setPhoto(Photo photo) {
        this.photo = photo;
    }

    public String getNomPlat() {
        return nomPlat;
    }

    public void setNomPlat(String nomPlat) {
        this.nomPlat = nomPlat;
    }

    public Double getGlucides() {
        return glucides;
    }

    public void setGlucides(Double glucides) {
        this.glucides = glucides;
    }

    public Double getLipides() {
        return lipides;
    }

    public void setLipides(Double lipides) {
        this.lipides = lipides;
    }

    public Double getProteines() {
        return proteines;
    }

    public void setProteines(Double proteines) {
        this.proteines = proteines;
    }

    public Double getCalories() {
        return calories;
    }

    public void setCalories(Double calories) {
        this.calories = calories;
    }

    public LocalDateTime getDateAnalyse() {
        return dateAnalyse;
    }

    public void setDateAnalyse(LocalDateTime dateAnalyse) {
        this.dateAnalyse = dateAnalyse;
    }

    public boolean isCorrigee() {
        return corrigee;
    }

    public void setCorrigee(boolean corrigee) {
        this.corrigee = corrigee;
    }
}
