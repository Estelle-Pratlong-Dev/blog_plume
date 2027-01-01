<?php
// Outils exclusivement CLI : copies temporaires, sans configuration ni contenu réel.
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit;
}

function copier_sources_test(string $source, string $destination): void
{
    if (!is_dir($destination)) {
        mkdir($destination, 0700, true);
    }
    foreach (new DirectoryIterator($source) as $entry) {
        if ($entry->isDot() || $entry->isLink()) {
            continue;
        }
        $target = $destination . '/' . $entry->getFilename();
        if ($entry->isDir()) {
            copier_sources_test($entry->getPathname(), $target);
        } else {
            copy($entry->getPathname(), $target);
        }
    }
}

// Document artificiel minimal ; aucune dépendance ZIP ou document de l’autrice.
function document_word_test(bool $withImage = true): string
{
    $xml = '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><w:body>'
        . '<w:p><w:pPr><w:pStyle w:val="Title"/></w:pPr><w:r><w:t>Titre de vérification</w:t></w:r></w:p>'
        . '<w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Corps importé</w:t></w:r></w:p>'
        . ($withImage ? '<w:p><w:r><w:drawing><a:blip r:embed="rIdImage"/></w:drawing></w:r></w:p>' : '')
        . '</w:body></w:document>';
    $entries = ['word/document.xml' => $xml];
    if ($withImage) {
        $entries['word/_rels/document.xml.rels'] = '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdImage" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/test.png"/></Relationships>';
        $entries['word/media/test.png'] = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=');
    }
    $body = '';
    $central = '';
    foreach ($entries as $name => $bytes) {
        $length = strlen($bytes);
        $crc = crc32($bytes);
        $offset = strlen($body);
        $body .= pack('VvvvvvVVVvv', 0x04034b50, 20, 0, 0, 0, 0, $crc, $length, $length, strlen($name), 0) . $name . $bytes;
        $central .= pack('VvvvvvvVVVvvvvvVV', 0x02014b50, 20, 20, 0, 0, 0, 0, $crc, $length, $length, strlen($name), 0, 0, 0, 0, 0, $offset) . $name;
    }
    return $body . $central . pack('VvvvvVVv', 0x06054b50, 0, 0, count($entries), count($entries), strlen($central), strlen($body), 0);
}

function creer_environnement_test(bool $browser = false): string
{
    $root = dirname(__DIR__);
    $temporary = sys_get_temp_dir() . '/plume-tests-' . bin2hex(random_bytes(8));
    mkdir($temporary, 0700, true);
    foreach (['includes', 'pages', 'admin', 'data'] as $directory) {
        copier_sources_test($root . '/' . $directory, $temporary . '/' . $directory);
    }
    if ($browser) {
        copier_sources_test($root . '/assets', $temporary . '/assets');
        copy($root . '/index.php', $temporary . '/index.php');
    }
    mkdir($temporary . '/config', 0700);
    copy($root . '/config/site.example.php', $temporary . '/config/site.example.php');
    copy($root . '/config/seo.php', $temporary . '/config/seo.php');
    mkdir($temporary . '/storage/images', 0700, true);
    mkdir($temporary . '/sessions', 0700);
    // Compte de test fictif, jamais recopié depuis storage réel.
    $state = ['textes' => [], 'comptes' => ['admin' => ['identifiant' => 'admin', 'mot_de_passe' => password_hash('mot-de-passe-de-test-uniquement', PASSWORD_DEFAULT)]], 'tentatives' => []];
    file_put_contents($temporary . '/storage/contenus.json', json_encode($state, JSON_THROW_ON_ERROR));
    file_put_contents($temporary . '/fixture.docx', document_word_test());
    file_put_contents($temporary . '/router.php', '<?php session_save_path(__DIR__ . "/sessions"); return false;');
    return $temporary;
}

function supprimer_environnement_test(string $directory): void
{
    $resolved = realpath($directory);
    $temp = realpath(sys_get_temp_dir());
    if ($resolved === false || $temp === false || dirname($resolved) !== $temp || !str_starts_with(basename($resolved), 'plume-tests-')) {
        throw new RuntimeException('Nettoyage refusé hors du dossier temporaire de test.');
    }
    $iterator = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($resolved, FilesystemIterator::SKIP_DOTS), RecursiveIteratorIterator::CHILD_FIRST);
    foreach ($iterator as $entry) {
        if ($entry->isDir() && !$entry->isLink()) {
            rmdir($entry->getPathname());
        } else {
            unlink($entry->getPathname());
        }
    }
    rmdir($resolved);
}
