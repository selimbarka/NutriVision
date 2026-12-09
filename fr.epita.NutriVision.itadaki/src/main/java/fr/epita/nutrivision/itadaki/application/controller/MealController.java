package fr.epita.nutrivision.itadaki.application.controller;

import fr.epita.nutrivision.itadaki.application.dto.IngredientDto;
import fr.epita.nutrivision.itadaki.application.dto.ManualCorrectionRequestDto;
import fr.epita.nutrivision.itadaki.application.dto.MealAnalysisDto;
import fr.epita.nutrivision.itadaki.application.dto.MealDetailDto;
import fr.epita.nutrivision.itadaki.application.dto.MealSummaryDto;
import fr.epita.nutrivision.itadaki.application.dto.ReanalyzeRequestDto;
import fr.epita.nutrivision.itadaki.domain.model.Macros;
import fr.epita.nutrivision.itadaki.domain.port.in.AnalyzeMealUseCase;
import fr.epita.nutrivision.itadaki.domain.port.in.CorrectMealManuallyUseCase;
import fr.epita.nutrivision.itadaki.domain.port.in.CorrectMealManuallyUseCase.ManualCorrectionCommand;
import fr.epita.nutrivision.itadaki.domain.port.in.GetMealHistoryUseCase;
import fr.epita.nutrivision.itadaki.domain.port.in.RefineMealAnalysisUseCase;
import fr.epita.nutrivision.itadaki.domain.port.out.ImageStoragePort.StoredImage;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Duration;
import java.util.List;

@RestController
@RequestMapping(path = "/api/meals", produces = MediaType.APPLICATION_JSON_VALUE)
@Tag(name = "Repas & Analyses", description = "Scan de plats par IA Vision, corrections (IA & manuelle) et historique versionné")
public class MealController {

    private final AnalyzeMealUseCase analyzeMealUseCase;
    private final RefineMealAnalysisUseCase refineMealAnalysisUseCase;
    private final CorrectMealManuallyUseCase correctMealManuallyUseCase;
    private final GetMealHistoryUseCase getMealHistoryUseCase;

    public MealController(AnalyzeMealUseCase analyzeMealUseCase,
                          RefineMealAnalysisUseCase refineMealAnalysisUseCase,
                          CorrectMealManuallyUseCase correctMealManuallyUseCase,
                          GetMealHistoryUseCase getMealHistoryUseCase) {
        this.analyzeMealUseCase = analyzeMealUseCase;
        this.refineMealAnalysisUseCase = refineMealAnalysisUseCase;
        this.correctMealManuallyUseCase = correctMealManuallyUseCase;
        this.getMealHistoryUseCase = getMealHistoryUseCase;
    }

    @Operation(summary = "Scanner et analyser la photo d'un plat (v1 AI_INITIAL)")
    @ApiResponse(responseCode = "201", description = "Repas créé et analysé")
    @ApiResponse(responseCode = "400", description = "Image invalide ou format non supporté",
            content = @Content(mediaType = MediaType.APPLICATION_PROBLEM_JSON_VALUE, schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "413", description = "Image trop volumineuse",
            content = @Content(mediaType = MediaType.APPLICATION_PROBLEM_JSON_VALUE, schema = @Schema(implementation = ProblemDetail.class)))
    @ApiResponse(responseCode = "502", description = "Échec du modèle vision",
            content = @Content(mediaType = MediaType.APPLICATION_PROBLEM_JSON_VALUE, schema = @Schema(implementation = ProblemDetail.class)))
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public MealDetailDto analyzeMeal(
            @Parameter(description = "Photo du repas (JPEG, PNG, WebP ou GIF)")
            @RequestPart("image") MultipartFile image,
            @Parameter(description = "Précision facultative fournie avec la photo (ex. : '2 burgers maison')")
            @RequestPart(value = "hint", required = false) String hint) throws IOException {
        if (image == null || image.isEmpty()) {
            throw new IllegalArgumentException("Aucune image fournie.");
        }
        return MealDetailDto.from(analyzeMealUseCase.analyzeNewMeal(image.getBytes(), image.getContentType(), hint));
    }

    @Operation(summary = "Historique complet des repas (plus récents d'abord)")
    @GetMapping
    public List<MealSummaryDto> listMeals() {
        return getMealHistoryUseCase.listMeals().stream()
                .map(MealSummaryDto::from)
                .toList();
    }

    @Operation(summary = "Détail d'un repas avec toutes ses versions d'analyses")
    @ApiResponse(responseCode = "200", description = "Détail du repas")
    @ApiResponse(responseCode = "404", description = "Repas introuvable",
            content = @Content(mediaType = MediaType.APPLICATION_PROBLEM_JSON_VALUE, schema = @Schema(implementation = ProblemDetail.class)))
    @GetMapping("/{id}")
    public MealDetailDto getMeal(@PathVariable Long id) {
        return MealDetailDto.from(getMealHistoryUseCase.getMeal(id));
    }

    @Operation(summary = "Supprimer un repas et son image stockée")
    @ApiResponse(responseCode = "204", description = "Repas supprimé")
    @ApiResponse(responseCode = "404", description = "Repas introuvable",
            content = @Content(mediaType = MediaType.APPLICATION_PROBLEM_JSON_VALUE, schema = @Schema(implementation = ProblemDetail.class)))
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteMeal(@PathVariable Long id) {
        getMealHistoryUseCase.deleteMeal(id);
    }

    @Operation(summary = "Récupérer l'image compressée d'un repas")
    @GetMapping(path = "/{id}/image", produces = {MediaType.IMAGE_JPEG_VALUE, "image/webp"})
    public ResponseEntity<byte[]> getMealImage(@PathVariable Long id) {
        StoredImage image = getMealHistoryUseCase.getMealImage(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(image.contentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofHours(1)).cachePublic())
                .body(image.bytes());
    }

    @Operation(summary = "Mode 1 : Ré-analyse IA (AI_REFINED) avec photo + analyse courante + feedback")
    @ApiResponse(responseCode = "201", description = "Nouvelle version d'analyse générée par l'IA")
    @PostMapping(path = "/{id}/reanalyze", consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public MealAnalysisDto reanalyzeMeal(
            @PathVariable Long id,
            @Valid @RequestBody ReanalyzeRequestDto request) {
        return MealAnalysisDto.from(refineMealAnalysisUseCase.refineMeal(id, request.feedback()));
    }

    @Operation(summary = "Mode 2 : Correction manuelle (USER_MANUAL) avec recalcul Atwater exact")
    @ApiResponse(responseCode = "201", description = "Nouvelle version d'analyse enregistrée manuellement")
    @PostMapping(path = "/{id}/manual-correction", consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public MealAnalysisDto correctManually(
            @PathVariable Long id,
            @Valid @RequestBody ManualCorrectionRequestDto request) {
        var ingredients = request.ingredients() == null
                ? null
                : request.ingredients().stream().map(IngredientDto::toDomain).toList();

        ManualCorrectionCommand command = new ManualCorrectionCommand(
                request.dishName(),
                new Macros(request.carbsG(), request.fatG(), request.proteinG()),
                ingredients,
                request.healthTip(),
                request.note()
        );
        return MealAnalysisDto.from(correctMealManuallyUseCase.correctManually(id, command));
    }
}
