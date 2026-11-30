# ALB — PostgreSQL local

## Prerequisites
Docker Desktop running, Java 21, Maven, DBeaver. Run commands from `fr.alb.backend/`.

## Start database
```bash
docker compose up -d
docker compose ps
```

Docker downloads the `postgres:16-alpine` image on first run, creates the `alb-postgres` container and persistent named volume. PostgreSQL is exposed at localhost:5433 (container port 5432).

## Start API

Create a local `.env` file from `.env.example` and configure the
PostgreSQL connection variables.

In Git Bash, run:

```bash
set -a
source .env
set +a
mvn spring-boot:run -Dspring-boot.run.profiles=postgres
```

The `.env` file must not be committed to Git.

## DBeaver connection
- Type: PostgreSQL
- Host: localhost
- Port: 5433
- Database: alb_db
- Username: alb_user
- Password: value configured in the local `.env` file
- Test Connection, then Finish. Expand Schemas > public > Tables.

## Verify persistence
Use Bruno to POST a news item to `http://localhost:8080/api/news`. In DBeaver, run:
```sql
SELECT id, title, published, created_at FROM news ORDER BY id DESC;
SELECT id, file_name, file_path FROM media ORDER BY id DESC;
SELECT version, description, success FROM flyway_schema_history ORDER BY installed_rank;
```
Restart the Spring Boot app; the inserted rows remain in PostgreSQL. Flyway migration metadata is also persisted.

## Stop / reset
`docker compose down` stops the database and **keeps** the named volume and its data.
`docker compose down -v` **irreversibly deletes local database data**.

## Configuration and security
`ALB_DB_URL` and `ALB_DB_USER` can override local defaults. Do not use the example password in production or commit real secrets. If you change POSTGRES_PASSWORD after the volume was initialized, the existing database user's password does not automatically change. The `uploads/` directory stores uploaded files separately from PostgreSQL: back up both for complete restoration.

## Scope
The deferred TeamMember ↔ Media relation is intentionally **not** added to this migration. Add it later in a separate Flyway migration. Schema validation and an end-to-end run on the user's Windows Docker environment are still required before merging.


## Manual verification report — 2026-10-08

Executed by the project developer on Windows:
- Docker PostgreSQL container started successfully and accepted connections.
- DBeaver connected to `localhost:5433/alb_db`.
- Spring Boot started successfully with the `postgres` profile; Flyway migration V1 executed.
- All seven domain tables and `flyway_schema_history` were visible in DBeaver.
- News POST and GET succeeded, with the inserted row visible in DBeaver.
- After stopping and restarting Spring Boot, the same news row remained in DBeaver and was accessible from Bruno.
- News PUT and DELETE succeeded; changes were verified in Bruno and DBeaver.

- Automated Maven verification: `mvn clean verify` completed with `BUILD SUCCESS` (reported by the developer on Windows).

Still pending: review of local Git working tree and final pull-request review.

## Sécurité de l'API d'administration (sessions et CSRF)

Depuis la PR #8, l'authentification HTTP Basic **n'est plus utilisée**.

- Les accès anonymes en lecture sont limités à `GET /api/public/**` et à l'initialisation CSRF.
- L'administrateur se connecte avec `POST /api/auth/login`, reçoit un cookie de session `JSESSIONID` et utilise le jeton `X-CSRF-TOKEN` pour POST/PUT/PATCH/DELETE.
- Consulter `ADMIN_SESSION_AUTH.md` pour le parcours de connexion Bruno et le rappel de ne pas versionner les mots de passe.
- Un média public est accessible via `GET /api/public/media/{id}/file` uniquement s'il est associé à un contenu public. Voir `BACKEND_PUBLIC_API.md`.

## Préparation de production

La configuration `postgres` sert au développement local avec PostgreSQL. Pour la production, activer le profil **`prod`** : configuration PostgreSQL obligatoire, migrations Flyway, cookie Secure et dossier d'uploads persistant. Suivre `PRODUCTION_DEPLOYMENT.md` ; ne pas exposer H2 ou la base de données sur Internet.

```bash
mvn clean verify
```

Le workflow GitHub Actions de ce projet exécute la compilation et les tests en intégration continue. Le profil de production, la construction Docker et le démarrage contre PostgreSQL seront également vérifiés par la CI de la PR de durcissement.
