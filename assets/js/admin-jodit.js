// Jodit édite les contenus de toutes les rubriques ; l’adaptateur conserve les repères et le stockage privé existants.
if (form?.hasAttribute('data-editor-jodit')) {
  const imageArea = document.querySelector('#monthly-images');
  const homeSource = document.querySelector('#accueil-texte');
  const constraintSource = document.querySelector('#consigne');
  const creditSource = document.querySelector('#image-credit');
  const byField = new Map();
  const records = new Map(JSON.parse(imageArea.dataset.images || '[]').map(image => [image.key, image]));
  const uploads = new Map();
  const instances = [];
  let pending = 0;
  let initializing = true;
  let saving = false;
  const saveButton = form.querySelector('button[type="submit"]');
  const saveFeedback = document.createElement('p');
  saveFeedback.className = 'notice import-problem';
  saveFeedback.setAttribute('role', 'alert');
  saveFeedback.tabIndex = -1;
  saveFeedback.hidden = true;
  form.prepend(saveFeedback);
  function showSaveError(error) {
    const message = error.message || 'Impossible d’enregistrer. Vérifiez le formulaire.';
    status.textContent = message;
    saveFeedback.textContent = message;
    saveFeedback.hidden = false;
    saveFeedback.scrollIntoView({ block: 'center' });
    saveFeedback.focus();
  }
  const imagePattern = /\[\[image:([a-f0-9]{24})(?::(left|center|right):(original|small|medium|large|w(?:[1-9][0-9]?|100)))?\]\]/g;
  const sizeClasses = ['text-size-small', 'text-size-normal', 'text-size-large', 'text-size-xlarge'];
  window.monthlyImages = records;
  window.plumeJoditEditors = instances;

  function hydrate(html) {
    const container = document.createElement('div');
    if (!/<[^>]+>/.test(html) && html.trim()) {
      const paragraph = document.createElement('p');
      html.split(/\r?\n/).forEach((line, index) => {
        if (index) paragraph.append(document.createElement('br'));
        paragraph.append(document.createTextNode(line));
      });
      html = paragraph.outerHTML;
    }
    container.innerHTML = cleanHtml(html);
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const matches = [...node.textContent.matchAll(imagePattern)];
      if (!matches.length) return;
      const fragment = document.createDocumentFragment();
      let offset = 0;
      matches.forEach(match => {
        fragment.append(document.createTextNode(node.textContent.slice(offset, match.index)));
        const record = records.get(match[1]);
        if (!record) throw new Error('Une image enregistrée est introuvable. Revenez à l’éditeur habituel.');
        const image = document.createElement('img');
        image.src = record.url;
        image.alt = record.description;
        image.dataset.inlineImage = match[1];
        image.dataset.imagePosition = match[2] || 'center';
        image.dataset.imageSize = match[3] || 'original';
        image.className = 'content-image content-image--' + image.dataset.imagePosition + ' content-image--' + image.dataset.imageSize;
        if (/^w/.test(image.dataset.imageSize)) image.style.width = image.dataset.imageSize.slice(1) + '%';
        fragment.append(image);
        offset = match.index + match[0].length;
      });
      fragment.append(document.createTextNode(node.textContent.slice(offset)));
      node.replaceWith(fragment);
    });
    return container.innerHTML;
  }

  // Les nouveaux fichiers restent dans le navigateur jusqu’à l’enregistrement du formulaire.
  async function insertFiles(instance, files) {
    pending++;
    try {
      for (const file of files) {
        if (!/\.(png|jpe?g|webp)$/i.test(file.name) || file.size > 15 * 1024 * 1024) throw new Error('Choisissez un JPEG, PNG ou WebP de 15 Mo maximum.');
        const count = instances.reduce((total, item) => total + item.editor.querySelectorAll('img').length, 0);
        if (count >= 20) throw new Error('20 images intégrées maximum pour les champs de rédaction.');
        const description = window.prompt('Titre de l’image : décrivez brièvement ce qu’elle montre (obligatoire).');
        if (description === null) continue;
        if (!description.trim() || description.trim().length > 250) throw new Error('Le titre de l’image doit contenir entre 1 et 250 caractères.');
        const url = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error('Impossible de lire l’image.'));
          reader.readAsDataURL(file);
        });
        const image = new Image();
        image.src = url;
        await image.decode();
        if (image.naturalWidth * image.naturalHeight > 20000000) throw new Error('L’image dépasse 20 millions de pixels.');
        const key = [...crypto.getRandomValues(new Uint8Array(12))].map(byte => byte.toString(16).padStart(2, '0')).join('');
        records.set(key, { key, url, description: description.trim() });
        uploads.set(key, file);
        image.alt = description.trim();
        image.dataset.inlineImage = key;
        image.dataset.imageSize = 'original';
        image.dataset.imagePosition = 'center';
        image.className = 'content-image content-image--center content-image--original';
        instance.s.restore();
        instance.s.insertNode(image);
        instance.s.save();
      }
      status.textContent = 'Image insérée. Enregistrez pour la conserver.';
    } catch (error) {
      status.textContent = error.message || 'Impossible d’insérer cette image.';
    } finally {
      pending--;
    }
  }

  function serialize(instance) {
    const container = document.createElement('div');
    container.innerHTML = instance.value;
    container.querySelectorAll('img').forEach(image => {
      let key = image.dataset.inlineImage;
      if (!records.has(key)) key = [...records.values()].find(record => record.url === image.getAttribute('src'))?.key;
      if (!key || !records.has(key)) throw new Error('Une image copiée n’est pas enregistrée. Utilisez le bouton Image pour l’ajouter.');
      const description = image.alt.trim();
      if (!description || description.length > 250) throw new Error('Renseignez le titre alternatif de chaque image (250 caractères maximum).');
      records.get(key).description = description;
      let position = image.dataset.imagePosition || 'center';
      if (['left', 'right'].includes(image.style.cssFloat)) position = image.style.cssFloat;
      if (image.style.cssFloat === 'none') position = 'center';
      let size = image.dataset.imageSize || 'original';
      const width = image.style.width || image.getAttribute('width') || '';
      if (width) {
        let percentage = parseFloat(width);
        if (!width.endsWith('%')) percentage = percentage / instance.editor.clientWidth * 100;
        if (Number.isFinite(percentage) && percentage > 0) size = 'w' + Math.max(1, Math.min(100, Math.round(percentage)));
      }
      const options = position === 'center' && size === 'original' ? '' : ':' + position + ':' + size;
      image.replaceWith(document.createTextNode('[[image:' + key + options + ']]'));
    });
    // Convertir seulement les réglages proposés dans la barre ; les attributs arbitraires restent filtrés.
    container.querySelectorAll('[style]').forEach(node => {
      const value = node.style.fontSize;
      if (value) {
        const pixels = parseFloat(value) * (value.endsWith('pt') ? 4 / 3 : 1);
        const sizes = [14, 17, 20, 24];
        const index = sizes.reduce((best, size, i) => Math.abs(size - pixels) < Math.abs(sizes[best] - pixels) ? i : best, 0);
        sizeClasses.forEach(name => node.classList.remove(name));
        node.classList.add(sizeClasses[index]);
      }
    });
    return cleanHtml(container.innerHTML);
  }

  try {
    if (!window.Jodit) throw new Error('L’éditeur n’a pas pu être chargé. Rechargez la page.');
    for (const field of [source, homeSource, constraintSource, creditSource].filter(Boolean)) {
      field.value = hydrate(field.value);
      field.required = false;
      const instance = Jodit.make(field, {
        language: 'fr',
        height: field === source ? 480 : (field === homeSource ? 340 : (field === creditSource ? 180 : 240)),
        minHeight: 120,
        toolbarAdaptive: false,
        toolbarSticky: false,
        spellcheck: true,
        enter: 'p',
        askBeforePasteHTML: false,
        askBeforePasteFromWord: false,
        defaultActionOnPaste: 'insert_as_html',
        enableDragAndDropFileToEditor: false,
        disablePlugins: ['ai-assistant', 'file', 'filebrowser', 'video', 'media', 'iframe', 'drag-and-drop-element', 'paste-storage', 'source'],
        buttons: field === creditSource ? ['undo', 'redo', '|', 'bold', 'italic', 'underline', 'eraser'] : ['undo', 'redo', '|', 'bold', 'italic', 'underline', 'fontsize', 'paragraph', '|', 'ul', 'ol', 'align', '|', 'blogImage', 'eraser', 'fullsize'],
        controls: {
          fontsize: { list: [14, 17, 20, 24] },
          paragraph: { list: { p: 'Paragraphe', h2: 'Titre', h3: 'Sous-titre' } },
          blogImage: {
            icon: 'image',
            tooltip: 'Insérer une image',
            exec: editor => {
              editor.s.save();
              const picker = document.createElement('input');
              picker.type = 'file';
              picker.accept = 'image/jpeg,image/png,image/webp';
              picker.multiple = true;
              picker.addEventListener('change', () => insertFiles(editor, [...picker.files]));
              picker.click();
            }
          }
        },
        image: {
          editSrc: false, useImageEditor: false, editTitle: false, editAlt: true,
          showCaptionCheckbox: false, editLink: false, editSize: true,
          editBorderRadius: false, editMargins: false, editClass: false,
          editStyle: false, editId: false, editAlign: true
        },
        resizer: { useAspectRatio: true, forImageChangeAttributes: false },
        imageProcessor: { replaceDataURIToBlobIdInView: false },
        uploader: { url: '', insertImageAsBase64URI: false },
        events: { change: () => { if (!initializing) dirty = true; } }
      });
      instance.editor.setAttribute('aria-describedby', field.id + '-help-note');
      instances.push(instance);
      byField.set(field.id, instance);
      instance.editor.addEventListener('drop', event => {
        if (field === creditSource) { if (event.dataTransfer.files.length) event.preventDefault(); return; }
        if (!event.dataTransfer.files.length) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        instance.s.focus();
        const caret = document.caretRangeFromPoint?.(event.clientX, event.clientY);
        if (caret && instance.editor.contains(caret.commonAncestorContainer)) {
          const selection = getSelection(); selection.removeAllRanges(); selection.addRange(caret);
        }
        instance.s.save();
        insertFiles(instance, [...event.dataTransfer.files]);
      }, true);
    }
    // Le même import Word alimente l’éditeur actif et la contrainte, sans dupliquer sa logique.
    function updateGlobalFont() {
      const key = form.querySelector('#police')?.value || 'defaut';
      if (!JSON.parse(form.dataset.fonts || '[]').includes(key)) return;
      const sample = document.createElement('span');
      sample.className = 'reading-font-' + key;
      sample.hidden = true;
      form.append(sample);
      byField.get(source.id).editor.style.fontFamily = getComputedStyle(sample).fontFamily;
      sample.remove();
    }
    window.plumeEditorBridge = {
      setMonthlyDocument: async (html, image, title) => {
        if (image) {
          const bytes = Uint8Array.from(atob(image.base64), char => char.charCodeAt(0));
          const file = new File([bytes], image.nom, { type: image.mime });
          const url = 'data:' + image.mime + ';base64,' + image.base64;
          const check = new Image(); check.src = url; await check.decode();
          if (file.size > 15 * 1024 * 1024 || check.naturalWidth * check.naturalHeight > 20000000) throw new Error('L’image Word dépasse les limites autorisées.');
          const description = window.prompt('Titre de l’image importée : décrivez ce qu’elle montre.', title || '');
          if (!description?.trim() || description.trim().length > 250) throw new Error('Import annulé : le titre de l’image est obligatoire (250 caractères maximum).');
          const key = [...crypto.getRandomValues(new Uint8Array(12))].map(byte => byte.toString(16).padStart(2, '0')).join('');
          records.set(key, { key, url, description: description.trim() });
          uploads.set(key, file);
          html = html.includes('[[illustration]]') ? html.replaceAll('[[illustration]]', '[[image:' + key + ']]') : html + '<p>[[image:' + key + ']]</p>';
        }
        byField.get(source.id).value = hydrate(html);
      },
      getContent: () => byField.get(source.id).value,
      setContent: html => { byField.get(source.id).value = hydrate(html); },
      setConstraint: value => {
        if (constraintSource) byField.get(constraintSource.id).value = hydrate(value);
      },
      setImageCredit: value => { if (creditSource) byField.get(creditSource.id).value = hydrate(value); },
      updateFont: updateGlobalFont
    };
    updateGlobalFont();
    initializing = false;
    if (document.querySelector('#preview-button')) document.querySelector('#preview-button').hidden = false;
    document.querySelector('#preview-button')?.addEventListener('click', () => {
      try {
        const preview = document.querySelector('#preview-content');
        preview.innerHTML = hydrate(serialize(instances[0]));
        document.querySelector('#preview').hidden = false;
        preview.scrollIntoView({ block: 'start' });
      } catch (error) { status.textContent = error.message; }
    });
    form.querySelectorAll('[data-monthly-preview]').forEach(button => {
      button.addEventListener('click', async () => {
        const tab = window.open('about:blank', '_blank');
        if (!tab) { showSaveError(new Error('Autorisez l’ouverture de la fenêtre de prévisualisation.')); return; }
        tab.opener = null;
        tab.document.body.textContent = 'Préparation de l’aperçu…';
        try {
          if (pending) throw new Error('Attendez la fin de la préparation des images.');
          const payload = new FormData();
          for (const name of ['csrf', 'titre', 'mois_invite', 'accueil_titre', 'accueil_lien', 'police']) payload.set(name, form.elements.namedItem(name)?.value || '');
          payload.set('vue', button.dataset.monthlyPreview);
          payload.set('contenu', serialize(byField.get(source.id)));
          payload.set('accueil_texte', serialize(byField.get(homeSource.id)));
          for (const [key, record] of records) {
            payload.set('images[' + key + '][url]', record.url);
            payload.set('images[' + key + '][description]', record.description);
          }
          const response = await fetch(form.dataset.previewUrl, { method: 'POST', body: payload });
          const html = await response.text();
          if (!response.ok) throw new Error(html);
          const documentPreview = new DOMParser().parseFromString(html, 'text/html');
          documentPreview.querySelector('base').href = new URL(documentPreview.querySelector('base').getAttribute('href'), location.href).href;
          const blob = new Blob(['<!doctype html>' + documentPreview.documentElement.outerHTML], { type: 'text/html;charset=utf-8' });
          const address = URL.createObjectURL(blob);
          tab.location.replace(address);
          setTimeout(() => URL.revokeObjectURL(address), 60000);
        } catch (error) { tab.close(); showSaveError(error); }
      });
    });
    // Les dialogues de l’éditeur ne doivent pas bloquer silencieusement le formulaire du blog.
    // Les champs métier sont vérifiés ici ; le serveur contrôle à nouveau toutes les données et le CSRF.
    form.noValidate = true;
    function saveJodit(event) {
      event.preventDefault();
      if (saving) return;
      try {
        saveFeedback.hidden = true;
        const labels = { titre: 'le titre', mois_invite: 'le mois de publication', date_publication: 'la date de publication', annee_avent: 'l’année du calendrier', jour: 'le jour de l’Avent', statut: 'le statut', image_description: 'le titre de l’image associée' };
        for (const name of Object.keys(labels)) {
          const field = form.elements.namedItem(name);
          if (field && !field.checkValidity()) {
            throw new Error('Vérifiez ' + labels[name] + ' avant d’enregistrer.');
          }
        }
        if (pending) throw new Error('Attendez la fin de la préparation des images.');
        const content = serialize(instances[0]);
        const home = homeSource ? serialize(byField.get(homeSource.id)) : '';
        const constraint = constraintSource ? serialize(byField.get(constraintSource.id)) : '';
        const credit = creditSource ? serialize(byField.get(creditSource.id)) : '';
        if (credit.includes('[[image:')) throw new Error('Le crédit de l’image est un texte, sans image intégrée.');
        if (credit.replace(/<[^>]*>/g, '').length > 500 || credit.length > 5000) throw new Error('Le crédit de l’image est limité à 500 caractères.');
        if (constraintSource && !constraint.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim()) throw new Error('Renseignez la contrainte de cette micro-fiction.');
        if (constraint.replace(/<[^>]*>/g, '').length > 2000 || constraint.length > 20000) throw new Error('La contrainte est trop longue : 2 000 caractères maximum.');
        if (!content.replace(/<[^>]*>/g, '').trim()) throw new Error('Ajoutez du texte ou une image avant d’enregistrer.');
        if (home.length > 20000) throw new Error('La présentation est trop longue. Réduisez-la avant d’enregistrer.');
        source.value = content;
        if (homeSource) homeSource.value = home;
        if (constraintSource) constraintSource.value = constraint;
        if (creditSource) creditSource.value = credit;
        imageArea.querySelectorAll('[data-jodit-field]').forEach(field => field.remove());
        const used = new Set([...(content + home + constraint).matchAll(imagePattern)].map(match => match[1]));
        for (const key of used) {
          const record = records.get(key);
          if (uploads.has(key)) {
            const input = document.createElement('input');
            input.type = 'file'; input.name = 'images_integrees[' + key + ']'; input.hidden = true;
            const transfer = new DataTransfer(); transfer.items.add(uploads.get(key)); input.files = transfer.files;
            input.dataset.joditField = 'true'; imageArea.append(input);
            const alt = document.createElement('input'); alt.type = 'hidden'; alt.name = 'images_descriptions[' + key + ']';
            alt.value = record.description; alt.dataset.joditField = 'true'; imageArea.append(alt);
          }
          const title = document.createElement('input'); title.type = 'hidden'; title.name = 'images_titres[' + key + ']';
          title.value = record.description; title.dataset.joditField = 'true'; imageArea.append(title);
        }
        saving = true;
        dirty = false;
        saveButton.disabled = true;
        saveButton.textContent = 'Enregistrement…';
        HTMLFormElement.prototype.submit.call(form);
      } catch (error) {
        saving = false;
        saveButton.disabled = false;
        showSaveError(error);
      }
    }
    form.addEventListener('submit', saveJodit);
    saveButton.addEventListener('click', saveJodit);
    window.addEventListener('beforeunload', event => { if (dirty) { event.preventDefault(); event.returnValue = ''; } });
  } catch (error) {
    status.textContent = error.message || 'L’éditeur Jodit n’a pas pu démarrer.';
    form.querySelector('button[type="submit"]').disabled = true;
    const fallback = document.createElement('a');
    const fallbackUrl = new URL(location.href);
    fallbackUrl.searchParams.set('editeur', 'classique');
    fallback.href = fallbackUrl.href;
    fallback.className = 'text-link';
    fallback.textContent = 'Utiliser l’ancien éditeur';
    status.after(fallback);
  }
}
