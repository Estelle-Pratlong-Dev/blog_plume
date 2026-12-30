<?php
/* Variable attendue : $imageEditorId, identifiant de l’éditeur fourni par admin/editer.php.
 * Les choix sont enregistrés pour chaque occurrence d’image dans son repère, pas dans le fichier partagé.
 */
?>
<div class="editor-image-controls" data-image-tools="<?= e($imageEditorId) ?>" role="group" aria-label="Mise en page de l’image">
    <p class="muted">Cliquez sur une image pour choisir sa position et sa taille.</p>
    <label for="image-position-<?= e($imageEditorId) ?>">Position
        <select id="image-position-<?= e($imageEditorId) ?>" data-image-position disabled>
            <option value="center">Centrée — ligne séparée</option>
            <option value="left">À gauche — texte autour</option>
            <option value="right">À droite — texte autour</option>
        </select>
    </label>
    <label for="image-size-<?= e($imageEditorId) ?>">Taille
        <select id="image-size-<?= e($imageEditorId) ?>" data-image-size disabled>
            <option value="original">Taille d’origine</option>
            <option value="small">Petite</option>
            <option value="medium">Moyenne</option>
            <option value="large">Grande</option>
        </select>
    </label>
    <button type="button" data-image-remove disabled>Retirer l’image</button>
</div>
