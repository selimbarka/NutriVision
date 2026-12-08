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
public class Correction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "analyse_id", nullable = false)
    private Analyse analyse;

    @Column(nullable = false, length = 2000)
    private String indicationUtilisateur;

    @Column(nullable = false)
    private LocalDateTime dateCorrection;

    public Correction() {
    }

    public Correction(Analyse analyse, String indicationUtilisateur, LocalDateTime dateCorrection) {
        this.analyse = analyse;
        this.indicationUtilisateur = indicationUtilisateur;
        this.dateCorrection = dateCorrection;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Analyse getAnalyse() {
        return analyse;
    }

    public void setAnalyse(Analyse analyse) {
        this.analyse = analyse;
    }

    public String getIndicationUtilisateur() {
        return indicationUtilisateur;
    }

    public void setIndicationUtilisateur(String indicationUtilisateur) {
        this.indicationUtilisateur = indicationUtilisateur;
    }

    public LocalDateTime getDateCorrection() {
        return dateCorrection;
    }

    public void setDateCorrection(LocalDateTime dateCorrection) {
        this.dateCorrection = dateCorrection;
    }
}
