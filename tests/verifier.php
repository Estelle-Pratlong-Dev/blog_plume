<?php
// Lancer : php tests/verifier.php. Tout test d’écriture reste dans un dossier temporaire.
require __DIR__ . '/environnement.php';
if (in_array('--preparer-navigateur', $argv, true)) {
    echo creer_environnement_test(true);
    exit;
}
if (in_array('--nettoyer', $argv, true)) {
    supprimer_environnement_test($argv[2] ?? '');
    exit;
}
$directory = creer_environnement_test();
$_SERVER['SCRIPT_NAME'] = '/index.php';
$_SERVER['HTTPS'] = 'on';
require $directory . '/includes/bootstrap.php';
require $directory . '/includes/contenus.php';
require $directory . '/includes/images-texte.php';
require $directory . '/includes/admin/docx.php';
require $directory . '/includes/metadonnees.php';
$results = [];
function verifier(bool $condition, string $message = 'Condition non satisfaite'): void
{
    if (!$condition) {
        throw new RuntimeException($message);
    }
}
function refus(callable $operation): void
{
    try {
        $operation();
    } catch (InvalidArgumentException | RuntimeException | JsonException $exception) {
        return;
    }
    throw new Exception('Entrée invalide acceptée.');
}
function scenario(string $name, callable $operation): void
{
    global $results;
    try {
        $operation();
        $results[] = ['test' => $name, 'ok' => true];
    } catch (Throwable $exception) {
        $results[] = ['test' => $name, 'ok' => false, 'erreur' => $exception->getMessage()];
    }
}
function saisie(string $category = 'nouvelles'): array
{
    return ['titre' => 'Essai isolé', 'categorie' => $category, 'statut' => 'publie', 'contenu' => '<p>Corps du texte</p>', 'date_publication' => '2027-01-01', 'mois_invite' => '2027-01', 'consigne' => '<p>Une contrainte</p>', 'jour' => '10', 'annee_avent' => '2027'];
}
function instant(string $date): DateTimeImmutable
{
    return new DateTimeImmutable($date, new DateTimeZone('Europe/Paris'));
}
try {
    scenario('Brouillon et publication à minuit', function () use ($site): void {
        $text = ['categorie' => 'nouvelles', 'statut' => 'publie', 'publie_le' => '2027-01-01T00:00:00+01:00'];
        verifier(!texte_visible($text, $site, instant('2026-12-31 23:59:59')));
        verifier(texte_visible($text, $site, instant('2027-01-01')));
        $text['statut'] = 'brouillon';
        verifier(!texte_visible($text, $site, instant('2027-01-02')));
    });
    scenario('Avent : ouverture et fin du mois', function () use ($site): void {
        $text = ['categorie' => 'avent', 'statut' => 'publie', 'annee_avent' => 2027, 'jour' => 10];
        verifier(!texte_visible($text, $site, instant('2027-12-09 23:59:59')));
        verifier(texte_visible($text, $site, instant('2027-12-10')));
        verifier(texte_visible($text, $site, instant('2027-12-31 23:59:59')));
        verifier(!texte_visible($text, $site, instant('2028-01-01')));
    });
    scenario('Remplacement mensuel', function () use ($site): void {
        $text = ['categorie' => 'ephemere', 'statut' => 'publie', 'mois_invite' => '2027-01'];
        verifier(!texte_visible($text, $site, instant('2026-12-31 23:59:59')));
        verifier(texte_visible($text, $site, instant('2027-01-01')));
        verifier(!texte_visible($text, $site, instant('2027-02-01')));
    });
    scenario('HTML autorisé seulement', function (): void {
        $html = nettoyer_contenu('<p onclick="x()" style="background:url(x);text-indent:2em"><strong>Texte</strong><script>x()</script><img src=x></p>');
        foreach (['script', 'onclick', '<img', 'background'] as $blocked) {
            verifier(!str_contains($html, $blocked));
        }
        verifier(str_contains($html, '<strong>') && str_contains($html, 'text-indent: 2em'));
    });
    scenario('Création et modification des cinq rubriques', function (): void {
        foreach (['microfictions', 'nouvelles', 'romans', 'avent', 'ephemere'] as $category) {
            $input = saisie($category);
            $id = enregistrer_texte($input);
            $input['version'] = 1;
            $input['titre'] = 'Modifié';
            enregistrer_texte($input, $id);
            verifier(tous_textes()[$id]['version'] === 2);
        }
    });
    scenario('Version périmée sans écrasement', function () use ($directory): void {
        $input = saisie();
        $id = enregistrer_texte($input);
        $before = file_get_contents($directory . '/storage/contenus.json');
        $input['version'] = 0;
        refus(fn() => enregistrer_texte($input, $id));
        verifier(file_get_contents($directory . '/storage/contenus.json') === $before);
    });
    scenario('Jour et mois déjà occupés', function (): void {
        refus(fn() => enregistrer_texte(saisie('avent')));
        refus(fn() => enregistrer_texte(saisie('ephemere')));
    });
    scenario('Champs et date invalides', function (): void {
        refus(fn() => enregistrer_texte(array_replace(saisie(), ['titre' => []])));
        refus(fn() => enregistrer_texte(array_replace(saisie(), ['date_publication' => '2027-02-30'])));
    });
    scenario('Tri et archives des lectures', function (): void {
        $items = [];
        foreach (range(1, 5) as $number) {
            $items['n' . $number] = ['id' => 'n' . $number, 'categorie' => 'nouvelles', 'publie_le' => '2027-01-0' . $number];
        }
        $items['r1'] = ['id' => 'r1', 'categorie' => 'romans', 'publie_le' => '2027-01-01'];
        $items['r2'] = ['id' => 'r2', 'categorie' => 'romans', 'publie_le' => '2027-01-02'];
        $selection = classement_lectures($items, 3);
        verifier(array_keys($selection['nouvelles']) === ['n5', 'n4', 'n3']);
        verifier(array_keys($selection['romans']) === ['r2']);
        verifier(count($selection['archives']) === 3);
    });
    scenario('Suppression avec contrôle de version', function (): void {
        $id = enregistrer_texte(saisie());
        refus(fn() => supprimer_texte($id, 0));
        supprimer_texte($id, 1);
        verifier(!isset(tous_textes()[$id]));
    });
    scenario('Image partagée puis orpheline', function (): void {
        $name = str_repeat('a', 32) . '.png';
        file_put_contents(chemin_image_texte($name), 'image de test');
        $id = enregistrer_texte(saisie(), null, null, ['fichier' => $name, 'description' => 'Image', 'largeur' => 1, 'hauteur' => 1], true);
        supprimer_image_texte(['fichier' => $name]);
        verifier(is_file(chemin_image_texte($name)));
        supprimer_texte($id, 1);
        supprimer_image_texte(['fichier' => $name]);
        verifier(!is_file(chemin_image_texte($name)));
    });
    scenario('Chemin extérieur au stockage refusé', function (): void {
        refus(fn() => chemin_image_texte('../config/site.php'));
    });
    scenario('DOCX valide avec titre, gras et image', function (): void {
        $result = importer_docx(document_word_test(), true, true);
        verifier($result['titre'] === 'Titre de vérification');
        verifier(str_contains($result['html'], '<strong>Corps importé</strong>'));
        verifier(str_contains($result['html'], '[[illustration]]'));
        verifier($result['image']['mime'] === 'image/png');
    });
    scenario('Faux DOCX et entités XML refusés', function (): void {
        refus(fn() => importer_docx('Faux document', true, true));
        refus(fn() => xml_docx('<!DOCTYPE x [<!ENTITY x SYSTEM "file:///x">]><x/>'));
    });
    scenario('JSON illisible ou mal structuré préservé', function () use ($directory): void {
        $path = $directory . '/storage/contenus.json';
        $saved = file_get_contents($path);
        try {
            foreach (['{JSON invalide', '{"textes":"invalide","comptes":[],"tentatives":[]}', '{"textes":{"x":{}},"comptes":[],"tentatives":[]}', '{"textes":[],"comptes":["invalide"],"tentatives":[]}', '{"textes":[],"comptes":[],"tentatives":[{}]}'] as $bad) {
                file_put_contents($path, $bad);
                refus(fn() => depot_operation(static function (&$state): void { $state['test'] = true; }, true));
                verifier(file_get_contents($path) === $bad);
            }
        } finally {
            file_put_contents($path, $saved);
        }
    });
    scenario('Écriture produisant un état invalide refusée', function () use ($directory): void {
        $path = $directory . '/storage/contenus.json';
        $saved = file_get_contents($path);
        refus(fn() => depot_operation(static function (&$state): void { $state['textes'] = 'invalide'; }, true));
        verifier(file_get_contents($path) === $saved);
    });
    scenario('Métadonnées publiques, dynamiques et privées', function () use ($site): void {
        $public = array_replace($site, ['production' => true, 'public_url' => 'https://exemple.invalid']);
        $home = metadonnees_page('accueil', $public);
        verifier($home['robots'] === 'index, follow' && $home['url'] === 'https://exemple.invalid/');
        $reading = metadonnees_page('lecture', $public, ['title' => 'Titre personnel', 'description' => 'Présentation', 'slug' => 'un-texte']);
        verifier(str_starts_with($reading['title'], 'Titre personnel') && $reading['type'] === 'article');
        $private = metadonnees_page('lecture', $public, ['private' => true]);
        verifier($private['robots'] === 'noindex, nofollow' && !$private['canonical'] && !$private['share']);
        verifier(metadonnees_page('404', $public)['robots'] === 'noindex, nofollow');
        ob_start();
        afficher_metadonnees('lecture', $public, ['title' => '<script>x()</script>', 'description' => '"Texte"', 'slug' => 'test']);
        $html = ob_get_clean();
        verifier(!str_contains($html, '<script>') && str_contains($html, '&lt;script&gt;'));
    });
} finally {
    supprimer_environnement_test($directory);
}
$failed = array_filter($results, static fn(array $result): bool => !$result['ok']);
echo json_encode(['scenarios' => count($results), 'reussis' => count($results) - count($failed), 'echecs' => array_values($failed)], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT) . PHP_EOL;
exit($failed === [] ? 0 : 1);
