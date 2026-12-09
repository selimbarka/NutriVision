package fr.epita.nutrivision.itadaki.adapters.ai;

import fr.epita.nutrivision.itadaki.domain.service.CalorieCalculator;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class CalorieCalculatorToolTest {

    private final CalorieCalculatorTool tool = new CalorieCalculatorTool(new CalorieCalculator());

    @Test
    void calculatesAtwaterCaloriesViaTool() {
        assertThat(tool.calculateCaloriesAtwater(40, 10, 30)).isEqualTo(370.0);
    }

    @Test
    void calculatesDailyTargetsViaTool() {
        var targets = tool.calculateDailyTargetTdee(75, 180, 30, "MALE", "MODERATE", "MAINTAIN");
        assertThat(targets.bmr()).isEqualTo(1730.0);
        assertThat(targets.tdee()).isEqualTo(2682.0);
    }
}
