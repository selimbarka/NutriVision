package fr.epita.nutrivision.itadaki.infra.config;

import fr.epita.nutrivision.itadaki.domain.model.AnalysisSource;
import fr.epita.nutrivision.itadaki.domain.model.Ingredient;
import fr.epita.nutrivision.itadaki.domain.model.Macros;
import fr.epita.nutrivision.itadaki.domain.model.Meal;
import fr.epita.nutrivision.itadaki.domain.model.MealAnalysis;
import fr.epita.nutrivision.itadaki.domain.model.UserProfile;
import fr.epita.nutrivision.itadaki.domain.port.out.ImageStoragePort;
import fr.epita.nutrivision.itadaki.domain.port.out.MealRepositoryPort;
import fr.epita.nutrivision.itadaki.domain.port.out.UserProfileRepositoryPort;
import fr.epita.nutrivision.itadaki.domain.service.CalorieCalculator;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.Font;
import java.awt.GradientPaint;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Pré-remplit un profil par défaut et 6 repas réalistes sur 7 jours si la base est vide.
 * Désactivé automatiquement dans les tests via itadaki.seed.enabled=false.
 */
@Component
@ConditionalOnProperty(name = "itadaki.seed.enabled", havingValue = "true")
public class DataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final UserProfileRepositoryPort profileRepository;
    private final MealRepositoryPort mealRepository;
    private final ImageStoragePort imageStorage;
    private final CalorieCalculator calorieCalculator;

    public DataSeeder(UserProfileRepositoryPort profileRepository,
                      MealRepositoryPort mealRepository,
                      ImageStoragePort imageStorage,
                      CalorieCalculator calorieCalculator) {
        this.profileRepository = profileRepository;
        this.mealRepository = mealRepository;
        this.imageStorage = imageStorage;
        this.calorieCalculator = calorieCalculator;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (profileRepository.findDefault().isEmpty()) {
            profileRepository.save(UserProfile.defaultProfile());
        }
        if (mealRepository.count() > 0) {
            return;
        }

        log.info("Base vide : initialisation des 6 repas de démonstration NutriVision sur 7 jours.");
        LocalDate today = LocalDate.now();

        seedMeal(today.minusDays(5).atTime(12, 30), "Poke Bowl Saumon Avocat",
                new Color(0x16, 0xA3, 0x4A), new Color(0x0D, 0x94, 0x88),
                List.of(
                        calorieCalculator.normalizeIngredient("Riz vinaigré", 160, new Macros(46, 0.5, 4)),
                        calorieCalculator.normalizeIngredient("Saumon frais", 120, new Macros(0, 14, 25)),
                        calorieCalculator.normalizeIngredient("Avocat", 60, new Macros(5, 9, 1.2)),
                        calorieCalculator.normalizeIngredient("Edamame & concombre", 80, new Macros(7, 2.5, 6))
                ),
                "Excellent apport en oméga-3 et glucides complexes ; pensez à limiter la sauce soja sucrée.");

        seedMeal(today.minusDays(4).atTime(19, 45), "Poulet rôti, quinoa et brocolis",
                new Color(0xEA, 0x58, 0x0C), new Color(0xD9, 0x77, 0x06),
                List.of(
                        calorieCalculator.normalizeIngredient("Blanc de poulet rôti", 150, new Macros(0, 5, 44)),
                        calorieCalculator.normalizeIngredient("Quinoa cuit", 140, new Macros(30, 2.5, 6)),
                        calorieCalculator.normalizeIngredient("Brocolis vapeur & huile d'olive", 130, new Macros(6, 7, 4))
                ),
                "Assiette très riche en protéines maigres et fibres, idéale après une séance de sport.");

        seedMeal(today.minusDays(3).atTime(13, 0), "Salade César au poulet",
                new Color(0x65, 0xA3, 0x0D), new Color(0x15, 0x80, 0x3D),
                List.of(
                        calorieCalculator.normalizeIngredient("Poulet grillé", 130, new Macros(0, 4.5, 38)),
                        calorieCalculator.normalizeIngredient("Laitue romaine & parmesan", 120, new Macros(4, 9, 10)),
                        calorieCalculator.normalizeIngredient("Croûtons & sauce César", 65, new Macros(22, 14, 4))
                ),
                "Bon apport protéique ; une sauce allégée au yaourt grec permettrait de réduire les lipides.");

        Meal risottoMeal = seedMeal(today.minusDays(2).atTime(20, 10), "Pâtes à la crème",
                new Color(0xCA, 0x8A, 0x04), new Color(0xA1, 0x62, 0x07),
                List.of(
                        calorieCalculator.normalizeIngredient("Pâtes cuites", 200, new Macros(62, 2, 10)),
                        calorieCalculator.normalizeIngredient("Sauce crème", 80, new Macros(4, 22, 2))
                ),
                "Plat énergétique ; accompagnez-le de légumes verts pour augmenter l'apport en fibres.");

        // Ajoute une version corrigée AI_REFINED pour illustrer l'historique des versions dès la démo
        List<Ingredient> refinedIngredients = List.of(
                calorieCalculator.normalizeIngredient("Riz Arborio (risotto)", 190, new Macros(52, 6, 6)),
                calorieCalculator.normalizeIngredient("Champignons de Paris sautés", 110, new Macros(4, 3, 3.5)),
                calorieCalculator.normalizeIngredient("Parmesan râpé", 25, new Macros(1, 7, 9))
        );
        var refinedTotals = calorieCalculator.sumIngredients(refinedIngredients);
        mealRepository.addAnalysis(risottoMeal.id(), new MealAnalysis(
                null,
                2,
                AnalysisSource.AI_REFINED,
                "Risotto crémeux aux champignons",
                refinedIngredients,
                refinedTotals.macros(),
                refinedTotals.calories(),
                "Bon équilibre en glucides ; vous pouvez ajouter une source de protéines pour le dîner.",
                "Ce ne sont pas des pâtes mais un risotto aux champignons avec un peu de parmesan.",
                today.minusDays(2).atTime(20, 14)
        ));

        seedMeal(today.minusDays(1).atTime(12, 45), "Saumon grillé et patate douce",
                new Color(0x02, 0x84, 0xC7), new Color(0x03, 0x69, 0xA1),
                List.of(
                        calorieCalculator.normalizeIngredient("Pavé de saumon grillé", 150, new Macros(0, 18, 31)),
                        calorieCalculator.normalizeIngredient("Patate douce rôtie", 180, new Macros(38, 2, 3.5)),
                        calorieCalculator.normalizeIngredient("Haricots verts", 120, new Macros(6, 1, 2.5))
                ),
                "Repas complet à index glycémique modéré, riche en bons lipides et potassium.");

        seedMeal(today.atTime(12, 15), "Bol méditerranéen falafels et houmous",
                new Color(0x05, 0x96, 0x69), new Color(0x04, 0x78, 0x57),
                List.of(
                        calorieCalculator.normalizeIngredient("Falafels au four (4 pièces)", 120, new Macros(26, 10, 12)),
                        calorieCalculator.normalizeIngredient("Houmous maison", 60, new Macros(10, 7, 4.5)),
                        calorieCalculator.normalizeIngredient("Boulgour & crudités", 160, new Macros(32, 3, 6))
                ),
                "Très bon apport en protéines végétales et fibres ; parfait pour tenir jusqu'au dîner.");
    }

    private Meal seedMeal(LocalDateTime eatenAt, String dishName, Color c1, Color c2,
                          List<Ingredient> ingredients, String healthTip) {
        String imagePath = imageStorage.store(generatePlaceholderJpeg(dishName, c1, c2), "image/jpeg");
        var totals = calorieCalculator.sumIngredients(ingredients);
        MealAnalysis initial = new MealAnalysis(
                null,
                1,
                AnalysisSource.AI_INITIAL,
                dishName,
                ingredients,
                totals.macros(),
                totals.calories(),
                healthTip,
                null,
                eatenAt
        );
        return mealRepository.saveMealWithAnalysis(new Meal(null, imagePath, eatenAt, List.of()), initial);
    }

    private static byte[] generatePlaceholderJpeg(String title, Color c1, Color c2) {
        BufferedImage img = new BufferedImage(800, 560, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
            g.setPaint(new GradientPaint(0, 0, c1, 800, 560, c2));
            g.fillRect(0, 0, 800, 560);

            // Assiette stylisée
            g.setColor(new Color(255, 255, 255, 38));
            g.fillOval(220, 80, 360, 360);
            g.setColor(new Color(255, 255, 255, 70));
            g.fillOval(260, 120, 280, 280);

            g.setColor(Color.WHITE);
            g.setFont(new Font(Font.SANS_SERIF, Font.BOLD, 28));
            String label = title.length() > 36 ? title.substring(0, 35) + "…" : title;
            int width = g.getFontMetrics().stringWidth(label);
            g.drawString(label, Math.max(24, (800 - width) / 2), 495);

            g.setFont(new Font(Font.SANS_SERIF, Font.PLAIN, 16));
            String subtitle = "NutriVision · Repas démo";
            int subW = g.getFontMetrics().stringWidth(subtitle);
            g.setColor(new Color(255, 255, 255, 210));
            g.drawString(subtitle, (800 - subW) / 2, 526);
        } finally {
            g.dispose();
        }
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            ImageIO.write(img, "jpg", out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new IllegalStateException("Impossible de générer l'image démo", e);
        }
    }
}
