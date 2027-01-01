// Images des contenus mensuels : aucun fichier n’est envoyé avant l’enregistrement.
const monthlyArea = document.querySelector('#monthly-images');
if (monthlyArea && form && editor) {
  window.monthlyImages = new Map();
  JSON.parse(monthlyArea.dataset.images || '[]').forEach(image => window.monthlyImages.set(image.key, image));
  const homeSource = document.querySelector('#accueil-texte');
  const homeEditor = document.querySelector('#accueil-editeur');
  const ranges = new Map();
  let pendingImages = 0;
  const targets = [editor, homeEditor];
  const imagePattern = /\[\[image:([a-f0-9]{24})(?::(left|center|right):(original|small|medium|large|w(?:[1-9][0-9]?|100)))?\]\]/g;

  // Une même image peut avoir des positions différentes dans les deux textes.
  let selectedImage = null;
  let selectedTarget = null;

  function prepareImage(image) {
    const position = ['left', 'center', 'right'].includes(image.dataset.imagePosition) ? image.dataset.imagePosition : 'center';
    const size = (['original', 'small', 'medium', 'large'].includes(image.dataset.imageSize) || /^w([1-9][0-9]?|100)$/.test(image.dataset.imageSize)) ? image.dataset.imageSize : 'original';
    image.dataset.imagePosition = position;
    image.dataset.imageSize = size;
    image.className = 'content-image content-image--' + position + ' content-image--' + size;
    image.style.width = /^w([1-9][0-9]?|100)$/.test(size) ? size.slice(1) + '%' : '';
    image.tabIndex = 0;
    image.title = 'Sélectionner cette image pour régler sa position et sa taille';
  }

  function refreshImageTools() {
    document.querySelectorAll('[data-image-tools]').forEach(tools => {
      const active = selectedImage?.isConnected && selectedTarget?.id === tools.dataset.imageTools;
      tools.querySelectorAll('select, button').forEach(control => { control.disabled = !active; });
      if (active) {
        tools.querySelector('[data-image-position]').value = selectedImage.dataset.imagePosition;
        const sizeControl = tools.querySelector('[data-image-size]');
        sizeControl.querySelectorAll('[data-custom-width]').forEach(option => option.remove());
        if (/^w([1-9][0-9]?|100)$/.test(selectedImage.dataset.imageSize)) {
            const custom = new Option('Personnalisée (' + selectedImage.dataset.imageSize.slice(1) + ' %)', selectedImage.dataset.imageSize);
            custom.dataset.customWidth = 'true';
            sizeControl.add(custom);
        }
        sizeControl.value = selectedImage.dataset.imageSize;
      }
    });
  }

  function selectImage(image, target) {
    selectedImage?.classList.remove('is-selected-image');
    selectedImage = image;
    selectedTarget = target;
    selectedImage?.classList.add('is-selected-image');
    refreshImageTools();
  }

  function removeSelectedImage() {
    if (!selectedImage?.isConnected) return;
    const target = selectedTarget;
    selectedImage.remove();
    selectImage(null, null);
    target.dispatchEvent(new Event('input', { bubbles: true }));
    target.focus();
  }

  document.querySelectorAll('[data-image-tools]').forEach(tools => {
    tools.querySelectorAll('select').forEach(control => {
      control.addEventListener('change', () => {
        if (!selectedImage?.isConnected || selectedTarget?.id !== tools.dataset.imageTools) return;
        selectedImage.dataset.imagePosition = tools.querySelector('[data-image-position]').value;
        selectedImage.dataset.imageSize = tools.querySelector('[data-image-size]').value;
        prepareImage(selectedImage);
        selectedImage.classList.add('is-selected-image');
        selectedTarget.dispatchEvent(new Event('input', { bubbles: true }));
      });
    });
    tools.querySelector('[data-image-remove]').addEventListener('click', removeSelectedImage);
  });
  targets.forEach(target => {
    target.addEventListener('click', event => {
      selectImage(event.target.matches('img[data-inline-image]') ? event.target : null, target);
    });
    target.addEventListener('focusin', event => {
      if (event.target.matches('img[data-inline-image]')) selectImage(event.target, target);
    });
    target.addEventListener('keydown', event => {
      if (event.target.matches('img[data-inline-image]') && ['Delete', 'Backspace'].includes(event.key)) {
        event.preventDefault();
        selectImage(event.target, target);
        removeSelectedImage();
      }
      if (event.key === 'Escape') selectImage(null, null);
    });
    target.addEventListener('input', () => {
      if (selectedImage && !selectedImage.isConnected) selectImage(null, null);
    });
  });

  function hydrate(target) {
    const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const value = node.textContent;
      const matches = [...value.matchAll(imagePattern)];
      if (!matches.length) return;
      const fragment = document.createDocumentFragment();
      let position = 0;
      matches.forEach(match => {
        fragment.append(document.createTextNode(value.slice(position, match.index)));
        const record = window.monthlyImages.get(match[1]);
        if (record) {
          const image = document.createElement('img');
          image.src = record.url;
          image.alt = record.description;
          image.dataset.inlineImage = record.key;
          image.className = 'content-image';
          image.draggable = false;
          image.dataset.imagePosition = match[2] || 'center';
          image.dataset.imageSize = match[3] || 'original';
          prepareImage(image);
          fragment.append(image);
        } else {
          fragment.append(document.createTextNode(match[0]));
        }
        position = match.index + match[0].length;
      });
      fragment.append(document.createTextNode(value.slice(position)));
      node.replaceWith(fragment);
    });
  }

  function updateHomeSpacing() {
    homeEditor.querySelectorAll('p').forEach(paragraph => {
      const blank = !paragraph.querySelector('img[data-inline-image]') && paragraph.textContent.replace(/[\s\u00a0\u200b]/gu, '') === '';
      paragraph.classList.toggle('reading-gap', blank);
    });
  }

  homeEditor.innerHTML = cleanHtml(homeSource.value);
  homeSource.hidden = true;
  document.querySelector('#accueil-rich-editor').hidden = false;
  targets.forEach(hydrate);
  updateHomeSpacing();
  document.addEventListener('selectionchange', () => {
    const selection = window.getSelection();
    if (!selection.rangeCount) return;
    targets.forEach(target => {
      if (target.contains(selection.anchorNode)) ranges.set(target, selection.getRangeAt(0).cloneRange());
    });
  });

  function selectTarget(target) {
    target.focus();
    const selection = window.getSelection();
    let range = ranges.get(target);
    if (!range || !target.contains(range.commonAncestorContainer)) {
      range = document.createRange();
      range.selectNodeContents(target);
      range.collapse(false);
    }
    selection.removeAllRanges();
    selection.addRange(range);
    return range;
  }

  function readImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Impossible de lire cette image.'));
      reader.onload = () => {
        const image = new Image();
        image.onload = () => image.naturalWidth * image.naturalHeight > 20000000
          ? reject(new Error('L’image dépasse 20 millions de pixels. Réduisez ses dimensions.'))
          : resolve(reader.result);
        image.onerror = () => reject(new Error('Ce fichier n’est pas une image JPEG, PNG ou WebP lisible.'));
        image.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // Prépare les champs de dépôt et le repère commun, sans envoyer de fichier.
  function registerImage(file, description, url) {
    const key = [...crypto.getRandomValues(new Uint8Array(12))].map(byte => byte.toString(16).padStart(2, '0')).join('');
    const fileField = document.createElement('input');
    fileField.type = 'file';
    fileField.name = 'images_integrees[' + key + ']';
    fileField.hidden = true;
    const transfer = new DataTransfer();
    transfer.items.add(file);
    fileField.files = transfer.files;
    const altField = document.createElement('input');
    altField.type = 'hidden';
    altField.name = 'images_descriptions[' + key + ']';
    altField.value = description;
    fileField.dataset.imageUpload = key;
    altField.dataset.imageUpload = key;
    monthlyArea.append(fileField, altField);
    const record = { key, url, description };
    window.monthlyImages.set(key, record);
    return record;
  }

  async function insertImages(target, files) {
    pendingImages++;
    try {
      for (const file of files) {
        try {
          if (!/\.(jpe?g|png|webp)$/i.test(file.name)) throw new Error('Formats acceptés : JPEG, PNG et WebP.');
          if (file.size > 15 * 1024 * 1024) throw new Error('L’image est trop lourde : 15 Mo maximum.');
          const used = new Set(targets.flatMap(area => [...area.querySelectorAll('img[data-inline-image]')].map(image => image.dataset.inlineImage)));
          if (used.size >= 20) throw new Error('20 images intégrées maximum pour les deux champs.');
          const description = window.prompt('Titre de l’image (obligatoire) : décrivez brièvement ce qu’elle montre.');
          if (description === null) continue;
          if (!description.trim() || description.trim().length > 250) throw new Error('Le titre de l’image doit contenir entre 1 et 250 caractères.');
          status.textContent = 'Préparation de l’image…';
          const imageUrl = await readImage(file);
          const { key, url } = registerImage(file, description.trim(), imageUrl);
          const image = document.createElement('img');
          image.src = url;
          image.alt = description.trim();
          image.className = 'content-image';
          image.dataset.inlineImage = key;
          image.draggable = false;
          image.dataset.imagePosition = 'center';
          image.dataset.imageSize = 'original';
          prepareImage(image);
          const range = selectTarget(target);
          range.deleteContents();
          range.insertNode(image);
          range.setStartAfter(image);
          range.collapse(true);
          ranges.set(target, range.cloneRange());
          const selection = window.getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
          target.dispatchEvent(new Event('input', { bubbles: true }));
          status.textContent = 'Image insérée. Enregistrez la page pour la conserver.';
        } catch (error) {
          status.textContent = error.message;
        }
      }
    } finally {
      pendingImages--;
    }
  }

  document.querySelectorAll('[data-insert-image]').forEach(button => {
    const target = document.getElementById(button.dataset.insertImage);
    button.addEventListener('mousedown', event => event.preventDefault());
    button.addEventListener('click', () => {
      selectTarget(target);
      const picker = document.createElement('input');
      picker.type = 'file';
      picker.accept = 'image/jpeg,image/png,image/webp';
      picker.multiple = true;
      picker.addEventListener('change', () => insertImages(target, [...picker.files]));
      picker.click();
    });
  });
  document.querySelectorAll('[data-home-command]').forEach(button => {
    button.addEventListener('mousedown', event => event.preventDefault());
    button.addEventListener('click', () => {
      selectTarget(homeEditor);
      document.execCommand(button.dataset.homeCommand, false, button.dataset.value || null);
      homeEditor.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });
  // La taille s’applique à la sélection, ou au paragraphe contenant le curseur.
  const textSizes = ['small', 'normal', 'large', 'xlarge'];
  targets.forEach(target => {
    const toolbar = target.parentElement.querySelector('.editor-toolbar');
    const label = document.createElement('label');
    label.className = 'editor-text-size';
    label.append(document.createTextNode('Taille du texte '));
    const control = document.createElement('select');
    control.setAttribute('aria-label', 'Taille du texte — ' + (target === homeEditor ? 'présentation sur l’accueil' : 'contenu de la page'));
    [['', 'Choisir…'], ['small', 'Petite'], ['normal', 'Normale'], ['large', 'Grande'], ['xlarge', 'Très grande']].forEach(([value, name]) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = name;
      control.append(option);
    });
    control.dataset.textSize = target.id;
    label.append(control);
    toolbar.prepend(label);
    control.addEventListener('change', () => {
      const size = control.value;
      if (!textSizes.includes(size)) return;
      const range = selectTarget(target);
      const className = 'text-size-' + size;
      if (range.collapsed) {
        const node = range.startContainer.nodeType === Node.ELEMENT_NODE ? range.startContainer : range.startContainer.parentElement;
        const paragraph = node.closest('p, h2, h3, li, blockquote');
        if (!paragraph || !target.contains(paragraph)) {
          status.textContent = 'Sélectionnez le texte ou placez le curseur dans un paragraphe.';
          return;
        }
        textSizes.forEach(value => paragraph.classList.remove('text-size-' + value));
        paragraph.classList.add(className);
        paragraph.querySelectorAll('[class]').forEach(child => {
          textSizes.forEach(value => child.classList.remove('text-size-' + value));
        });
      } else {
        // Traiter les portions de texte séparément pour conserver paragraphes, listes et images.
        const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
        const pieces = [];
        while (walker.nextNode()) {
          const node = walker.currentNode;
          if (!range.intersectsNode(node)) continue;
          const start = node === range.startContainer ? range.startOffset : 0;
          const end = node === range.endContainer ? range.endOffset : node.length;
          if (end > start) pieces.push({ node, start, end });
        }
        let first = null;
        let last = null;
        pieces.forEach(({ node, start, end }) => {
          if (end < node.length) node.splitText(end);
          const selected = start > 0 ? node.splitText(start) : node;
          const span = document.createElement('span');
          span.className = className;
          selected.replaceWith(span);
          span.append(selected);
          first ||= span;
          last = span;
        });
        if (first) {
          const selectedRange = document.createRange();
          selectedRange.setStartBefore(first);
          selectedRange.setEndAfter(last);
          const selection = window.getSelection();
          selection.removeAllRanges();
          selection.addRange(selectedRange);
          ranges.set(target, selectedRange.cloneRange());
        }
      }
      target.dispatchEvent(new Event('input', { bubbles: true }));
      status.textContent = 'Taille du texte modifiée. Enregistrez la page pour la conserver.';
    });
  });

  targets.forEach(target => {
    target.addEventListener('dragover', event => {
      event.preventDefault();
      if (event.dataTransfer.types.includes('Files')) target.classList.add('is-image-dragging');
    });
    target.addEventListener('dragleave', () => target.classList.remove('is-image-dragging'));
    target.addEventListener('drop', event => {
      event.preventDefault();
      target.classList.remove('is-image-dragging');
      let range = document.caretRangeFromPoint?.(event.clientX, event.clientY);
      if (!range && document.caretPositionFromPoint) {
        const caret = document.caretPositionFromPoint(event.clientX, event.clientY);
        if (caret) {
          range = document.createRange();
          range.setStart(caret.offsetNode, caret.offset);
          range.collapse(true);
        }
      }
      if (range && target.contains(range.commonAncestorContainer)) ranges.set(target, range);
      insertImages(target, [...event.dataTransfer.files]);
    });
  });
  editor.addEventListener('paste', () => hydrate(editor));
  homeEditor.addEventListener('paste', event => {
    event.preventDefault();
    const html = event.clipboardData.getData('text/html');
    if (html) {
      document.execCommand('insertHTML', false, cleanHtml(html));
      hydrate(homeEditor);
    } else {
      document.execCommand('insertText', false, event.clipboardData.getData('text/plain'));
    }
    homeEditor.dispatchEvent(new Event('input', { bubbles: true }));
  });
  homeEditor.addEventListener('input', () => {
    updateHomeSpacing();
    homeSource.value = cleanHtml(homeEditor.innerHTML);
  });
  form.addEventListener('submit', event => {
    if (pendingImages > 0) {
      event.preventDefault();
      event.stopImmediatePropagation();
      status.textContent = 'Attendez la fin de l’insertion des images avant d’enregistrer.';
    }
  }, true);
  form.addEventListener('submit', () => {
    homeSource.value = cleanHtml(homeEditor.innerHTML);
    const used = new Set([...((source.value + homeSource.value).matchAll(imagePattern))].map(match => match[1]));
    monthlyArea.querySelectorAll('[data-image-upload]').forEach(field => { field.disabled = !used.has(field.dataset.imageUpload); });
  });
  // Le DOCX remplace seulement le corps mensuel ; la présentation d’accueil reste intacte.
  Object.assign(window.plumeEditorBridge, {
    isPending: () => pendingImages > 0,
    showError: error => {
      status.textContent = error.message;
      status.scrollIntoView({ block: 'center' });
    },
    getPreviewContent: () => ({ contenu: cleanHtml(editor.innerHTML), accueil_texte: cleanHtml(homeEditor.innerHTML) }),
    setContent: html => {
      editor.innerHTML = cleanHtml(html);
      hydrate(editor);
      editor.dispatchEvent(new Event('input', { bubbles: true }));
    },
    setMonthlyDocument: async (html, image, title) => {
      pendingImages++;
      try {
        if (image) {
          const bytes = Uint8Array.from(atob(image.base64), char => char.charCodeAt(0));
          const file = new File([bytes], image.nom, { type: image.mime });
          if (file.size > 15 * 1024 * 1024) throw new Error('L’image Word dépasse 15 Mo.');
          const url = await readImage(file);
          const description = window.prompt('Titre de l’image importée : décrivez ce qu’elle montre.', title || '');
          if (!description?.trim() || description.trim().length > 250) throw new Error('Import annulé : le titre de l’image est obligatoire (250 caractères maximum).');
          const record = registerImage(file, description.trim(), url);
          const marker = '[[image:' + record.key + ']]';
          html = html.includes('[[illustration]]') ? html.replaceAll('[[illustration]]', marker) : html + '<p>' + marker + '</p>';
        }
        window.plumeEditorBridge.setContent(html);
      } finally {
        pendingImages--;
      }
    }
  });
  document.querySelector('#preview-button')?.addEventListener('click', () => hydrate(document.querySelector('#preview-content')));
}
