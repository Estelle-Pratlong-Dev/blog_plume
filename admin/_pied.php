<?php
/* Variable facultative : $editorScript (booléen), fourni par editer.php uniquement. */
?>
    </main>
    <?php if (!empty($editorScript)): ?>
        <script src="<?= e(ressource('assets/js/admin-editeur.js')) ?>" defer></script>
        <?php if (!empty($isMonthly)): ?>
            <script src="<?= e(ressource('assets/js/admin-mensuel.js')) ?>" defer></script>
        <?php endif; ?>
    <?php endif; ?>
</body>
</html>
