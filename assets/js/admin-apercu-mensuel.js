// Ouvre le rendu privé de la page ou de l’accueil, sans enregistrer.
// Le pont actif fournit les contenus et l’état des images pour Jodit ou le secours.
if (form && document.querySelector('[data-monthly-preview]')) {
  form.querySelectorAll('[data-monthly-preview]').forEach(button => {
    button.addEventListener('click', async () => {
      const tab = window.open('about:blank', '_blank');
      if (!tab) {
        window.plumeEditorBridge.showError(new Error('Autorisez l’ouverture de la fenêtre de prévisualisation.'));
        return;
      }
      tab.opener = null;
      tab.document.body.textContent = 'Préparation de l’aperçu…';
      try {
        if (window.plumeEditorBridge.isPending()) {
          throw new Error('Attendez la fin de la préparation des images.');
        }
        const payload = new FormData();
        for (const name of ['csrf', 'titre', 'mois_invite', 'accueil_titre', 'accueil_lien', 'police']) {
          payload.set(name, form.elements.namedItem(name)?.value || '');
        }
        payload.set('vue', button.dataset.monthlyPreview);
        const content = window.plumeEditorBridge.getPreviewContent();
        payload.set('contenu', content.contenu);
        payload.set('accueil_texte', content.accueil_texte);
        const used = new Set([...(content.contenu + content.accueil_texte).matchAll(/\[\[image:([a-f0-9]{24})/g)].map(match => match[1]));
        for (const [key, record] of window.monthlyImages) {
          if (!used.has(key)) continue;
          payload.set('images[' + key + '][url]', record.url);
          payload.set('images[' + key + '][description]', record.description);
        }
        const response = await fetch(form.dataset.previewUrl, { method: 'POST', body: payload });
        const html = await response.text();
        if (!response.ok) throw new Error(html);
        const documentPreview = new DOMParser().parseFromString(html, 'text/html');
        const base = documentPreview.querySelector('base');
        if (!base) throw new Error('La prévisualisation reçue est incomplète. Rechargez le formulaire.');
        base.href = new URL(base.getAttribute('href'), location.href).href;
        const blob = new Blob(['<!doctype html>' + documentPreview.documentElement.outerHTML], { type: 'text/html;charset=utf-8' });
        const address = URL.createObjectURL(blob);
        tab.location.replace(address);
        setTimeout(() => URL.revokeObjectURL(address), 60000);
      } catch (error) {
        tab.close();
        window.plumeEditorBridge.showError(error);
      }
    });
  });
}
