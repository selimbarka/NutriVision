# NutriVision — Itadaki : Diagrammes d'Architecture, Classes & Séquences

> [!NOTE]
> **Modèle natif Archi (`archimatetool.com`) disponible** : [itadaki-architecture.archimate](file:///home/azzouz/Documents/Dev/NutriVision/docs/architecture/itadaki-architecture.archimate)
>
> **Archi** utilise la notation **ArchiMate 3** (vues d'architecture applicative, objets de données et flux de processus). Le fichier `.archimate` contient les **3 vues prêtes à l'emploi** (54 éléments, 58 relations), et ce document fournit en complément les **diagrammes UML stricts** (Classes & Séquences) rendus directement.

## Ouvrir le modèle dans Archi (`https://www.archimatetool.com/`)

1. Téléchargez et ouvrez **Archi 5.x** depuis https://www.archimatetool.com/.
2. Faites **File → Open…** et sélectionnez `docs/architecture/itadaki-architecture.archimate`.
3. Dans l'arborescence à gauche (**Models → Views**), double-cliquez sur les 3 vues :
   - `01 - Diagramme de Classes (Domaine & Clean Architecture)`
   - `02 - Diagramme de Séquence : Scan Photo (v1) & Corrections (v2 / Manuel)`
   - `03 - Diagramme de Séquence : Coach Nutrition MCP (Open Food Facts + @Tool)`
4. Cliquez sur n'importe quel élément pour afficher ses **attributs, méthodes Java et endpoints REST** dans l'onglet **Properties → Documentation**, puis exportez en PNG/SVG/PDF via **File → Export → View As Image…**.

---

## 1. Diagramme de Classes UML (Domaine & Architecture Hexagonale)

```mermaid
classDiagram
    direction TB

    namespace Domain_Model {
        class Meal {
            +Long id
            +String imagePath
            +LocalDateTime eatenAt
            +List~MealAnalysis~ analyses
            +latestAnalysis() Optional~MealAnalysis~
            +nextVersion() int
        }

        class MealAnalysis {
            +Long id
            +int version
            +AnalysisSource source
            +String dishName
            +List~Ingredient~ ingredients
            +Macros macros
            +double calories
            +String healthTip
            +String userFeedback
            +LocalDateTime analyzedAt
        }

        class Ingredient {
            +String name
            +double quantityGrams
            +Macros macros
            +double calories
        }

        class Macros {
            +double carbsG
            +double fatG
            +double proteinG
            +add(Macros other) Macros
            +remainingAgainst(Macros target) Macros
            +round1(double value) double
        }

        class AnalysisSource {
            <<enumeration>>
            AI_INITIAL
            AI_REFINED
            USER_MANUAL
        }

        class UserProfile {
            +Long id
            +String name
            +double weightKg
            +double heightCm
            +int age
            +Sex sex
            +ActivityLevel activityLevel
            +NutritionGoal goal
            +defaultProfile() UserProfile
        }

        class DailyTargets {
            +double bmr
            +double tdee
            +double targetCalories
            +Macros targetMacros
        }

        class DashboardSummary {
            +LocalDate today
            +DailyTargets targets
            +double consumedCalories
            +Macros consumedMacros
            +double remainingCalories
            +Macros remainingMacros
            +List~DailyPoint~ history
        }

        class DailyPoint {
            +LocalDate date
            +double calories
            +Macros macros
            +int mealCount
        }

        class RecipeSuggestion {
            +String title
            +String description
            +List~String~ ingredients
            +List~String~ steps
            +Macros macros
            +double calories
            +String nutritionRationale
            +String source
        }

        class CalorieCalculator {
            <<domain service>>
            +caloriesFrom(Macros) double
            +sumIngredients(List~Ingredient~) NutritionTotals
            +normalizeIngredient(String, double, Macros) Ingredient
            +calculateDailyTargets(UserProfile) DailyTargets
        }
    }

    namespace Ports_Out {
        class AiVisionPort {
            <<interface>>
            +analyzeImage(StoredImage, String) VisionAnalysisResult
            +refineAnalysis(StoredImage, MealAnalysis, String) VisionAnalysisResult
        }

        class AiCoachPort {
            <<interface>>
            +suggestRecipe(DashboardSummary, String) RecipeSuggestion
        }

        class ImageStoragePort {
            <<interface>>
            +store(byte[], String) String
            +load(String) StoredImage
            +delete(String) void
        }

        class MealRepositoryPort {
            <<interface>>
            +saveMealWithAnalysis(Meal, MealAnalysis) Meal
            +addAnalysis(Long, MealAnalysis) MealAnalysis
            +findById(Long) Optional~Meal~
            +findAllOrderByEatenAtDesc() List~Meal~
            +findAllByEatenAtBetween(LocalDateTime, LocalDateTime) List~Meal~
            +deleteById(Long) void
        }

        class UserProfileRepositoryPort {
            <<interface>>
            +findDefault() Optional~UserProfile~
            +save(UserProfile) UserProfile
        }
    }

    namespace Application_Services {
        class MealApplicationService {
            +analyzeNewMeal(byte[], String, String) Meal
            +refineMeal(Long, String) MealAnalysis
            +correctManually(Long, ManualCorrectionCommand) MealAnalysis
            +listMeals() List~Meal~
            +getMeal(Long) Meal
            +deleteMeal(Long) void
            +getMealImage(Long) StoredImage
        }

        class DashboardApplicationService {
            +getDashboard(int days) DashboardSummary
        }

        class ProfileApplicationService {
            +getProfile() UserProfile
            +updateProfile(UserProfile) UserProfile
            +getDailyTargets() DailyTargets
        }

        class CoachApplicationService {
            +suggestRecipe(String preferences) RecipeSuggestion
        }
    }

    namespace Adapters {
        class GroqVisionAdapter {
            +analyzeImage(StoredImage, String) VisionAnalysisResult
            +refineAnalysis(StoredImage, MealAnalysis, String) VisionAnalysisResult
        }

        class GroqCoachAdapter {
            +suggestRecipe(DashboardSummary, String) RecipeSuggestion
        }

        class CalorieCalculatorTool {
            <<Spring AI Tool>>
            +calculateCalories(double, double, double) double
        }

        class LocalFileStorageAdapter {
            +store(byte[], String) String
            +load(String) StoredImage
            +delete(String) void
        }

        class JpaMealRepositoryAdapter
        class JpaUserProfileRepositoryAdapter
    }

    Meal "1" *-- "1..*" MealAnalysis : analyses
    MealAnalysis "1" *-- "0..*" Ingredient : ingredients
    MealAnalysis "1" *-- "1" Macros : macros
    MealAnalysis --> "1" AnalysisSource : source
    Ingredient "1" *-- "1" Macros : macros
    DashboardSummary "1" *-- "1" DailyTargets : targets
    DashboardSummary "1" *-- "0..*" DailyPoint : history
    DailyTargets "1" *-- "1" Macros : targetMacros
    RecipeSuggestion "1" *-- "1" Macros : macros
    CalorieCalculator ..> UserProfile : lit
    CalorieCalculator ..> DailyTargets : calcule TDEE
    CalorieCalculator ..> Macros : Atwater

    MealApplicationService --> AiVisionPort
    MealApplicationService --> ImageStoragePort
    MealApplicationService --> MealRepositoryPort
    MealApplicationService --> CalorieCalculator
    DashboardApplicationService --> MealRepositoryPort
    DashboardApplicationService --> ProfileApplicationService
    ProfileApplicationService --> UserProfileRepositoryPort
    ProfileApplicationService --> CalorieCalculator
    CoachApplicationService --> DashboardApplicationService
    CoachApplicationService --> AiCoachPort

    GroqVisionAdapter ..|> AiVisionPort
    GroqVisionAdapter --> CalorieCalculator
    GroqCoachAdapter ..|> AiCoachPort
    GroqCoachAdapter --> CalorieCalculatorTool
    CalorieCalculatorTool --> CalorieCalculator
    LocalFileStorageAdapter ..|> ImageStoragePort
    JpaMealRepositoryAdapter ..|> MealRepositoryPort
    JpaUserProfileRepositoryAdapter ..|> UserProfileRepositoryPort
```

---

## 2. Diagramme de Séquence UML — Scan Photo (v1), Ré-analyse IA (v2) & Correction Manuelle

```mermaid
sequenceDiagram
    autonumber
    actor User as Utilisateur
    participant Front as Angular ChatComponent
    participant Ctrl as MealController
    participant Svc as MealApplicationService
    participant Storage as LocalFileStorageAdapter
    participant Vision as GroqVisionAdapter
    participant Groq as Groq API (Llama 4 Scout)
    participant Calc as CalorieCalculator
    participant Repo as JpaMealRepositoryAdapter (H2)

    rect rgb(30, 41, 59)
        Note over User,Repo: Flux 1 — Scan d'une assiette (v1 : AI_INITIAL)
        User->>Front: Photo (fichier / caméra mobile) + hint optionnel
        Front->>Ctrl: POST /api/meals (multipart/form-data)
        Ctrl->>Svc: analyzeNewMeal(bytes, contentType, hint)
        Svc->>Storage: store(bytes, contentType) [compression <= 1024px JPEG]
        Storage-->>Svc: imagePath ("uuid.jpg")
        Svc->>Storage: load(imagePath)
        Storage-->>Svc: StoredImage
        Svc->>Vision: analyzeImage(compressedImage, hint)
        Vision->>Groq: ChatClient Vision + Structured Output (VisionPayload)
        Groq-->>Vision: VisionPayload (plat, ingrédients, macros, conseil)
        Vision->>Calc: normalizeIngredient() & sumIngredients()
        Calc-->>Vision: VisionAnalysisResult normalisé
        Vision-->>Svc: VisionAnalysisResult
        Svc->>Calc: caloriesFrom(macros) [4G + 4P + 9L]
        Calc-->>Svc: exactCalories
        Svc->>Repo: saveMealWithAnalysis(Meal, MealAnalysis v1 AI_INITIAL)
        Repo-->>Svc: Meal persisté (id)
        Svc-->>Ctrl: Meal
        Ctrl-->>Front: 201 Created (MealDetailDto)
        Front-->>User: Affiche carte nutritionnelle + redirection /chat/{id}
    end

    rect rgb(55, 48, 30)
        Note over User,Repo: Flux 2 — Ré-analyse IA (v2 : AI_REFINED)
        User->>Front: Saisit correction ("C'est du thon, 200g de riz")
        Front->>Ctrl: POST /api/meals/{id}/reanalyze { feedback }
        Ctrl->>Svc: refineMeal(mealId, feedback)
        Svc->>Repo: findById(mealId)
        Repo-->>Svc: Meal (avec analyse v1)
        Svc->>Storage: load(meal.imagePath)
        Storage-->>Svc: StoredImage
        Svc->>Vision: refineAnalysis(image, previousAnalysis, feedback)
        Vision->>Groq: Photo + analyse v1 + feedback utilisateur
        Groq-->>Vision: VisionPayload affiné
        Vision-->>Svc: refinedVision
        Svc->>Calc: caloriesFrom(refinedVision.macros)
        Calc-->>Svc: exactCalories
        Svc->>Repo: addAnalysis(mealId, MealAnalysis v2 AI_REFINED)
        Repo-->>Svc: MealAnalysis v2
        Ctrl-->>Front: 200 OK (MealAnalysisDto v2)
        Front-->>User: Ajoute v2 dans la conversation (historique conservé)
    end

    rect rgb(25, 50, 42)
        Note over User,Repo: Flux 3 — Correction manuelle directe (v3 : USER_MANUAL)
        User->>Front: Édite nom du plat & macros (G / L / P)
        Front->>Ctrl: POST /api/meals/{id}/manual-correction
        Ctrl->>Svc: correctManually(mealId, command)
        Svc->>Calc: caloriesFrom(macros) [Atwater exact]
        Calc-->>Svc: exactCalories
        Svc->>Repo: addAnalysis(mealId, MealAnalysis v3 USER_MANUAL)
        Repo-->>Svc: MealAnalysis v3
        Ctrl-->>Front: 200 OK (MealAnalysisDto v3)
        Front-->>User: Affiche version manuelle + met à jour le budget du jour
    end
```

---

## 3. Diagramme de Séquence UML — Coach Nutrition MCP (Open Food Facts + `@Tool`)

```mermaid
sequenceDiagram
    autonumber
    actor User as Utilisateur
    participant Front as Angular ChatComponent
    participant Ctrl as CoachController
    participant CoachSvc as CoachApplicationService
    participant DashSvc as DashboardApplicationService
    participant Adapter as GroqCoachAdapter
    participant Groq as Groq API (Llama 3.3 70B)
    participant MCP as Open Food Facts MCP (stdio)
    participant Tool as CalorieCalculatorTool (@Tool)

    User->>Front: Active mode Coach MCP + demande ("Rapide 15 min, protéiné")
    Front->>Ctrl: POST /api/coach/suggest { preferences }
    Ctrl->>CoachSvc: suggestRecipe(preferences)
    CoachSvc->>DashSvc: getDashboard(1)
    DashSvc-->>CoachSvc: DashboardSummary (calories & macros restants du jour)
    CoachSvc->>Adapter: suggestRecipe(todaySummary, preferences)
    Adapter->>Groq: Prompt système + macros restantes + préférences + tools

    opt Vérification produit / macros réelles
        Groq->>MCP: Tool call (read-only search Open Food Facts)
        MCP-->>Groq: Valeurs nutritionnelles & Nutri-Score
    end

    opt Validation calorique exacte Atwater
        Groq->>Tool: calculateCalories(carbsG, fatG, proteinG)
        Tool-->>Groq: 4G + 4P + 9L (kcal exactes)
    end

    Groq-->>Adapter: RecipeSuggestionPayload (JSON structuré)
    Adapter-->>CoachSvc: RecipeSuggestion
    CoachSvc-->>Ctrl: RecipeSuggestion
    Ctrl-->>Front: 200 OK (RecipeSuggestionDto)
    Front-->>User: Affiche la carte recette équilibrée dans le Chat
```
