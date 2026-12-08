package fr.epita.nutrivision.itadaki.controller;

import fr.epita.nutrivision.itadaki.dto.AnalyseDTO;
import fr.epita.nutrivision.itadaki.dto.CorrectionRequestDTO;
import fr.epita.nutrivision.itadaki.dto.PhotoHistoriqueDTO;
import fr.epita.nutrivision.itadaki.service.PhotoService;
import fr.epita.nutrivision.itadaki.service.StockagePhotoService.ImageStockee;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping(path = "/api", produces = MediaType.APPLICATION_JSON_VALUE)
@Tag(name = "Analyses nutritionnelles",
        description = "Envoi de photos de plats, analyse par IA, corrections et historique")
public class PhotoController {

    private static final String IMAGE_WEBP_VALUE = "image/webp";

    private final PhotoService photoService;

    public PhotoController(PhotoService photoService) {
        this.photoService = photoService;
    }

    @Operation(
            summary = "Envoyer et analyser la photo d'un plat",
            description = """
                    Enregistre la photo puis l'envoie au modèle vision (Groq), qui identifie le plat \
                    et estime ses glucides, lipides, protéines et calories pour la portion visible. \
                    L'analyse est sauvegardée et renvoyée.""")
    @ApiResponse(responseCode = "201", description = "Photo enregistrée et analysée")
    @ApiResponse(responseCode = "400", description = "Image absente ou format non supporté (JPEG, PNG, WebP ou GIF attendu)",
            content = @Content(mediaType = MediaType.APPLICATION_PROBLEM_JSON_VALUE,
                    schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "413", description = "Image trop volumineuse (3 Mo maximum)",
            content = @Content(mediaType = MediaType.APPLICATION_PROBLEM_JSON_VALUE,
                    schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "502", description = "Le modèle d'IA n'a pas pu analyser l'image",
            content = @Content(mediaType = MediaType.APPLICATION_PROBLEM_JSON_VALUE,
                    schema = @Schema(implementation = ProblemDetail.class)))
    @PostMapping(path = "/photos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public AnalyseDTO analyserPhoto(
            @Parameter(description = "Photo du plat (JPEG, PNG, WebP ou GIF, 3 Mo maximum)")
            @RequestPart("image") MultipartFile image) {
        return photoService.analyserNouvellePhoto(image);
    }

    @Operation(
            summary = "Récupérer l'image d'une photo",
            description = """
                    Renvoie le fichier image stocké, avec son Content-Type (image/jpeg, image/png…). \
                    C'est l'URL indiquée dans le champ imageUrl de l'historique, utilisable dans une balise <img>.""")
    @ApiResponse(responseCode = "200", description = "Fichier image", content = {
            @Content(mediaType = MediaType.IMAGE_JPEG_VALUE, schema = @Schema(type = "string", format = "binary")),
            @Content(mediaType = MediaType.IMAGE_PNG_VALUE, schema = @Schema(type = "string", format = "binary")),
            @Content(mediaType = IMAGE_WEBP_VALUE, schema = @Schema(type = "string", format = "binary")),
            @Content(mediaType = MediaType.IMAGE_GIF_VALUE, schema = @Schema(type = "string", format = "binary"))})
    @ApiResponse(responseCode = "404", description = "Aucune photo avec cet identifiant",
            content = @Content(mediaType = MediaType.APPLICATION_PROBLEM_JSON_VALUE,
                    schema = @Schema(implementation = ProblemDetail.class)))
    @GetMapping(path = "/photos/{id}/image", produces = {
            MediaType.IMAGE_JPEG_VALUE, MediaType.IMAGE_PNG_VALUE, IMAGE_WEBP_VALUE, MediaType.IMAGE_GIF_VALUE})
    public ResponseEntity<Resource> image(
            @Parameter(description = "Identifiant de la photo", example = "1")
            @PathVariable Long id) {
        ImageStockee image = photoService.image(id);
        return ResponseEntity.ok()
                .contentType(MediaType.asMediaType(image.typeMime()))
                .body(image.contenu());
    }

    @Operation(
            summary = "Corriger une analyse",
            description = """
                    Relance l'analyse de la photo concernée en tenant compte de l'indication de l'utilisateur. \
                    Le résultat est sauvegardé comme une nouvelle analyse (corrigee = true) liée à la correction ; \
                    l'analyse d'origine reste visible dans l'historique.""")
    @ApiResponse(responseCode = "201", description = "Nouvelle analyse, tenant compte de la correction")
    @ApiResponse(responseCode = "400", description = "Indication de correction absente ou vide",
            content = @Content(mediaType = MediaType.APPLICATION_PROBLEM_JSON_VALUE,
                    schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "404", description = "Aucune analyse avec cet identifiant",
            content = @Content(mediaType = MediaType.APPLICATION_PROBLEM_JSON_VALUE,
                    schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "502", description = "Le modèle d'IA n'a pas pu réanalyser l'image",
            content = @Content(mediaType = MediaType.APPLICATION_PROBLEM_JSON_VALUE,
                    schema = @Schema(implementation = ProblemDetail.class)))
    @PostMapping(path = "/analyses/{id}/correction", consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public AnalyseDTO corrigerAnalyse(
            @Parameter(description = "Identifiant de l'analyse à corriger", example = "1")
            @PathVariable Long id,
            @RequestBody CorrectionRequestDTO correction) {
        return photoService.corriger(id, correction.indication());
    }

    @Operation(
            summary = "Historique des photos et de leurs analyses",
            description = """
                    Toutes les photos, de la plus récente à la plus ancienne. Pour chaque photo, les analyses \
                    sont triées de la plus récente à la plus ancienne : la première est l'analyse en vigueur.""")
    @ApiResponse(responseCode = "200", description = "Historique complet (liste vide s'il n'y a encore aucune photo)")
    @GetMapping("/historique")
    public List<PhotoHistoriqueDTO> historique() {
        return photoService.historique();
    }
}
