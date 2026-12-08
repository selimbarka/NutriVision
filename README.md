# NutriVision – Itadaki

Application d'analyse nutritionnelle de plats à partir d'une photo : on envoie la photo d'un repas,
un modèle de vision (Spring AI + Groq) identifie le plat et estime ses glucides, lipides, protéines
et calories. L'utilisateur peut corriger une analyse, et retrouver toutes ses photos dans l'historique.

## Structure

```
.
├── fr.epita.NutriVision.itadaki/   Backend Spring Boot (Java 21, Maven)
└── itadaki-front/                  Frontend Angular 19
```

## Prérequis

- Java 21
- Node.js 20 ou 22 (et npm)
- Une clé API Groq : https://console.groq.com/keys

## Lancer le backend

La clé Groq est lue depuis la variable d'environnement `GROQ_API_KEY`, jamais écrite dans le code.
Voir `fr.epita.NutriVision.itadaki/application-example.properties` pour la liste des variables.

```bash
cd fr.epita.NutriVision.itadaki
export GROQ_API_KEY=votre_cle        # Windows PowerShell : $env:GROQ_API_KEY="votre_cle"
./mvnw spring-boot:run
```

Dans IntelliJ : *Run > Edit Configurations… > Environment variables* → `GROQ_API_KEY=votre_cle`.

Le backend démarre sur http://localhost:8080 :

| URL | Contenu |
|---|---|
| http://localhost:8080/swagger-ui.html | Documentation et test de l'API (Swagger UI) |
| http://localhost:8080/h2-console | Console de la base H2 en mémoire (JDBC URL : `jdbc:h2:mem:itadaki`, utilisateur `sa`, sans mot de passe) |

La base est en mémoire : elle est vidée à chaque redémarrage. Les photos sont enregistrées dans
`fr.epita.NutriVision.itadaki/uploads/` (non versionné).

### Tests

```bash
cd fr.epita.NutriVision.itadaki
./mvnw test
```

Les tests n'appellent pas Groq (le modèle est remplacé par un faux) : pas besoin de clé.

## Lancer le frontend

```bash
cd itadaki-front
npm install
npm start          # ng serve, sur http://localhost:4200
```

`proxy.conf.json` redirige les appels `/api/...` vers le backend (http://localhost:8080) :
lancer le backend avant le frontend.

## API

| Méthode | URL | Rôle |
|---|---|---|
| `POST` | `/api/photos` | Envoie une photo (multipart, champ `image`, JPEG/PNG/WebP/GIF, 3 Mo max), renvoie l'analyse |
| `POST` | `/api/analyses/{id}/correction` | Corrige une analyse : `{"indication": "..."}`, renvoie la nouvelle analyse |
| `GET` | `/api/historique` | Toutes les photos avec leurs analyses, plus récentes d'abord |
| `GET` | `/api/photos/{id}/image` | Fichier image d'une photo (utilisable dans une balise `<img>`) |

Le détail (schémas, codes d'erreur) est dans Swagger UI.
