# ALB — raccordement progressif du site public PHP à Spring Boot

## Stratégie : aucun remplacement brutal du site public

Les pages PHP actuelles restent les sources de secours. L'API est utilisée uniquement si **les deux variables** suivantes sont configurées sur le serveur PHP :

- `ALB_PUBLIC_API_ENABLED=1`
- `ALB_PUBLIC_API_SECTIONS` contient explicitement les rubriques prêtes, séparées par une virgule. Valeurs : `news,banner,events,partners,team`.

Sans ces variables, **aucune requête API n'est exécutée** et le site PHP historique continue à être affiché. Les ateliers, actions scolaires et aide administrative sont exclus du raccordement.

Chaque rubrique est basculée indépendamment lorsque son contenu est effectivement prêt. Si la réponse API échoue, n'est pas un tableau, dépasse 500 entrées ou ne contient aucun enregistrement utilisable, le contenu PHP reste visible. Pour le bandeau, toutes les images doivent également être téléchargeables avant remplacement. **Ce secours n'empêche pas de masquer des données historiques si la base ne contient qu'un enregistrement utilisable : vérifier l'exhaustivité avant d'activer chaque rubrique.**

Le contenu API est affiché en texte, sans exécuter de HTML fourni par les utilisateurs. Les liens externes n'acceptent que HTTP/HTTPS, et les images proviennent de `/api/public/media/{id}/file`.

## Pages et endpoints raccordés

| Page PHP | Rubrique activable | Endpoint public |
| --- | --- | --- |
| `index.php` | `news` | `GET /api/public/news` |
| `index.php` | `banner` | `GET /api/public/banner-images` + `/api/public/media/{id}/file` |
| `evenements.php` | `events` | `GET /api/public/events` |
| `associatifs.php`, `institutionels.php` | `partners` | `GET /api/public/partners`, filtrés par `type` |
| `lequipe.php` | `team` | `GET /api/public/team-members` |

La catégorie `SCOLAIRE` des partenaires existe dans l'API, mais aucune page PHP correspondante n'est raccordée dans ce lot.

**Limites connues de fidélité éditoriale :** les pages partenaires historiques détaillent des adresses, téléphones et courriels qui ne sont pas encore des champs spécialisés dans le DTO ; la description libre doit donc être alimentée avant bascule. De même, la page équipe distingue les salariés et le conseil d'administration, mais le DTO `TeamMember` ne possède pas encore de groupe : le rendu API montre actuellement une liste unique. **Ne pas activer `partners` ou `team` en production avant revue des données et de la présentation.**

Les anciennes actualités et les événements publiés devront également être repris dans PostgreSQL si l'on souhaite les conserver après activation.

## Prévisualisation locale sur Windows + Docker Desktop

Pré-requis : backend Spring Boot démarré sur le **poste Windows**, port `8080`, avec le profil `postgres` et ses variables `.env` habituelles ; PostgreSQL Docker actif.

Dans **un autre terminal, à la racine du dépôt** (`alb-site`, pas dans `fr.alb.backend`) :

```bash
docker compose -f docker-compose.integration.yml up -d
docker compose -f docker-compose.integration.yml ps
```

Ouvrir ensuite **http://localhost:8081/** pour la page PHP et **http://localhost:8081/backoffice/index.html** pour le back-office. Le conteneur Apache sert le PHP et relaie `/api/**` ainsi que `/backoffice/**` au Spring Boot du poste via `host.docker.internal:8080` : c'est nécessaire pour respecter l'origine unique du navigateur.

Par défaut, seule la rubrique `news` est activée dans cette prévisualisation. Tant qu'aucune actualité publiée n'existe dans la base, les actualités historiques restent affichées. Créer une actualité de test, la publier et recharger l'accueil `:8081` : elle doit remplacer la zone des actualités historiques sur **ce site de prévisualisation uniquement**.

Pour prévisualiser d'autres rubriques, définir explicitement les sections à activer, puis **recréer** le conteneur :

```bash
ALB_PUBLIC_API_SECTIONS=news,banner,events,partners,team docker compose -f docker-compose.integration.yml up -d --force-recreate
```

Si le proxy renvoie `502`, vérifier Spring Boot à l'adresse `http://localhost:8080/api/public/news`. Vérifier ensuite `http://localhost:8081/api/public/news` dans le navigateur. Les deux doivent retourner du JSON. Au besoin, inspecter `docker compose -f docker-compose.integration.yml logs php-preview`.

Pour arrêter uniquement le site de prévisualisation :

```bash
docker compose -f docker-compose.integration.yml down
```

**Ne pas utiliser `docker compose down -v`** sur la base de production ; les données et uploads ne doivent jamais être supprimés pour tester une interface.

## Déploiement futur

Ce fichier Docker Compose et le vhost Apache fourni sont **strictement locaux**. Ils ne constituent pas une configuration de production : ils utilisent le nom `host.docker.internal` et sont prévus pour Docker Desktop.

Avant toute activation sur `amicalebacalan.com` :

1. Identifier précisément l'hébergement PHP (mutualisé, VPS, reverse proxy, etc.) et confirmer que Spring Boot/PostgreSQL peuvent y être accessibles.
2. Préparer HTTPS et le proxy de **même origine** pour `/api/**` et `/backoffice/**`, sans exposer PostgreSQL sur Internet.
3. Sauvegarder le site PHP, la base, et le volume médias ; tester la restauration.
4. Importer **tous** les contenus historiques utiles, puis contrôler la fidélité visuelle, les images et les liens sur une recette.
5. Activer les sections une par une ; pouvoir revenir au contenu historique en retirant une section de `ALB_PUBLIC_API_SECTIONS`.
6. Tester l'absence de régression sur les pages statiques et le bon fonctionnement du formulaire de contact avant livraison.

La fusion du code dans `main` est distincte de l'activation du raccordement. Avec le drapeau désactivé sur le PHP, **la fusion seule ne met pas en ligne les contenus API**.
