# MyTracker — личен дневник

Spring Boot (Maven) + PostgreSQL backend, React (Vite) frontend.

## Run

0. Passwords: create a `.env` file with `DB_NAME`, `DB_USER` and `DB_PASSWORD`. For Kubernetes, also create
   `k8s/05-secrets.yaml` with the Secrets `postgres-secret` (`POSTGRES_PASSWORD`) and `backend-secret` (`DB_PASSWORD`, same value). Git ignores both files.
1. Database: `docker compose up -d` (PostgreSQL 17 on port 5432, db/user/password from `.env`).
   The backend reads `DB_USER` and `DB_PASSWORD` from the same `.env` when started from the project folder.
   Other database: set `DB_URL`, `DB_USER`, `DB_PASSWORD`.
2. Backend: run `MyTrackerApplication` in IntelliJ (JDK 21), or `mvnw spring-boot:run`. Runs on http://localhost:8080
3. Frontend while developing: `cd frontend`, `npm install`, `npm run dev`, then open http://localhost:5173
   (calls to `/api` go to the backend).
   `npm run build` writes the app into `src/main/resources/static`, so the backend serves it on :8080 as well.

## Backend layers

- `domain`: entities with their business rules (`model`), repositories (`repository`), business exceptions (`exception`).
- `application`: services with the use cases and transactions (`service`), records for input and output (`dto`).
- `web`: thin REST controllers (`controller`), session check (`security`), exception → HTTP mapping (`ErrorHandler`).

## API

| | |
|---|---|
| `POST /api/auth/register`, `/login`, `/logout`, `GET /api/auth/me` | session in an HttpOnly cookie |
| `GET /api/days` | dates that have content, newest first |
| `GET/PUT /api/days/{yyyy-mm-dd}` | notes, meals, supplements of a day |
| `GET /api/days/summary?year=&month=` | month summary, built fresh on every call |
| `POST /api/images` (multipart `files`, `date` / `folderId` / `notebook`) | upload pictures |
| `GET /api/images?date=`, `GET /api/images/notebook`, `GET /api/images/{id}/raw` | list / load pictures |
| `PUT /api/images/{id}/move`, `DELETE /api/images/{id}` | move to a folder / delete |
| `GET/POST /api/nodes`, `GET/PUT/DELETE /api/nodes/{id}` | notebook folders and files |
