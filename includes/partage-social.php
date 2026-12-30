<?php
/* Variable attendue : $site, fourni par bootstrap.php.
 * Option $socialImageVariant : admin pour le visuel de connexion privée.
 * Bloc commun appelé dans le head, après les métadonnées propres à la page.
 * Changer le logo et sa description ici ; dimensions et type sont lus dans le fichier.
 */
$isAdminSocialImage = ($socialImageVariant ?? '') === 'admin';
$socialImagePath = $isAdminSocialImage ? 'assets/img/identite/partage-admin-vert.png' : 'assets/img/identite/logo-partage-vert.png';
$socialImageDescription = $isAdminSocialImage
    ? 'Plume et Plume et Colegram — Espace privé, avec le logo vert et un cadenas'
    : 'Logo Plume et Plume et Colegram : une plume et un livre, en vert et jaune doux';
$socialImageFile = __DIR__ . '/../' . $socialImagePath;
$socialImageSize = is_file($socialImageFile) ? getimagesize($socialImageFile) : false;
?>
<?php if ($socialImageSize !== false && $site['public_url'] !== ''): ?>
        <meta property="og:image" content="<?= e(rtrim($site['public_url'], '/') . '/' . $socialImagePath) ?>">
        <meta property="og:image:alt" content="<?= e($socialImageDescription) ?>">
        <meta property="og:image:type" content="<?= e($socialImageSize['mime']) ?>">
        <meta property="og:image:width" content="<?= (int) $socialImageSize[0] ?>">
        <meta property="og:image:height" content="<?= (int) $socialImageSize[1] ?>">
        <meta name="twitter:card" content="summary_large_image">
<?php endif; ?>
