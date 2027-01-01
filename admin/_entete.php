<?php
/* Variables attendues : $site, $adminTitle et $authenticated de la page appelante.
 * Mise en page réservée à l’espace d’édition.
 */
?>
<!doctype html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <title><?= e($adminTitle) ?> — Administration</title>
    <?php if (!$authenticated && $site['public_url'] !== ''): ?>
        <!-- Aperçu du lien de connexion ; aucun contenu privé n’est exposé. -->
        <meta property="og:type" content="website">
        <meta property="og:locale" content="fr_FR">
        <meta property="og:title" content="Espace privé — <?= e($site['name']) ?>">
        <meta property="og:description" content="Connexion à l’espace de publication de L . Yann.">
        <meta property="og:url" content="<?= e(rtrim($site['public_url'], '/') . '/admin/connexion.php') ?>">
        <?php
        $socialImageVariant = 'admin';
        require __DIR__ . '/../includes/partage-social.php';
        unset($socialImageVariant);
        ?>
    <?php endif; ?>
    <link rel="icon" href="<?= e(url('assets/img/identite/favicon.svg')) ?>" type="image/svg+xml">
    <link rel="apple-touch-icon" sizes="180x180" href="<?= e(url('assets/img/identite/apple-touch-icon.png')) ?>">
    <link rel="stylesheet" href="<?= e(ressource('assets/css/styles.css')) ?>">
    <?php if (!empty($editorScript)): ?>
        <link rel="stylesheet" href="<?= e(ressource('assets/css/lecture.css')) ?>">
    <?php endif; ?>
    <?php if (!empty($useJodit)): ?>
        <link rel="stylesheet" href="<?= e(ressource('assets/vendor/jodit/jodit.css')) ?>">
        <link rel="stylesheet" href="<?= e(ressource('assets/css/admin-jodit.css')) ?>">
    <?php endif; ?>
    <link rel="stylesheet" href="<?= e(ressource('assets/css/admin.css')) ?>">
</head>
<body class="admin-body">
    <!-- ======================== NAVIGATION D’ADMINISTRATION ======================== -->
    <header class="admin-header">
        <div class="container">
            <a href="<?= e(url('admin/index.php')) ?>"><?= e($site['name']) ?> <small>Atelier de L . Yann</small></a>
            <nav aria-label="Administration">
                <a href="<?= e(url('index.php')) ?>">Voir le blog</a>
                <?php if ($authenticated): ?>
                    <a href="<?= e(url('admin/index.php')) ?>">Mes textes</a>
                    <a href="<?= e(url('admin/index.php?rubrique=avent')) ?>">Calendrier de l’Avent</a>
                    <form method="post" action="<?= e(url('admin/deconnexion.php')) ?>">
                        <input type="hidden" name="csrf" value="<?= e($_SESSION['csrf']) ?>">
                        <button type="submit">Se déconnecter</button>
                    </form>
                <?php endif; ?>
            </nav>
        </div>
    </header>
    <main class="container admin-main" id="contenu">
        <h1><?= e($adminTitle) ?></h1>
