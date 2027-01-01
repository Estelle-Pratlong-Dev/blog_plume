<?php
// Images éditoriales privées : format vérifié, nom aléatoire, jamais servies directement.
function chemin_image_texte(string $filename): string
{
    if (!preg_match('/^[a-f0-9]{32}\.(jpg|png|webp)$/', $filename)) {
        throw new InvalidArgumentException('Référence d’image invalide.');
    }
    return __DIR__ . '/../storage/images/' . $filename;
}

const IMAGE_TEXTE_MAX_BYTES = 15 * 1024 * 1024;

function recevoir_image_texte(array $file, string $description): array
{
    $description = trim($description);
    if ($description === '' || mb_strlen($description) > 250) {
        throw new InvalidArgumentException('Décrivez l’image en 250 caractères maximum. Cette description est obligatoire pour son texte alternatif.');
    }
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK || !is_string($file['tmp_name'] ?? null) || !is_uploaded_file($file['tmp_name'])) {
        throw new InvalidArgumentException('L’image n’a pas pu être reçue. Choisissez un JPEG, PNG ou WebP de 15 Mo maximum.');
    }
    if (!is_int($file['size'] ?? null) || $file['size'] > IMAGE_TEXTE_MAX_BYTES) {
        throw new InvalidArgumentException('L’image doit faire au maximum 15 Mo.');
    }
    $info = @getimagesize($file['tmp_name']);
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    $extensions = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    if ($info === false || !isset($extensions[$mime]) || ($info['mime'] ?? '') !== $mime || $info[0] < 1 || $info[1] < 1 || $info[0] * $info[1] > 20000000) {
        throw new InvalidArgumentException('Choisissez une image JPEG, PNG ou WebP valide, de 20 millions de pixels maximum.');
    }
    $directory = __DIR__ . '/../storage/images';
    if (!is_dir($directory) && !mkdir($directory, 0700, true) && !is_dir($directory)) {
        throw new RuntimeException('Le stockage des images est indisponible.');
    }
    // Réutiliser une image identique déjà référencée, avec une description propre à chaque texte.
    $fingerprint = hash_file('sha256', $file['tmp_name']);
    $filename = depot_operation(static function (array &$state) use ($fingerprint): ?string {
        $checked = [];
        foreach ($state['textes'] as $text) {
            $images = [$text['image'] ?? null, $text['image_accueil'] ?? null, ...array_values($text['images_integrees'] ?? [])];
            foreach ($images as $image) {
                $name = $image['fichier'] ?? '';
                if (!is_string($name) || !preg_match('/^[a-f0-9]{32}\.(jpg|png|webp)$/D', $name) || isset($checked[$name])) {
                    continue;
                }
                $checked[$name] = true;
                $path = chemin_image_texte($name);
                if (is_file($path) && hash_file('sha256', $path) === $fingerprint) {
                    return $name;
                }
            }
        }
        return null;
    });
    if ($filename === null) {
        $filename = bin2hex(random_bytes(16)) . '.' . $extensions[$mime];
        if (!move_uploaded_file($file['tmp_name'], chemin_image_texte($filename))) {
            throw new RuntimeException('L’image n’a pas pu être enregistrée.');
        }
        chmod(chemin_image_texte($filename), 0600);
    }
    return ['fichier' => $filename, 'type' => $mime, 'largeur' => $info[0], 'hauteur' => $info[1], 'description' => $description];
}

function supprimer_image_texte(?array $image): void
{
    if ($image === null || !is_string($image['fichier'] ?? null)) {
        return;
    }
    // Une illustration peut être partagée par plusieurs jours ou textes.
    depot_operation(static function (array &$state) use ($image): void {
        foreach ($state['textes'] as $text) {
            foreach ($text['images_integrees'] ?? [] as $inline) {
                if (($inline['fichier'] ?? null) === $image['fichier']) {
                    return;
                }
            }
            if (($text['image']['fichier'] ?? null) === $image['fichier'] || ($text['image_accueil']['fichier'] ?? null) === $image['fichier']) {
                return;
            }
        }
        $filename = chemin_image_texte($image['fichier']);
        if (is_file($filename)) {
            unlink($filename);
        }
    });
}

// Remplace uniquement les repères enregistrés, jamais des URL ou du HTML reçus du navigateur.
function afficher_images_contenu(string $html, array $text, bool $admin = false): string
{
    return preg_replace_callback('/\[\[image:([a-f0-9]{24})(?::(left|center|right):(original|small|medium|large|w(?:[1-9][0-9]?|100)))?\]\]/', static function (array $match) use ($text, $admin): string {
        $image = $text['images_integrees'][$match[1]] ?? null;
        if (!is_array($image)) {
            return '';
        }
        $src = url(($admin ? 'admin/image.php' : 'pages/image-texte.php') . '?texte=' . rawurlencode($text['id']) . '&element=' . $match[1] . '&v=' . (int) $text['version']);
        $position = $match[2] ?? 'center';
        $size = $match[3] ?? 'original';
        $classes = 'content-image content-image--' . $position;
        $widthStyle = '';
        if (preg_match('/^w([1-9][0-9]?|100)$/D', $size, $widthMatch)) {
            $widthStyle = ' style="width: ' . (int) $widthMatch[1] . '%"';
        } else {
            $classes .= ' content-image--' . $size;
        }
        return '<img class="' . e($classes) . '"' . $widthStyle . ' src="' . e($src) . '" alt="' . e($image['description']) . '" width="' . (int) $image['largeur'] . '" height="' . (int) $image['hauteur'] . '" loading="lazy">';
    }, $html);
}

// Compatibilité des pages mensuelles importées avant l’éditeur d’images intégrées.
function normaliser_images_mensuelles(array $text): array
{
    if (($text['categorie'] ?? '') === 'ephemere' && !empty($text['image']['fichier']) && str_contains($text['contenu'] ?? '', '[[illustration]]')) {
        $key = substr(hash('sha256', $text['image']['fichier']), 0, 24);
        $text['images_integrees'][$key] = $text['image'];
        $text['contenu'] = str_replace('[[illustration]]', '[[image:' . $key . ']]', $text['contenu']);
    }
    return $text;
}
