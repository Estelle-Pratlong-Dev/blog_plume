<?php
// Une image suit exactement la visibilité du récit : aucun accès aux brouillons ou jours futurs.
require __DIR__ . '/../includes/bootstrap.php';
require_once __DIR__ . '/../includes/contenus.php';
require __DIR__ . '/../includes/images-texte.php';
$id = is_string($_GET['texte'] ?? null) ? $_GET['texte'] : '';
$text = tous_textes()[$id] ?? null;
if ($text !== null) {
    $text = normaliser_images_mensuelles($text);
}
$imageField = ($_GET['usage'] ?? '') === 'accueil' ? 'image_accueil' : 'image';
$element = is_string($_GET['element'] ?? null) ? $_GET['element'] : '';
$image = $element !== '' ? ($text['images_integrees'][$element] ?? null) : ($text[$imageField] ?? null);
if ($text === null || !texte_visible($text, $site) || empty($image['fichier'])) {
    http_response_code(404);
    exit;
}
try {
    $filename = chemin_image_texte($image['fichier']);
} catch (InvalidArgumentException $exception) {
    http_response_code(404);
    exit;
}
if (!is_file($filename)) {
    http_response_code(404);
    exit;
}
$types = ['jpg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp'];
header('Content-Type: ' . $types[pathinfo($filename, PATHINFO_EXTENSION)]);
header('Content-Length: ' . filesize($filename));
header('Content-Disposition: inline');
readfile($filename);
