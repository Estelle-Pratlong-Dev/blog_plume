<?php
/* Métadonnées communes : seules les valeurs dynamiques d’une publication viennent de son contenu.
 * Appelé explicitement par chaque page ; aucune donnée de stockage n’est chargée ici.
 */
function metadonnees_page(string $page, array $site, array $context = []): array
{
    $config = require __DIR__ . '/../config/seo.php';
    $values = array_replace($config['defaults'], $config['pages'][$page] ?? []);
    $tokens = ['{site}' => $site['name'], '{author}' => $site['author']];
    foreach (['title', 'description', 'slug', 'availability'] as $name) {
        $tokens['{' . $name . '}'] = (string) ($context[$name] ?? '');
    }
    foreach (['title', 'description', 'social_title'] as $name) {
        if (isset($values[$name])) {
            $values[$name] = strtr($values[$name], $tokens);
        }
    }
    $private = !empty($context['private']);
    $base = rtrim($site['public_url'], '/');
    $values['url'] = $base !== '' && isset($values['path']) ? $base . '/' . strtr($values['path'], $tokens) : '';
    $values['robots'] = $site['production'] && $values['index'] && !$private ? 'index, follow' : 'noindex, nofollow';
    $values['canonical'] = $values['canonical'] && !$private && $values['url'] !== '';
    $values['share'] = $values['share'] && !$private && $values['url'] !== '';
    return $values;
}

// Une source unique des balises ; toutes les valeurs sont échappées à la sortie.
function afficher_metadonnees(string $page, array $site, array $context = []): void
{
    $meta = metadonnees_page($page, $site, $context);
    echo '    <title>' . e($meta['title']) . "</title>\n";
    if ($meta['description'] !== '') {
        echo '    <meta name="description" content="' . e($meta['description']) . '">' . "\n";
    }
    echo '    <meta name="robots" content="' . e($meta['robots']) . '">' . "\n";
    if ($meta['canonical']) {
        echo '    <link rel="canonical" href="' . e($meta['url']) . '">' . "\n";
    }
    if ($meta['share']) {
        $tags = ['type' => $meta['type'], 'locale' => $meta['locale'], 'title' => $meta['social_title'] ?? $meta['title'], 'description' => $meta['description'], 'url' => $meta['url']];
        foreach ($tags as $property => $value) {
            echo '    <meta property="og:' . e($property) . '" content="' . e($value) . '">' . "\n";
        }
        $socialImageVariant = $meta['image'];
        require __DIR__ . '/partage-social.php';
    }
}
