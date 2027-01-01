<?php
/* Variable attendue : $site, fourni par bootstrap.php.
 * Option $socialImageVariant : admin pour le visuel de connexion privée.
 * Bloc commun appelé dans le head, après les métadonnées propres à la page.
 * Logo et description viennent de config/seo.php ; dimensions et type sont lus dans le fichier.
 */
$socialConfig = require __DIR__ . '/../config/seo.php';
$socialImage = $socialConfig['images'][$socialImageVariant ?? 'public'] ?? $socialConfig['images']['public'];
$socialImagePath = $socialImage['path'];
$socialImageDescription = $socialImage['description'];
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
