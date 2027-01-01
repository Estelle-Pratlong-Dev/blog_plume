<?php
// Métadonnées publiques, sans coordonnées privées. Les textes visibles restent dans les pages.
return [
    'defaults' => [
        'title' => '{site}',
        'description' => 'Découvrez les micro-fictions, nouvelles et romans de {author}. Un blog littéraire pour lire à son rythme et partager des histoires au fil des mois.',
        'locale' => 'fr_FR',
        'type' => 'website',
        'index' => true,
        'share' => true,
        'canonical' => true,
        'image' => 'public',
    ],
    'images' => [
        'public' => [
            'path' => 'assets/img/identite/logo-partage-vert.png',
            'description' => 'Logo Plume et Plume et Colegram : une plume et un livre, en vert et jaune doux',
        ],
        'admin' => [
            'path' => 'assets/img/identite/partage-admin-vert.png',
            'description' => 'Plume et Plume et Colegram — Espace privé, avec le logo vert et un cadenas',
        ],
    ],
    'pages' => [
        '404' => [
            'title' => 'Page introuvable — {site}',
            'description' => 'La page demandée n’existe pas. Retrouvez les rubriques du blog de {author}.',
            'path' => null,
            'share' => false,
            'index' => false,
        ],
        'accueil' => [
            'title' => '{site} — Le blog littéraire de {author}',
            'path' => '',
            'share' => true,
        ],
        'contact' => [
            'title' => 'Contact — {site}',
            'description' => 'Retrouvez les informations pour entrer en contact avec L . Yann.',
            'path' => 'pages/contact.php',
            'share' => true,
        ],
        'ephemere' => [
            'title' => 'De moi en mois — {site}',
            'description' => 'Les histoires de l’Avent, les invités du mois et les rendez-vous de passage de {author}.',
            'path' => 'pages/ephemere.php',
            'share' => true,
        ],
        'indisponible' => [
            'title' => '{availability} — {site}',
            'description' => 'La page demandée n’existe pas. Retrouvez les rubriques du blog de {author}.',
            'path' => null,
            'share' => false,
            'index' => false,
        ],
        'lecture' => [
            'title' => '{title} — {site}',
            'description' => '{description}',
            'path' => 'pages/lecture.php?texte={slug}',
            'share' => true,
            'type' => 'article',
        ],
        'lire-ou-relire' => [
            'title' => 'Lire ou relire — {site}',
            'description' => 'Retrouvez les romans terminés et les nouvelles à relire de {author}.',
            'path' => 'pages/lire-ou-relire.php',
            'share' => true,
        ],
        'microfictions' => [
            'title' => 'Micro-fictions — {site}',
            'description' => 'Des histoires brèves, un visuel d’inspiration et quelques contraintes pour une petite faim de lecture.',
            'path' => 'pages/microfictions.php',
            'share' => true,
        ],
        'nouvelles' => [
            'title' => 'Nouvelles — {site}',
            'description' => 'Découvrez les nouvelles de {author} et explorez des imaginaires singuliers.',
            'path' => 'pages/nouvelles.php',
            'share' => true,
        ],
        'romans' => [
            'title' => 'Romans — {site}',
            'description' => 'Explorez les romans et les univers au long cours de {author}.',
            'path' => 'pages/romans.php',
            'share' => true,
        ],
        'confidentialite' => [
            'title' => 'Confidentialité — {site}',
            'description' => 'Fonctionnement et données personnelles sur le blog de {author}.',
            'path' => 'pages/obligatoires/confidentialite.php',
            'share' => false,
        ],
        'mentions-legales' => [
            'title' => 'Mentions légales — {site}',
            'description' => 'Informations relatives à l’édition et à la réalisation du blog de {author}.',
            'path' => 'pages/obligatoires/mentions-legales.php',
            'share' => false,
        ],
        'admin' => [
            'title' => '{title} — Administration',
            'description' => '',
            'path' => null,
            'index' => false,
            'share' => false,
        ],
        'connexion' => [
            'title' => '{title} — Administration',
            'description' => 'Connexion à l’espace de publication de {author}.',
            'path' => 'admin/connexion.php',
            'canonical' => false,
            'index' => false,
            'share' => true,
            'social_title' => 'Espace privé — {site}',
            'image' => 'admin',
        ],
    ],
];
