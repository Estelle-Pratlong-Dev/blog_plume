<div class="reading-constraints">
    <?php if (!empty($text['consigne'])): ?>
        <p><i>Contrainte :</i></p>
        <div class="editorial-constraint"><?= afficher_images_contenu(html_editorial($text['consigne']), $text, $isAdminPreview ?? false) ?></div>
    <?php endif; ?>
    <?php if (count($text['elements'] ?? []) === 3): ?>
        <p>Les mots imposés : <?= e(implode(', ', $text['elements'])) ?></p>
    <?php endif; ?>
</div>
