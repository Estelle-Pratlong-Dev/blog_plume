<?php
require __DIR__ . '/_securite.php';
exiger_admin();
require __DIR__ . '/../includes/images-texte.php';
$id = is_string($_GET['texte'] ?? null) ? $_GET['texte'] : '';
$imageField = ($_GET['usage'] ?? '') === 'accueil' ? 'image_accueil' : 'image';
$text = tous_textes()[$id] ?? null;
if ($text !== null) {
    $text = normaliser_images_mensuelles($text);
}
$element = is_string($_GET['element'] ?? null) ? $_GET['element'] : '';
$image = $element !== '' ? ($text['images_integrees'][$element] ?? null) : ($text[$imageField] ?? null);
if (!is_array($image) || !is_string($image['fichier'] ?? null)) {
    http_response_code(404);
    exit;
}
try {
    $filename = chemin_image_texte($image['fichier']);
} catch (InvalidArgumentException $exception) {
    http_response_code(404);
    exit;
}
$types = ['jpg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp'];
if (!is_file($filename)) {
    http_response_code(404);
    exit;
}
header('Content-Type: ' . $types[pathinfo($filename, PATHINFO_EXTENSION)]);
header('Content-Length: ' . filesize($filename));
header('Content-Disposition: inline');
readfile($filename);
