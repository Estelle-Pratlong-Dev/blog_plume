<?php
/* Variable facultative : $editorScript (booléen), fourni par editer.php uniquement. */
?>
    </main>
    <?php if (!empty($editorScript)): ?>
        <script src="<?= e(ressource('assets/js/admin-editeur.js')) ?>" defer></script>
        <?php if (!empty($useJodit)): ?>
            <script src="<?= e(ressource('assets/vendor/jodit/jodit.js')) ?>" defer></script>
            <script src="<?= e(ressource('assets/js/admin-jodit.js')) ?>" defer></script>
        <?php elseif (!empty($isMonthly)): ?>
            <script src="<?= e(ressource('assets/js/admin-mensuel.js')) ?>" defer></script>
        <?php endif; ?>
        <?php if (!empty($isMonthly)): ?>
            <script src="<?= e(ressource('assets/js/admin-apercu-mensuel.js')) ?>" defer></script>
        <?php endif; ?>
        <script src="<?= e(ressource('assets/js/admin-import.js')) ?>" defer></script>
    <?php endif; ?>
</body>
</html>
