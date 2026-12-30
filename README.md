# Variant 7 — Movie and TV Watchlist (A3)

## ER Diagram
\`\`\`mermaid
erDiagram
    SHOWS ||--o{ SHOW_GENRES : has
    GENRES ||--o{ SHOW_GENRES : categorizes
    SHOWS ||--o{ REVIEWS : receives

    SHOWS {
        uuid id PK
        text title
        text type
        int year
        text status
        numeric rating
        text poster_url
        int episode_count
        timestamptz created_at
    }
    GENRES {
        uuid id PK
        text name UK
        timestamptz created_at
    }
    SHOW_GENRES {
        uuid show_id PK, FK
        uuid genre_id PK, FK
        timestamptz created_at
    }
    REVIEWS {
        uuid id PK
        uuid show_id FK
        text author
        int score
        text text
        timestamptz created_at
    }
\`\`\`

## Tech & ON DELETE Choices
- **Driver:** `pg` (node-postgres) with parameterized queries (`$1, $2, ...`) for explicit SQL control and zero ORM overhead.
- **`show_genres.show_id`:** `ON DELETE CASCADE` (link rows are useless without the show).
- **`show_genres.genre_id`:** `ON DELETE RESTRICT` (prevents deleting a genre still used by shows).
- **`reviews.show_id`:** `ON DELETE RESTRICT` (protects existing reviews; returns `409 Conflict` on delete).

## Setup
\`\`\`bash
npm install
cp .env.example .env
# Edit DATABASE_URL in .env
npm run db:setup
npm start
\`\`\`

## Endpoints
| Method | Path | Purpose |
|---|---|---|
| GET | `/api/shows` | List shows (`q`, `status`, `sort`, `order`, `page`, `limit <= 50`) |
| GET | `/api/shows/:id` | Show details with genres and reviews (`?include=external`) |
| POST | `/api/shows` | Create show (`?enrich=true` fills poster/episode count from TVMaze) |
| PUT | `/api/shows/:id` | Update show |
| DELETE | `/api/shows/:id` | Delete show (`409` if reviews exist) |
| GET | `/api/shows/:id/reviews` | List reviews for a show |
| POST | `/api/shows/:id/reviews` | Add review & recalculate show rating (transaction) |
| GET | `/api/reports/reviews-summary` | Review count & average score per show |
| GET | `/api/external/tvmaze?q=` | Cached TVMaze lookup (10 min in-memory `Map`) |

## Report SQL
\`\`\`sql
SELECT s.id, s.title, s.type, s.year,
  COUNT(r.id)::int AS review_count,
  ROUND(AVG(r.score), 2) AS avg_score
FROM shows s
LEFT JOIN reviews r ON r.show_id = s.id
GROUP BY s.id
ORDER BY review_count DESC, s.title ASC;
\`\`\`

## External API (TVMaze)
Uses `TVMAZE_BASE_URL` from `.env`, 5s timeout (`AbortSignal.timeout(5000)`), status mapping (`400/404/502/504`), returns `title`, `premiereYear`, `genres`, `posterUrl`, `episodeCount`, and computed `estimatedHours`.