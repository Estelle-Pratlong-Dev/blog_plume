<?php
// Rendu privé des formulaires mensuels, sans écriture de contenu ou de fichier.
require __DIR__ . '/_securite.php';
exiger_admin();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    exit('Cette prévisualisation nécessite le formulaire d’édition.');
}
verifier_csrf();
require_once __DIR__ . '/../includes/images-texte.php';
try {
    $month = champ_post('mois_invite');
    if (!preg_match('/^(20\d{2})-(0[1-9]|1[0-2])$/D', $month)) {
        throw new InvalidArgumentException('Choisissez le mois de publication avant de prévisualiser.');
    }
    $content = champ_post('contenu');
    $home = champ_post('accueil_texte');
    if (strlen($content) > 1000000 || mb_strlen($home) > 20000) {
        throw new InvalidArgumentException('Le contenu est trop long pour la prévisualisation.');
    }
    $monthlyPreview = [
        'id' => 'apercu-mensuel', 'categorie' => 'ephemere', 'titre' => mb_substr(champ_post('titre'), 0, 180),
        'contenu' => nettoyer_contenu($content), 'accueil_texte' => html_editorial($home),
        'accueil_titre' => mb_substr(champ_post('accueil_titre'), 0, 180),
        'accueil_lien' => mb_substr(champ_post('accueil_lien'), 0, 80),
        'mois_invite' => $month, 'date_publication' => $month . '-01', 'statut' => 'publie',
        'introduction' => '', 'police' => array_key_exists(champ_post('police'), polices_lecture()) ? champ_post('police') : 'defaut',
        'version' => 0, 'images_integrees' => [], 'image' => null, 'image_accueil' => null,
    ];
    $images = $_POST['images'] ?? [];
    if (!is_array($images) || count($images) > 20) {
        throw new InvalidArgumentException('20 images intégrées maximum.');
    }
    $replacements = [];
    foreach ($images as $key => $image) {
        if (!is_string($key) || !preg_match('/^[a-f0-9]{24}$/D', $key) || !is_array($image)) {
            throw new InvalidArgumentException('Image de prévisualisation invalide.');
        }
        $src = $image['url'] ?? '';
        $description = $image['description'] ?? '';
        if (!is_string($src) || !is_string($description) || mb_strlen($description) > 250) {
            throw new InvalidArgumentException('Titre de l’image invalide.');
        }
        $size = false;
        // Accepter uniquement un aperçu local contrôlé ou le point d’accès privé du blog.
        if (str_starts_with($src, 'data:')) {
            if (!preg_match('#^data:image/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$#D', $src, $match)) {
                throw new InvalidArgumentException('Format d’image non pris en charge.');
            }
            $bytes = base64_decode($match[2], true);
            $size = $bytes !== false ? @getimagesizefromstring($bytes) : false;
            if ($bytes === false || strlen($bytes) > 15 * 1024 * 1024 || !$size || $size[0] * $size[1] > 20000000) {
                throw new InvalidArgumentException('Image trop volumineuse ou invalide.');
            }
        } elseif (!str_starts_with($src, url('admin/image.php?texte=')) || preg_match('/[<>"\s]/', $src)) {
            throw new InvalidArgumentException('Adresse d’image invalide.');
        }
        if (!$size) {
            parse_str(parse_url($src, PHP_URL_QUERY) ?? '', $query);
            $saved = tous_textes()[$query['texte'] ?? ''] ?? null;
            if ($saved !== null) {
                $saved = normaliser_images_mensuelles($saved);
                $registered = $saved['images_integrees'][$key] ?? null;
                if ($registered !== null) {
                    $size = [(int) $registered['largeur'], (int) $registered['hauteur']];
                }
            }
            if (!$size) {
                throw new InvalidArgumentException('Image enregistrée introuvable. Rechargez le formulaire.');
            }
        }
        $monthlyPreview['images_integrees'][$key] = ['fichier' => 'apercu.png', 'description' => $description, 'largeur' => $size[0], 'hauteur' => $size[1]];
        $replacements[e(url('pages/image-texte.php?texte=apercu-mensuel&element=' . $key . '&v=0'))] = e($src);
        $replacements[e(url('admin/image.php?texte=apercu-mensuel&element=' . $key . '&v=0'))] = e($src);
    }
    $isAdminPreview = true;
    $_GET['texte'] = $monthlyPreview['id'];
    ob_start();
    if (champ_post('vue') === 'accueil') {
        require __DIR__ . '/../pages/accueil.php';
    } else {
        require __DIR__ . '/../pages/lecture.php';
    }
    $html = ob_get_clean();
    $html = strtr($html, $replacements);
    // Les ressources gardent leur origine lorsque le résultat est ouvert dans un onglet temporaire.
    $html = str_replace('<head>', '<head><base href="' . e(url('/')) . '"><meta name="robots" content="noindex, nofollow">', $html);
    header('Content-Type: text/html; charset=utf-8');
    echo $html;
} catch (InvalidArgumentException $exception) {
    http_response_code(422);
    header('Content-Type: text/plain; charset=utf-8');
    echo $exception->getMessage();
}
