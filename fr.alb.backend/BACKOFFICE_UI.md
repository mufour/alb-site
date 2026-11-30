# Back-office ALB — première interface utilisable

## Accès local

Démarrer le back-end Spring Boot depuis fr.alb.backend avec son environnement configuré (Java 21, PostgreSQL, variables d'environnement, profil postgres).

Ouvrir http://localhost:8080/backoffice/index.html dans un navigateur moderne.

Connecter le compte indiqué par ALB_ADMIN_USERNAME et ALB_ADMIN_PASSWORD. Le navigateur conserve un cookie HttpOnly JSESSIONID ; le JavaScript utilise GET /api/auth/csrf puis envoie X-CSRF-TOKEN pour les modifications. Aucune valeur secrète n'est ajoutée au code source ni stockée dans le navigateur à long terme. Après une connexion réussie, l'application renouvelle le jeton CSRF.

En cas d'erreur, vérifier l'onglet « Réseau » du navigateur, puis les logs Spring Boot. Le back-office doit être chargé par l'API sur la même origine (protocole + domaine + port), pas depuis file://.

## Périmètre de cette interface

| Rubrique | Endpoint ADMIN | Opérations |
| --- | --- | --- |
| Actualités | /api/admin/news | Liste, création, modification, suppression, publication, dépublication |
| Événements | /api/events | CRUD, case « publié » |
| Bandeau d'accueil | /api/banner-images | CRUD, ordre, actif/inactif |
| Partenaires | /api/partners | CRUD, type, description, logo et ordre |
| Équipe | /api/team-members | CRUD, rôle, biographie et ordre |
| Pages | /api/pages | CRUD par slug, image |
| Médias | /api/media | Liste, aperçu, import et suppression |

La première version utilise les endpoints liste non paginés (pour l'affichage initial). Optimiser la pagination et la recherche pour de grands volumes. La suppression d'un média référencé par un contenu peut échouer avec 409 Conflict : c'est un garde-fou côté base de données.

**Important :** cette interface n'altère pas automatiquement les pages PHP existantes. Elle écrit dans la base de données du back-end. Le raccordement du site public aux endpoints /api/public/** et la reprise de ses données actuelles sont un lot séparé, à effectuer avec sauvegarde et stratégie de retour arrière.

Les pages ateliers, actions scolaires et aide administrative restent hors périmètre du back-office et sont modifiées manuellement, conformément au choix de l'association.

## Stratégie de déploiement

L'interface est actuellement distribuée avec Spring Boot sous /backoffice/index.html. En production, utiliser le proxy HTTPS sur le domaine existant pour exposer /api/** et /backoffice/** depuis la même origine que le site PHP. Ne pas utiliser une URL en HTTP et une autre en HTTPS pour la connexion.

Le proxy doit transmettre correctement les cookies, l'hôte et les en-têtes X-Forwarded-*. Ne pas exposer directement le port 8080 sur Internet. Le profil de production, le volume d'uploads persistant, les sauvegardes PostgreSQL et la restauration restent régis par PRODUCTION_DEPLOYMENT.md.

Par prudence, conserver cette PR en brouillon jusqu'à validation des tests et d'un parcours de création / modification / suppression en navigateur.

## Recette fonctionnelle avant fusion

1. Dans GitHub Actions : job Maven (dont les tests de ressources statiques), job Docker, job PostgreSQL + Flyway.
2. En local : ouvrir /backoffice/index.html déconnecté et se connecter avec le compte ADMIN ; GET /api/auth/me doit donner 200 après connexion.
3. Vérifier création et modification d'une actualité brouillon, puis publier/dépublier et supprimer ; le contenu public ne doit afficher que les actualités publiées.
4. Importer une image JPEG/PNG/WebP valide, l'attribuer à un bandeau, vérifier l'affichage public et l'ordre.
5. Modifier un événement, un partenaire, un membre de l'équipe et une page ; contrôler la persistance dans PostgreSQL.
6. Se déconnecter ; une requête ADMIN doit ensuite renvoyer 401.
7. Ne jamais essayer ces changements sur les contenus du site en production sans sauvegarde ni site de recette.

## Sécurité du navigateur

Les contenus non fiables sont insérés avec textContent dans l'interface : ils ne deviennent pas du HTML exécutable. Les données de formulaire sont envoyées via JSON et le même jeton CSRF. Les mots de passe ne figurent ni dans les URL, ni dans un fichier versionné. La page de connexion elle-même est accessible anonymement, mais les API restent réservées à ADMIN. À terme, renforcer la défense contre les tentatives de connexion répétées, le monitoring et les contrôles d'accès.
