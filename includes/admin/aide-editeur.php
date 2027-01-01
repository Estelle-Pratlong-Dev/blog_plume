<?php
/* Variable attendue : $editorHelpId, identifiant du champ de rédaction fourni par admin/editer.php.
 * Aide identique pour les contenus, la présentation d’accueil et les contraintes.
 */
$editorHelpImages = $editorHelpId !== 'image-credit';
?>
<?php if ($editorHelpImages): ?>
<p class="muted editor-help-note" id="<?= e($editorHelpId) ?>-help-note">Pour une image : un clic affiche les poignées ; un double-clic ouvre ses réglages.</p>
<?php else: ?>
<p class="muted editor-help-note" id="<?= e($editorHelpId) ?>-help-note">Sélectionnez un passage pour le mettre en gras, en italique ou le souligner.</p>
<?php endif; ?>
<details class="editor-help">
    <summary>Astuces de mise en forme</summary>
    <ul>
        <?php if ($editorHelpImages): ?>
        <li><strong>Texte :</strong> sélectionnez le passage, puis choisissez sa taille, le gras, l’italique ou l’alignement dans la barre d’outils.</li>
        <?php endif; ?>
        <li><strong>Retours :</strong> <kbd>Entrée</kbd> crée un paragraphe ; <kbd>Maj</kbd> + <kbd>Entrée</kbd> passe à la ligne dans le même paragraphe.</li>
        <?php if ($editorHelpImages): ?>
        <li><strong>Ajouter une image :</strong> utilisez le bouton Image ou glissez votre fichier dans le texte. Son titre doit décrire ce qu’elle montre.</li>
        <li><strong>Redimensionner :</strong> cliquez sur l’image et tirez une poignée dans un coin pour garder ses proportions.</li>
        <li><strong>Dimensions et texte autour :</strong> double-cliquez sur l’image pour régler ses dimensions et son alignement à gauche, au centre ou à droite.</li>
        <li><strong>Supprimer une image :</strong> cliquez dessus, puis appuyez sur <kbd>Suppr</kbd>. Le bouton Annuler permet de revenir en arrière.</li>
        <?php endif; ?>
        <li><strong>Corriger une manipulation :</strong> utilisez Annuler / Rétablir dans la barre d’outils, ou <kbd>Ctrl</kbd> + <kbd>Z</kbd> pour annuler.</li>
        <li><strong>Conserver les modifications :</strong> terminez avec le bouton « Enregistrer le texte » en bas du formulaire. Il n’y a pas d’enregistrement automatique.</li>
    </ul>
</details>
