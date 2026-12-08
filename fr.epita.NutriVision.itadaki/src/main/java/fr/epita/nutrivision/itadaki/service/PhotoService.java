package fr.epita.nutrivision.itadaki.service;

import fr.epita.nutrivision.itadaki.dto.AnalyseDTO;
import fr.epita.nutrivision.itadaki.dto.AnalyseResultDTO;
import fr.epita.nutrivision.itadaki.dto.PhotoHistoriqueDTO;
import fr.epita.nutrivision.itadaki.model.Analyse;
import fr.epita.nutrivision.itadaki.model.Correction;
import fr.epita.nutrivision.itadaki.model.Photo;
import fr.epita.nutrivision.itadaki.model.Utilisateur;
import fr.epita.nutrivision.itadaki.repository.AnalyseRepository;
import fr.epita.nutrivision.itadaki.repository.CorrectionRepository;
import fr.epita.nutrivision.itadaki.repository.PhotoRepository;
import fr.epita.nutrivision.itadaki.repository.UtilisateurRepository;
import fr.epita.nutrivision.itadaki.service.StockagePhotoService.ImageStockee;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Orchestre stockage de la photo, appel au modèle et persistance.
 * L'appel au modèle (plusieurs secondes) est fait hors transaction ;
 * seules les écritures en base sont regroupées dans une transaction.
 */
@Service
public class PhotoService {

    /** Pas encore d'authentification : toutes les photos sont rattachées à cet utilisateur. */
    static final String NOM_UTILISATEUR_PAR_DEFAUT = "Utilisateur par défaut";

    private final AnalyseService analyseService;
    private final StockagePhotoService stockage;
    private final UtilisateurRepository utilisateurRepository;
    private final PhotoRepository photoRepository;
    private final AnalyseRepository analyseRepository;
    private final CorrectionRepository correctionRepository;
    private final TransactionTemplate transaction;

    public PhotoService(AnalyseService analyseService,
                        StockagePhotoService stockage,
                        UtilisateurRepository utilisateurRepository,
                        PhotoRepository photoRepository,
                        AnalyseRepository analyseRepository,
                        CorrectionRepository correctionRepository,
                        PlatformTransactionManager transactionManager) {
        this.analyseService = analyseService;
        this.stockage = stockage;
        this.utilisateurRepository = utilisateurRepository;
        this.photoRepository = photoRepository;
        this.analyseRepository = analyseRepository;
        this.correctionRepository = correctionRepository;
        this.transaction = new TransactionTemplate(transactionManager);
    }

    /** Enregistre la photo, l'analyse avec le modèle, puis sauvegarde Photo + Analyse. */
    public AnalyseDTO analyserNouvellePhoto(MultipartFile image) {
        LocalDateTime dateUpload = LocalDateTime.now();
        String chemin = stockage.enregistrer(image);
        try {
            AnalyseResultDTO resultat = analyseService.analyser(image);
            Analyse analyse = transaction.execute(statut -> {
                Photo photo = photoRepository.save(new Photo(chemin, dateUpload, utilisateurParDefaut()));
                return analyseRepository.save(nouvelleAnalyse(photo, resultat, false));
            });
            return AnalyseDTO.depuis(analyse);
        } catch (RuntimeException e) {
            // Rien n'a été enregistré en base : on ne garde pas d'image orpheline
            stockage.supprimer(chemin);
            throw e;
        }
    }

    /**
     * Relance l'analyse de la photo avec l'indication de l'utilisateur. Le résultat est
     * sauvegardé comme nouvelle Analyse (corrigee = true), liée à une Correction ;
     * l'analyse d'origine est conservée.
     */
    public AnalyseDTO corriger(Long analyseId, String indication) {
        if (!StringUtils.hasText(indication)) {
            throw new IllegalArgumentException("L'indication de correction est obligatoire.");
        }
        Analyse analyseOrigine = analyseRepository.findById(analyseId)
                .orElseThrow(() -> new RessourceIntrouvableException("Analyse " + analyseId + " introuvable."));
        Photo photo = analyseOrigine.getPhoto();

        ImageStockee image = stockage.charger(photo.getCheminFichier());
        AnalyseResultDTO resultat = analyseService.reanalyser(image.contenu(), image.typeMime(), indication);

        Analyse nouvelleAnalyse = transaction.execute(statut -> {
            Analyse analyse = analyseRepository.save(nouvelleAnalyse(photo, resultat, true));
            correctionRepository.save(new Correction(analyse, indication.strip(), analyse.getDateAnalyse()));
            return analyse;
        });
        return AnalyseDTO.depuis(nouvelleAnalyse);
    }

    /** Fichier image de la photo, avec son type MIME. */
    public ImageStockee image(Long photoId) {
        Photo photo = photoRepository.findById(photoId)
                .orElseThrow(() -> new RessourceIntrouvableException("Photo " + photoId + " introuvable."));
        return stockage.charger(photo.getCheminFichier());
    }

    /** Toutes les photos (plus récentes d'abord), chacune avec ses analyses (plus récentes d'abord). */
    @Transactional(readOnly = true)
    public List<PhotoHistoriqueDTO> historique() {
        Map<Long, PhotoHistoriqueDTO> parPhoto = new LinkedHashMap<>();
        for (Analyse analyse : analyseRepository.findAllAvecPhotoPlusRecentesDabord()) {
            Photo photo = analyse.getPhoto();
            parPhoto.computeIfAbsent(photo.getId(),
                            id -> new PhotoHistoriqueDTO(id, PhotoHistoriqueDTO.urlImage(id),
                                    photo.getDateUpload(), new ArrayList<>()))
                    .analyses()
                    .add(AnalyseDTO.depuis(analyse));
        }
        return List.copyOf(parPhoto.values());
    }

    private Utilisateur utilisateurParDefaut() {
        return utilisateurRepository.findFirstByNom(NOM_UTILISATEUR_PAR_DEFAUT)
                .orElseGet(() -> utilisateurRepository.save(new Utilisateur(NOM_UTILISATEUR_PAR_DEFAUT)));
    }

    private static Analyse nouvelleAnalyse(Photo photo, AnalyseResultDTO resultat, boolean corrigee) {
        Analyse analyse = new Analyse();
        analyse.setPhoto(photo);
        analyse.setNomPlat(resultat.nomPlat());
        analyse.setGlucides(resultat.glucides());
        analyse.setLipides(resultat.lipides());
        analyse.setProteines(resultat.proteines());
        analyse.setCalories(resultat.calories());
        analyse.setDateAnalyse(LocalDateTime.now());
        analyse.setCorrigee(corrigee);
        return analyse;
    }
}
