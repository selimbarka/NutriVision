package fr.epita.nutrivision.itadaki.infra.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Info;
import org.springframework.context.annotation.Configuration;

@Configuration
@OpenAPIDefinition(info = @Info(
        title = "Itadaki – API NutriVision",
        version = "v2",
        description = "Analyse nutritionnelle de repas par IA (Groq Vision + Structured Output), corrections versionnées, TDEE/Dashboard 7 jours et Coach Cuisine MCP."))
public class OpenApiConfig {
}
