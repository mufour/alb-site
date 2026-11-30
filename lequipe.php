<!doctype html>
<html lang="fr">

<head>
    <meta charset="utf-8">
    <title>L'équipe | Amicale Laïque de Bacalan</title>
    <meta name="keywords" content="association,bacalan,ateliers,amicale">
    <meta name="author" content="Raoul de Colombel">
    <meta name="description" content="Notre mission : Soutenir l'école publique et animer la vie locale.">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link href="public/styles.css" rel="stylesheet" type="text/css">
    <link rel="icon" type="image/png" href="images/logo-bacalan@0.5x.png">
    <script src="public/js/scripts.js" defer></script>
</head>

<body id="amicale">

    <?php require_once 'components/header.php'; ?>
    <?php require_once 'components/submenu-amicale.php'; ?>

    <main id="main">
        <div class="title">
            <h1>Amicale Laïque de Bacalan</h1>
            <h2>Soutenir l'école publique et animer la vie locale<br>Expression de chacun et chacune, épanouissement
                pour tous</h2>
        </div>
        <div>
            <h3>L'équipe</h3>
            <hr>
        </div>
        <section id="alb-cms-team" aria-label="Membres de l’équipe" hidden></section>
        <div id="alb-legacy-team">
        <div class="row2">
            <div class="w-6-team" id="salaries">
                <h4>Les salariés</h4>
                <p><span style="color: #781e1e">Accueil, administratif et lieu de vie :</span> Angèle Ndjalkonog</p>
                <p><span style="color: #781e1e">Conseillère en économie sociale familiale :</span> Ophélia Prud'homme
                </p>
                <p><span style="color: #781e1e">Infographie, informatique et administratif :</span> Thomas Briolais</p>
                <br>
                <p><span style="color: #674006">Professeur de danse :</span> Nathalie Provot</p>
                <p><span style="color: #674006">Professeur de guitare :</span> Aleander Wilst </p>
                <p><span style="color: #674006">Professeur de piano :</span> Lucas Bernard </p>
                <p><span style="color: #674006">Professeur de gymnastique :</span> Josiane Pedros</p>
                <p><span style="color: #674006">Professeur d'informatique :</span> Thomas Briolais</p>
                <p><span style="color: #674006">Professeur de sculpture :</span> Régis Pedros</p>
                <p><span style="color: #674006">Professeur de théâtre :</span> Lucie Serrano</p>
                <p><span style="color: #674006">Professeur de danse Hip-Hop :</span> Simo</p>
                <br>
                <p><strong><span style="color: #055605">Anne Sylvestre :</span></strong></p>
                <p>Ayhan El Farouk</p>
                <p>Quentin Villette</p>
                <p>William Duprat</p>
                <br>
                <p><strong><span style="color: #055605">Achard :</span></strong></p>
                <p>Zahara Saïd Hachiraffi</p>
                <p>Yasmina Yassine</p>
                <br>
                <p><strong><span style="color: #055605">Charles Martin :</span></strong></p>
                <p>Florence Martin</p>
                <br>
                <p><strong><span style="color: #055605">Modeste Testas :</span></strong></p>
                <br>
                <p><strong><span style="color: #781e1e">Directeur :</span></strong> Fabien Hude</p>
            </div>

            <div class="w-6-team" id="conseiladmin">
                <h4>Le conseil d'administration</h4>
                <p><span style="color: #5d056e">Coprésidence :</span> Inès Marquès | François Louboutin | Daniel
                    Castañon
                </p>
                <p><span style="color: #5d056e">Trésorière :</span> Sylvia Diaz | <span
                        style="color: #5d056e">Trésorière adjointe :</span> Muriele Goury</p>
                <p><span style="color: #5d056e">Secrétaire :</span> Xavier Boivent | <span
                        style="color: #5d056e">Sécrétaire adjoint :</span> Christian Galatrie</p>
                <br>
                <p>Marie-Claire Castañon</p>
                <p>Annie Amiell</p>
                <p>Victorien Sery Dougoune</p>
                <p>Faïçal Boudaa</p>
                <p>Thierry Trescos</p>
                <p>Bénédicte Deplus</p>
                <p>Hervé Dicharry</p>
                <p>Luis Diez</p>
                <p>Reynalda Dubrulle</p>
                <p>Dominique Espiasse</p>
                <p>Fadila Ghaoui</p>
                <p>Marie-Pierre Jouglens</p>
                <p>Jean-Pierre Kner</p>
                <p>Joaquin Mejias</p>
                <p>Elise Paul</p>
                <p>Emilie Reynier</p>
                <p>Jean-Pierre Rolland</p>
                <p>Nicolas Trezeguet</p>
                <p>Achouak Zoghbi</p>
            </div>
        </div>
        </div><!-- /alb-legacy-team -->
        <div class="cards">
            <div class="card">
                <br><img src="images/picto_atelier.png" width="100" height="100" alt="picto_atelier">
                <p><a class="bouton-picto" href="/ateliers">ATELIERS</a>
                </p>
                <p>Culturels<br>Sportifs<br>Musicaux</p>
            </div>
            <div class="card">
                <br><img src="images/chaise-et-table.png" width="100" height="100"
                    alt="picto_atelier_scolaire">
                <p><a class="bouton-picto"
                        href="/etablissements">ACTIONS
                        SCOLAIRES
                    </a></p>
                <p>Collège Blanqui<br>Ecoles</p>
            </div>
            <div class="card">
                <br><img src="images/fichier-et-dossier.png" width="100" height="100" alt="pico_aide_admin">
                <p><a class="bouton-picto" href="/aide_administrative">AIDE
                        ADMINISTRATIVE</a></p>
                <p>Sur rendez-vous<br>Sans rendez-vous</p>
            </div>
        </div>
    </main>

    <?php require_once 'components/footer.php'; ?>

    <?php if (getenv('ALB_PUBLIC_API_ENABLED') === '1'): ?>
    <script src="/public/js/alb-public-api.js" data-alb-sections="<?php echo htmlspecialchars(getenv('ALB_PUBLIC_API_SECTIONS') ?: '', ENT_QUOTES, 'UTF-8'); ?>" defer></script>
    <?php endif; ?>

</body>

</html>