package fr.epita.nutrivision.itadaki.infra.config;

import fr.epita.nutrivision.itadaki.domain.service.CalorieCalculator;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DomainBeansConfig {

    @Bean
    public CalorieCalculator calorieCalculator() {
        return new CalorieCalculator();
    }
}
