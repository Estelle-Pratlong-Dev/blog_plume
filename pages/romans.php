<?php
require __DIR__ . '/../includes/bootstrap.php';
$currentPage = 'romans.php';
$textes = require __DIR__ . '/../data/textes.php';
$category = 'romans';
$textes = classement_lectures($textes, $site['nouvelles_visibles'])['romans'];
$afficherImages = false;
?>
<!doctype html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <?php
    require_once __DIR__ . '/../includes/metadonnees.php';
    afficher_metadonnees('romans', $site, []);
    ?>
    <link rel="icon" href="<?= e(url('assets/img/identite/favicon.svg')) ?>" type="image/svg+xml">
    <link rel="apple-touch-icon" sizes="180x180" href="<?= e(url('assets/img/identite/apple-touch-icon.png')) ?>">
    <link rel="stylesheet" href="<?= e(ressource('assets/css/styles.css')) ?>">
</head>
<body>
    <?php require __DIR__ . '/../includes/header.php'; ?>
    <main id="contenu">
        <!-- ========================= PRÉSENTATION DE LA RUBRIQUE ========================= -->
        <section class="page-intro container">
            <p class="eyebrow">Romans</p>
            <h1>Des mondes à habiter</h1>
            <p class="intro-text">Le plaisir de retrouver des personnages<br>et de poursuivre leur histoire, un chapitre après l’autre.</p>
        </section>

        <!-- ============================== LECTURES ============================== -->
        <section class="container collection-section" aria-label="Textes de la rubrique">
            <?php if ($textes === []): ?>
                <h2>Le premier Roman arrive bientôt</h2>
            <?php else: ?>
                <?php require __DIR__ . '/../includes/catalogue/liste-textes.php'; ?>
            <?php endif; ?>
            <p class="archive-link"><a class="text-link" href="<?= e(url('pages/lire-ou-relire.php')) ?>">Lire ou relire <span aria-hidden="true">→</span></a></p>
        </section>
    </main>
    <?php require __DIR__ . '/../includes/footer.php'; ?>
    <script src="<?= e(ressource('assets/js/script.js')) ?>" defer></script>
</body>
</html>
