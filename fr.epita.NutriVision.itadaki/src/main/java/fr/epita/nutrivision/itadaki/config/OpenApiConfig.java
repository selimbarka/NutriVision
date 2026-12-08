package fr.epita.nutrivision.itadaki.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Info;
import org.springframework.context.annotation.Configuration;

@Configuration
@OpenAPIDefinition(info = @Info(
        title = "Itadaki – API NutriVision",
        version = "v1",
        description = "Analyse nutritionnelle de photos de plats par IA (Spring AI + Groq)."))
public class OpenApiConfig {
}
