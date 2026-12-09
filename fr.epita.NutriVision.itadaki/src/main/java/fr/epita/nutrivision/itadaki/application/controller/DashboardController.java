package fr.epita.nutrivision.itadaki.application.controller;

import fr.epita.nutrivision.itadaki.application.dto.DashboardDto;
import fr.epita.nutrivision.itadaki.domain.port.in.GetDashboardUseCase;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(path = "/api/dashboard", produces = MediaType.APPLICATION_JSON_VALUE)
@Tag(name = "Dashboard & Évolution", description = "Suivi journalier des macros/calories et courbe sur 7 jours")
public class DashboardController {

    private final GetDashboardUseCase dashboardUseCase;

    public DashboardController(GetDashboardUseCase dashboardUseCase) {
        this.dashboardUseCase = dashboardUseCase;
    }

    @Operation(summary = "Tableau de bord nutritionnel du jour et historique sur N jours")
    @GetMapping
    public DashboardDto getDashboard(
            @Parameter(description = "Nombre de jours dans la courbe d'évolution (1 à 30)", example = "7")
            @RequestParam(defaultValue = "7") int days) {
        return DashboardDto.from(dashboardUseCase.getDashboard(days));
    }
}
