// Éditeur progressif : le champ HTML reste utilisable si JavaScript est désactivé.
const form = document.querySelector('#edition');
const source = document.querySelector('#contenu-source');
const editor = document.querySelector('#editeur');
const titleInput = document.querySelector('#titre');
const fileInput = document.querySelector('#document');
const status = document.querySelector('#import-status, #editor-status');
let dirty = false;
let savedRange = null;

// La description n’est obligatoire que si une image est présente ou en cours d’ajout.
if (form) {
  const imageField = form.querySelector('#image');
  const imageDescription = form.querySelector('#image-description');
  const removeImage = form.querySelector('[name="retirer_image"]');
  const requiredMark = form.querySelector('#image-required-mark');
  if (imageField && imageDescription) {
    function updateImageRequirement() {
      const newImage = imageField.files.length > 0;
      const keptImage = imageDescription.dataset.hasImage === 'true' && !removeImage?.checked;
      imageDescription.required = newImage || keptImage;
      if (requiredMark) requiredMark.hidden = !imageDescription.required;
      imageDescription.setAttribute('aria-required', String(imageDescription.required));
    }
    updateImageRequirement();
    imageField.addEventListener('change', updateImageRequirement);
    removeImage?.addEventListener('change', updateImageRequirement);
  }
}

// Met à jour les jours réservés si l’année de l’Avent change.
if (form) {
  const adventYear = form.querySelector('#annee-avent');
  const adventDay = form.querySelector('#jour');
  if (adventYear && adventDay) {
    const reservedDays = JSON.parse(form.dataset.adventDays || '{}');
    adventYear.addEventListener('input', () => {
      const reserved = reservedDays[adventYear.value] || {};
      Array.from(adventDay.options).filter(option => option.value).forEach(option => {
        const reason = reserved[option.value];
        option.disabled = Boolean(reason);
        option.textContent = 'Jour ' + option.value + (reason ? ' — ' + reason : '');
      });
      if (adventDay.selectedOptions[0]?.disabled) adventDay.value = '';
    });
  }
}

// Nettoie aussi le collage avant son insertion ; le serveur filtre à nouveau à l’enregistrement.
function cleanHtml(html) {
  const documentHtml = new DOMParser().parseFromString(html, 'text/html');
  const allowed = new Set(['P', 'H2', 'H3', 'STRONG', 'B', 'EM', 'I', 'U', 'BR', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'SPAN', 'SUP']);
  const blocked = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'SVG', 'MATH', 'TEMPLATE', 'FORM', 'INPUT', 'IMG', 'VIDEO', 'AUDIO']);
  function cleanNode(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      return document.createTextNode(node.textContent);
    }
    if (node.nodeType === Node.ELEMENT_NODE && node.tagName === 'IMG' && window.monthlyImages?.has(node.dataset.inlineImage)) {
      const position = ['left', 'center', 'right'].includes(node.dataset.imagePosition) ? node.dataset.imagePosition : 'center';
      const size = (['original', 'small', 'medium', 'large'].includes(node.dataset.imageSize) || /^w([1-9][0-9]?|100)$/.test(node.dataset.imageSize)) ? node.dataset.imageSize : 'original';
      const options = position === 'center' && size === 'original' ? '' : ':' + position + ':' + size;
      return document.createTextNode('[[image:' + node.dataset.inlineImage + options + ']]');
    }
    const fragment = document.createDocumentFragment();
    if (node.nodeType !== Node.ELEMENT_NODE || blocked.has(node.tagName)) {
      return fragment;
    }
    const element = allowed.has(node.tagName) ? document.createElement(node.tagName.toLowerCase()) : fragment;
    if (element instanceof HTMLElement) {
      const allowedFontKeys = JSON.parse(form?.dataset.fonts || '[]');
      const fontClass = allowedFontKeys.map(key => 'reading-font-' + key).find(name => node.classList.contains(name));
      const dialogueList = node.classList.contains('dialogue-list');
      const alignment = node.style.textAlign;
      const className = ['align-center', 'align-right', 'align-justify'].find(value => node.classList.contains(value));
      if (className) {
        element.className = className;
      } else if (['center', 'right', 'justify'].includes(alignment)) {
        element.className = `align-${alignment}`;
      }
      if (node.tagName === 'P' && node.classList.contains('docx-note')) {
        element.classList.add('docx-note');
      }
      ['docx-extrait', 'docx-vedette'].forEach(name => {
        if (node.classList.contains(name)) element.classList.add(name);
      });
      ['text-size-small', 'text-size-normal', 'text-size-large', 'text-size-xlarge'].forEach(name => {
        if (node.classList.contains(name)) element.classList.add(name);
      });
      if (fontClass) {
        element.classList.add(fontClass);
      }
      if (dialogueList && node.tagName === 'UL') {
        element.classList.add('dialogue-list');
      }
      if (['P', 'H2', 'H3', 'LI', 'BLOCKQUOTE'].includes(node.tagName)) {
        ['margin-left', 'margin-right', 'text-indent'].forEach(property => {
          const value = node.style.getPropertyValue(property).trim();
          const match = value.match(/^(-?\d+(?:\.\d+)?)em$/);
          if (match && Number(match[1]) >= (property === 'text-indent' ? -8 : 0) && Number(match[1]) <= 8) {
            element.style.setProperty(property, value);
          }
        });
      }
    }
    node.childNodes.forEach(child => element.append(cleanNode(child)));
    return element;
  }
  const result = document.createElement('div');
  documentHtml.body.childNodes.forEach(node => result.append(cleanNode(node)));
  return result.innerHTML;
}

if (form && source && editor && !form.hasAttribute('data-editor-jodit')) {
  document.querySelector('#rich-editor').hidden = false;
  if (document.querySelector('#preview-button')) document.querySelector('#preview-button').hidden = false;
  source.hidden = true;
  source.required = false;
  const isBlankParagraph = paragraph => !paragraph.querySelector('img[data-inline-image]') && paragraph.textContent.replace(/[\s ​]/gu, '') === '';

  function updateEditorSpacing() {
    editor.querySelectorAll('p').forEach(paragraph => {
      paragraph.classList.toggle('reading-gap', isBlankParagraph(paragraph));
    });
  }

  editor.innerHTML = cleanHtml(source.value);
  updateEditorSpacing();
  editor.addEventListener('input', updateEditorSpacing);

  // Ancien choix global conservé sans sélecteur ; les polices Word restent dans les portions importées.
  const fontField = document.querySelector('#police');
  const fontPreview = document.querySelector('#preview-content');
  const allowedFontKeys = JSON.parse(form.dataset.fonts || '[]');
  function updateFont() {
    const chosen = allowedFontKeys.includes(fontField?.value) ? fontField.value : 'defaut';
    [editor, fontPreview].filter(Boolean).forEach(element => {
      allowedFontKeys.forEach(font => element.classList.remove('reading-font-' + font));
      element.classList.add('reading-font-' + chosen);
    });
  }
  updateFont();

  // Conserve la sélection pendant l’utilisation du clavier dans la barre d’outils.
  document.addEventListener('selectionchange', () => {
    const selection = window.getSelection();
    if (selection.rangeCount && editor.contains(selection.anchorNode)) {
      savedRange = selection.getRangeAt(0).cloneRange();
    }
  });
  document.querySelectorAll('[data-command]').forEach(button => {
    button.addEventListener('mousedown', event => event.preventDefault());
    button.addEventListener('click', () => {
      editor.focus();
      if (savedRange) {
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(savedRange);
      }
      document.execCommand(button.dataset.command, false, button.dataset.value || null);
      dirty = true;
    });
  });

  editor.addEventListener('paste', event => {
    event.preventDefault();
    const html = event.clipboardData.getData('text/html');
    if (html) {
      document.execCommand('insertHTML', false, cleanHtml(html));
    } else {
      const container = document.createElement('div');
      event.clipboardData.getData('text/plain').split(/\r?\n/).forEach(line => {
        const paragraph = document.createElement('p');
        paragraph.textContent = line;
        container.append(paragraph);
      });
      document.execCommand('insertHTML', false, container.innerHTML);
    }
    dirty = true;
  });

  // Seuls les documents Word passent par la zone de dépôt ; pas de HTML glissé dans l’éditeur.
  editor.addEventListener('drop', event => event.preventDefault());
  form.addEventListener('input', () => { dirty = true; });
  form.addEventListener('submit', event => {
    if (!editor.textContent.trim() && !editor.querySelector('img[data-inline-image]')) {
      event.preventDefault();
      status.textContent = 'Ajoutez du texte avant d’enregistrer.';
      editor.focus();
      return;
    }
    source.value = cleanHtml(editor.innerHTML);
    dirty = false;
  });
  document.querySelector('#preview-button')?.addEventListener('click', () => {
    fontPreview.innerHTML = cleanHtml(editor.innerHTML);
    fontPreview.querySelectorAll('p').forEach(paragraph => {
      if (isBlankParagraph(paragraph)) {
        paragraph.replaceChildren();
        paragraph.className = 'reading-gap';
        paragraph.removeAttribute('style');
        paragraph.setAttribute('aria-hidden', 'true');
      }
    });
    document.querySelector('#preview').hidden = false;
    document.querySelector('#preview').scrollIntoView({ block: 'start' });
  });

  // Pont commun utilisé par l’import Word, également fourni par Jodit.
  window.plumeEditorBridge = {
    getContent: () => editor.innerHTML,
    setContent: html => { editor.innerHTML = cleanHtml(html); updateEditorSpacing(); },
    setConstraint: value => { const field = form.querySelector('#consigne'); if (field) field.value = value; },
    setImageCredit: value => { const field = form.querySelector('#image-credit'); if (field) field.value = value; },
    updateFont
  };

  window.addEventListener('beforeunload', event => {
    if (dirty) {
      event.preventDefault();
      event.returnValue = '';
    }
  });
}
