# NutriVision – Itadaki

Application full-stack d'analyse nutritionnelle de repas à partir de photos : **interface conversationnelle façon ChatGPT / DeepSeek** (mode sombre/clair, responsive mobile + bouton caméra), analyse IA Vision (Groq + Spring AI), recalcul calorique exact (Atwater), corrections en 2 modes (ré-analyse IA + édition manuelle) avec historique versionné, **Dashboard & Suivi 7 jours** (TDEE Mifflin-St Jeor + Chart.js), et **Coach Cuisine** équipé de `@Tool` et MCP.

## Organisation du monorepo

```text
.
├── docker-compose.yml              Orchestration complète front + back + volume H2/uploads persistant
├── .env.example                    Variables d'environnement Docker (copier vers .env)
├── fr.epita.NutriVision.itadaki/   Backend Spring Boot 4.2 (Java 21, Maven, Clean Architecture 4 couches, Dockerfile)
└── itadaki-front/                  Frontend Angular 19 (standalone, Signals, Chart.js, Nginx, Dockerfile)
```

## Architecture Backend (Clean Architecture — 4 couches)

Vérifiée automatiquement à chaque build par [ArchitectureTest.java](fr.epita.NutriVision.itadaki/src/test/java/fr/epita/nutrivision/itadaki/ArchitectureTest.java) (ArchUnit) :

* **`domain/`** : modèles métier purs (`Meal`, `MealAnalysis`, `Ingredient`, `Macros`, `UserProfile`, `DashboardSummary`, `RecipeSuggestion`), `CalorieCalculator` (Atwater `4G + 4P + 9L`, somme d'ingrédients, TDEE Mifflin-St Jeor), ports `port/in` (Use Cases) et `port/out` — **zéro dépendance Spring / JPA / Jackson**.
* **`application/`** : contrôleurs REST (`/api/meals`, `/api/profile`, `/api/dashboard`, `/api/coach`), DTOs OpenAPI 3 + validation `@Valid`, gestion d'erreurs RFC 7807 (`ProblemDetail`) et implémentation des Use Cases.
* **`adapters/`** :
  * `ai/` : `GroqVisionAdapter` (Chain-of-Thought structuré `visualObservation`, cohérence mathématique exacte `somme des ingrédients = total`, support d'un `hint` optionnel dès la `v1`), `GroqCoachAdapter` (pipeline 2 étapes Recherche Tools/MCP → JSON structuré + filtrage lecture seule & troncature défensive), `CalorieCalculatorTool` (`@Tool`).
  * `persistence/` : mappers Domain ↔ JPA.
  * `storage/` : `LocalFileStorageAdapter` (validation MIME, redimensionnement `<= 1024px`, compression JPEG, protection path-traversal).
* **`infra/`** : `config/` (`AiConfig` avec 2 `ChatClient` séparés Vision vs Coach, CORS, OpenAPI, `DataSeeder` 7 jours) et `persistence/` (`@Entity` JPA + Spring Data Repositories).

### Modèles IA, `@Tool` & MCP

| Rôle | Techno / Modèle | Détail |
|---|---|---|
| **Vision v1 & Ré-analyse v2** | Groq — `qwen/qwen3.8-27b` | `visionChatClient` dédié (`temperature=0.1`), Structured Output (`.entity(...)`), sans tools |
| **Coach Cuisine + Tools / MCP** | Groq — `qwen/qwen3.8-27b` | `coachChatClient` dédié avec `CalorieCalculatorTool` (`@Tool`) + MCP lecture seule |
| **MCP Nutrition** | Open Food Facts (`domdomegg/openfoodfacts-mcp`) | Configuré dans `src/main/resources/mcp-servers.json` (activable via `ITADAKI_MCP_ENABLED=true`) |
| **MCP Recettes (optionnel)** | TheMealDB (`Traves-Theberge/mealdb-mcp`) | À cloner/builder localement puis déclarer dans `mcp-servers.json` |

Pour activer **TheMealDB MCP** en plus d'Open Food Facts, ajoutez dans `fr.epita.NutriVision.itadaki/src/main/resources/mcp-servers.json` :
```json
"mealdb": {
  "command": "node",
  "args": ["/chemin/vers/mealdb-mcp/dist/index.js"]
}
```

## Interface Frontend (Angular 19 — ChatGPT / DeepSeek UX)

* **Shell Sidebar rétractable** (desktop) & **drawer tactile** (mobile `390px`, zéro débordement) avec historique des repas groupé par date (*Aujourd'hui*, *Hier*, *7 derniers jours*), mini-jauge du budget du jour et switch **Mode Sombre / Clair**.
* **Page Conversation (`/chat` & `/chat/:id`)** : écran d'accueil avec 4 chips, fil chronologique multi-versions (`AI_INITIAL` → `AI_REFINED` → `USER_MANUAL`), cartes nutritionnelles riches (barre macros, accordéon ingrédients pliable, lightbox photo, édition manuelle inline Atwater), cartes recettes Coach MCP et composer flottant (upload, glisser-déposer, `Ctrl+V`, bouton `📸 Caméra` sur mobile, précision `hint` optionnelle, pill `🍳 Coach Recette`).
* **Page Dashboard & Suivi (`/dashboard`)** en 3 onglets : *Vue d'ensemble* (KPIs, 4 jauges macros, courbe 7 jours `ng2-charts` adaptée Dark/Light), *Galerie* avec recherche live, et *Profil & TDEE*.

## Lancer avec Docker (recommandé)

Prérequis : Docker & Docker Compose uniquement.

```bash
cp .env.example .env
# Éditer .env pour renseigner GROQ_API_KEY (et optionnellement ITADAKI_MCP_ENABLED=true)
docker compose up --build
```

* **Application Frontend (Nginx + proxy `/api/`)** : http://localhost:4200
* **API Backend & Swagger UI** : http://localhost:8080/swagger-ui.html
* **Persistance** : la base H2 et les photos uploadées sont stockées dans le volume Docker nommé `itadaki_data` (`/app/data`).
* Arrêt propre : `docker compose down` (ajouter `-v` pour réinitialiser la base de données).

## Prérequis (sans Docker)

* Java 21
* Node.js 20+ et npm
* Une clé API Groq : https://console.groq.com/keys

## Lancer le backend

La clé Groq n'est jamais versionnée (voir `fr.epita.NutriVision.itadaki/application-example.properties`).

```bash
cd fr.epita.NutriVision.itadaki
export GROQ_API_KEY="votre_cle"
# Optionnel : activer les serveurs MCP externes (Open Food Facts)
# export ITADAKI_MCP_ENABLED=true
./mvnw spring-boot:run
```

Ou avec un fichier local ignoré par Git (`src/main/resources/application-local.properties`) :
```bash
cd fr.epita.NutriVision.itadaki
./mvnw spring-boot:run -Dspring-boot.run.profiles=local
```

| URL | Contenu |
|---|---|
| http://localhost:8080/swagger-ui.html | Documentation interactive OpenAPI 3 (Swagger UI) |
| http://localhost:8080/v3/api-docs | Contrat OpenAPI JSON |
| http://localhost:8080/h2-console | Console H2 (`jdbc:h2:file:./data/itadaki`, utilisateur `sa`, sans mot de passe) |

La base H2 fichier (`./data/itadaki`) et les images compressées (`./data/uploads/`) sont persistées localement et ignorées par Git. Au premier démarrage sur base vide, `DataSeeder` injecte un profil par défaut et 6 repas de démo sur 7 jours (`ITADAKI_SEED_ENABLED=false` pour désactiver).

## Lancer le frontend

```bash
cd itadaki-front
npm install
npm start          # http://localhost:4200 (proxy /api -> http://localhost:8080)
```

## Tests & couverture

Les tests n'appellent pas Groq et ne nécessitent aucune clé API :

```bash
# Backend (34 tests : domaine + ArchUnit + persistance + stockage + intégration MockMvc + OpenAPI + rapport JaCoCo)
cd fr.epita.NutriVision.itadaki
./mvnw test
# Rapport HTML : target/site/jacoco/index.html

# Frontend (build prod + 25 tests unitaires Karma/ChromeHeadless + couverture)
cd itadaki-front
npm run build
npx ng test --watch=false --browsers=ChromeHeadless --code-coverage
# Rapport HTML : coverage/itadaki-front/index.html
```

## Contrat API REST

| Méthode | Endpoint | Rôle |
|---|---|---|
| `POST` | `/api/meals` | Upload photo (`image`) + `hint` optionnel, compression JPEG `<= 1024px`, analyse Vision (`AI_INITIAL`) |
| `GET` | `/api/meals` | Historique des repas (plus récents d'abord) |
| `GET` | `/api/meals/{id}` | Détail d'un repas avec toutes ses versions d'analyse |
| `DELETE` | `/api/meals/{id}` | Supprime le repas et son fichier image |
| `GET` | `/api/meals/{id}/image` | Sert l'image JPEG stockée |
| `POST` | `/api/meals/{id}/reanalyze` | Ré-analyse IA (`AI_REFINED`) avec photo + analyse courante + feedback |
| `POST` | `/api/meals/{id}/manual-correction` | Correction manuelle (`USER_MANUAL`) avec recalcul Atwater |
| `GET` / `PUT` | `/api/profile` | Lecture / mise à jour du profil et calcul TDEE (Mifflin-St Jeor) |
| `GET` | `/api/dashboard?days=7` | Totaux du jour (dernière version par repas), objectifs et série sur N jours |
| `POST` | `/api/coach/suggest` | Suggestion de recette adaptée aux macros restantes (`@Tool` + MCP) |
