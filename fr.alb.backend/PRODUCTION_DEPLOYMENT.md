# ALB back-end — checklist de préparation à la production

Ce lot ne déploie rien sur le site en ligne : il fournit une configuration de production contrôlée, une image Docker et des tests de fichiers.

## Périmètre du back-office
Actualités, événements, bandeau, médias, partenaires, équipe et pages administrables prévues. Les ateliers, actions scolaires et l'aide administrative restent **statiques**.

## Configuration nécessaire

- `SPRING_PROFILES_ACTIVE=prod` (active la configuration `application-prod.yml`).
- `ALB_DB_URL` (PostgreSQL), `ALB_DB_USER`, `ALB_DB_PASSWORD`. Ne pas exposer PostgreSQL sur Internet.
- `ALB_ADMIN_USERNAME` (optionnel, `admin` par défaut), `ALB_ADMIN_PASSWORD` unique, **12 caractères minimum** ; jamais dans Git.
- `ALB_UPLOAD_DIR` : **chemin absolu vers un volume persistant et sauvegardé**, ex. `/data/uploads`.
- HTTPS obligatoire au niveau du reverse proxy ; le cookie JSESSIONID est alors automatiquement `Secure`, `HttpOnly` et `SameSite=Lax`.
- Utiliser idéalement **la même origine** (domaine + protocole) pour le site public, l'interface d'administration et l'API.

Le profil prod désactive la console H2, sélectionne PostgreSQL, applique les migrations Flyway puis vérifie la structure JPA, désactive l'affichage SQL et `open-in-view`. Le démarrage refuse un mot de passe admin faible ou un dossier d'upload relatif.

## Construire une image

Depuis `fr.alb.backend` :

```bash
docker build -t alb-backend:local .
```

Pour un hébergement mono-serveur, le fichier `docker-compose.prod.example.yml` fournit une base opérationnelle : base PostgreSQL sur réseau privé, API non exposée publiquement (liaison `127.0.0.1:8080`) et volumes persistants **distincts** pour les données PostgreSQL et les médias. Exemple de validation locale avec des variables stockées hors Git :

```bash
docker compose --env-file .env -f docker-compose.prod.example.yml config
docker compose --env-file .env -f docker-compose.prod.example.yml up -d --build
docker compose --env-file .env -f docker-compose.prod.example.yml logs --tail=100 api
```

**Attention :** ce fichier Compose ne configure **pas** de reverse proxy, de certificat TLS, de DNS, de sauvegardes ni de supervision. Il ne faut pas le considérer comme un déploiement public terminé. Le reverse proxy HTTPS devra servir l'API depuis la même origine que le back-office, et transmettre correctement les en-têtes `X-Forwarded-*`. Ne jamais rendre PostgreSQL accessible à Internet.

Publier l'image et déployer **uniquement après la recette et une sauvegarde**. L'application utilise le port 8080 à l'intérieur du conteneur et le répertoire `/data/uploads` pour les fichiers si `ALB_UPLOAD_DIR` est configuré ainsi. Fournir les variables sensibles par un gestionnaire de secrets ou un fichier de configuration hors Git. Ne pas publier directement le port 8080 en production sans reverse proxy HTTPS.

## Tests attendus avant feu vert

1. `mvn clean verify` : validation automatisée Maven.
2. Docker : construction réussie ; démarrage contre PostgreSQL et migration Flyway validée.
3. Authentification par session + CSRF : connexion, lecture admin, refus anonyme, refus écriture sans CSRF, déconnexion.
4. CRUD et publication des actualités ; médias publics accessibles, brouillons invisibles.
5. Upload : images JPEG/PNG/WebP valides acceptées, fichiers déguisés ou >5 Mo rejetés. La vérification de signature constitue un filtre initial, **pas** un analyseur antivirus ni un décodage complet de l'image.
6. Stockage : redémarrer le conteneur puis vérifier la persistance des médias et des données.
7. Sauvegarder puis **tester une restauration** de PostgreSQL **et** du volume d'images, avant d'autoriser la mise en production.
8. Vérifier les contenus réels du site et le raccordement des pages HTML/JS existantes avec les APIs publiques.

## Risques à traiter

- Absence d'interface de back-office complète : le back-end seul ne permet pas l'administration du site.
- Protection renforcée des connexions à étudier avant exposition : limitation des tentatives, observabilité, mises à jour régulières des dépendances.
- Aucun déploiement automatique n'est prévu dans ce lot.
- Ne pas migrer les contenus du site public sans sauvegarde et stratégie de retour arrière.

## Rappel Git

Ne pas commiter les fichiers `.env`, les vrais identifiants, les fichiers de la base ni les uploads. La fusion dans `main` reste soumise à une validation explicite.
