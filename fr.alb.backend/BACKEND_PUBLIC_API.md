# ALB : API de lecture publique

## Rubriques publiques existantes
- `GET /api/public/news` : actualités publiées
- `GET /api/public/events` : événements publiés
- `GET /api/public/banner-images` : images du bandeau actives
- `GET /api/public/partners` : partenaires
- `GET /api/public/team-members` : équipe

## Endpoints ajoutés par ce lot
- `GET /api/public/pages` : liste des pages du site
- `GET /api/public/pages/{slug}` : page par son slug
- `GET /api/public/media/{id}/file` : image uniquement si associée à un contenu public

L'image d'un brouillon d'actualité, d'un événement non publié ou d'un bandeau inactif n'est **pas** exposée publiquement, sauf si elle est également utilisée par un autre contenu public. Les pages et partenaires sont publics dès leur création : ne pas leur associer un média à garder privé.

Le fichier `MediaResponse.filePath` existant reste un lien vers `/api/media/file/...` **réservé à ADMIN**. Le site public doit construire l'URL de l'image à partir du champ `imageId` renvoyé par les DTO :
`/api/public/media/{imageId}/file`. La base de données existante n'a pas besoin de migration pour ces URLs.

Les modifications `POST`, `PUT`, `PATCH`, `DELETE` des contenus et l'upload restent réservés aux administrateurs. Cette branche est indépendante de la PR d'authentification par session (#8) : après fusion de cette dernière, les requêtes administrateur utiliseront les cookies et les jetons CSRF, pas Basic Auth.

## Recette
- Lancer `mvn clean verify` localement.
- Tester `GET /api/public/pages` sans authentification : 200.
- Tester `GET /api/public/pages/{slug}` pour un slug réel : 200 ; slug inexistant : 404.
- Tester `GET /api/public/media/{id}/file` avec l'identifiant d'une image réellement visible sur le site : 200 avec un contenu image.
- Tester une image utilisée uniquement par un brouillon : 404.
- Tester `GET /api/media/{id}/file` sans authentification : 401.

## Points à finaliser avant la mise en production complète
Il reste à connecter les éléments HTML du site public à ces données ; mettre en place une interface administrateur pour tous les modules ; gérer le contenu des ateliers si celui-ci ne correspond pas au modèle actuel ; fiabiliser le stockage persistant des uploads et la configuration HTTPS/BDD ; automatiser les tests en CI.
