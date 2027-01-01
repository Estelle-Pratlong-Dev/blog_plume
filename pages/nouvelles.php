<?php
require __DIR__ . '/../includes/bootstrap.php';
$currentPage = 'nouvelles.php';
$textes = require __DIR__ . '/../data/textes.php';
$category = 'nouvelles';
$cartesGrille = true;
$afficherImages = false;
$textes = classement_lectures($textes, $site['nouvelles_visibles'])['nouvelles'];
?>
<!doctype html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <?php
    require_once __DIR__ . '/../includes/metadonnees.php';
    afficher_metadonnees('nouvelles', $site, []);
    ?>
    <link rel="icon" href="<?= e(url('assets/img/identite/favicon.svg')) ?>" type="image/svg+xml">
    <link rel="apple-touch-icon" sizes="180x180" href="<?= e(url('assets/img/identite/apple-touch-icon.png')) ?>">
    <link rel="stylesheet" href="<?= e(ressource('assets/css/styles.css')) ?>">
    <link rel="stylesheet" href="<?= e(ressource('assets/css/cartes-lectures.css')) ?>">
</head>
<body>
    <?php require __DIR__ . '/../includes/header.php'; ?>
    <main id="contenu">
        <!-- ========================= PRÉSENTATION DE LA RUBRIQUE ========================= -->
        <section class="page-intro container">
            <p class="eyebrow">Nouvelles</p>
            <h1>Le temps d’une échappée</h1>
            <p class="intro-text">Des histoires courtes à lire d’une traite.</p>
        </section>

        <!-- ============================== LECTURES ============================== -->
        <section class="container collection-section" aria-label="Textes de la rubrique">
            <?php require __DIR__ . '/../includes/catalogue/liste-textes.php'; ?>
            <p class="archive-link"><a class="text-link" href="<?= e(url('pages/lire-ou-relire.php')) ?>">Lire ou relire <span aria-hidden="true">→</span></a></p>
        </section>
    </main>
    <?php require __DIR__ . '/../includes/footer.php'; ?>
    <script src="<?= e(ressource('assets/js/script.js')) ?>" defer></script>
</body>
</html>
