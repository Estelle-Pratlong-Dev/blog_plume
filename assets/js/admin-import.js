// Import Word partagé par Jodit et l’éditeur de secours.
if (fileInput && form) {
    const fontField = form.querySelector('#police');
    // L’original DOCX reste temporaire ; seul le contenu filtré rejoint l’éditeur.
    const importButton = document.querySelector('#importer-document');
    const importNotice = document.querySelector('#import-success');
    let importNoticeTimer;

    async function importDocument(file) {
      if (importButton.disabled) return;
      if (!file || !file.name.toLowerCase().endsWith('.docx') || file.size > 15 * 1024 * 1024) {
        window.clearTimeout(importNoticeTimer);
        importNotice.hidden = true;
        status.classList.add('import-problem');
        status.setAttribute('role', 'alert');
        status.textContent = file?.size > 15 * 1024 * 1024
          ? 'Le document Word est trop lourd. La limite est de 15 Mo. Réduisez la taille des images dans Word avant de réessayer.'
          : 'Format refusé. Sélectionnez un document Word .docx. Les fichiers .doc et PDF ne sont pas acceptés.';
        status.scrollIntoView({ block: 'center' });
        return;
      }
      const constraint = form.querySelector('#consigne');
      const imageInput = form.querySelector('#image');
      if ((window.plumeEditorBridge?.getContent().replace(/<[^>]*>/g, '').trim() || titleInput.value.trim() || constraint?.value.trim() || imageInput?.files.length)
        && !window.confirm('Importer le document Word et remplacer les champs qu’il renseigne ?')) {
        return;
      }
      window.clearTimeout(importNoticeTimer);
      importNotice.hidden = true;
      status.classList.remove('import-problem');
      status.setAttribute('role', 'status');
      importButton.disabled = true;
      status.textContent = `Lecture de « ${file.name} »…`;
      const data = new FormData();
      data.append('document', file);
      data.append('categorie', form.elements.categorie.value);
      data.append('csrf', form.elements.csrf.value);
      try {
        const response = await fetch(form.dataset.importUrl, { method: 'POST', body: data, credentials: 'same-origin', headers: { 'X-CSRF-Token': form.elements.csrf.value } });
        if (response.status === 413) {
          throw new Error('Le serveur refuse ce fichier car il est trop lourd. Réduisez sa taille ou faites vérifier la limite de dépôt de l’hébergement.');
        }
        if (response.status === 401 || response.status === 403) {
          throw new Error('Votre session a expiré. Enregistrez le texte déjà saisi puis reconnectez-vous.');
        }
        if (!response.headers.get('Content-Type')?.includes('application/json')) {
          throw new Error('La session a expiré ou le fichier est trop volumineux. Enregistrez votre texte puis reconnectez-vous.');
        }
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.erreur || 'Le document n’a pas pu être lu.');
        }
        const monthly = form.elements.categorie.value === 'ephemere';
        if (monthly && window.plumeEditorBridge.setMonthlyDocument) {
          await window.plumeEditorBridge.setMonthlyDocument(result.html, result.image, result.titre);
        } else {
          window.plumeEditorBridge.setContent(result.html);
        }
        if (fontField) fontField.value = 'defaut';
        window.plumeEditorBridge.updateFont?.();
        if (result.titre) titleInput.value = result.titre;
        if (constraint && result.contrainte) window.plumeEditorBridge.setConstraint(result.contrainte);
        if (result.image && !monthly) {
          try {
            const bytes = Uint8Array.from(atob(result.image.base64), char => char.charCodeAt(0));
            const transfer = new DataTransfer();
            transfer.items.add(new File([bytes], result.image.nom, { type: result.image.mime }));
            imageInput.files = transfer.files;
            const removeImage = form.querySelector('[name="retirer_image"]');
            if (removeImage) removeImage.checked = false;
            form.querySelector('#image-description').value = '';
            window.plumeEditorBridge.setImageCredit('');
            imageInput.dispatchEvent(new Event('change'));
          } catch {
            result.avertissements.push('Ajoutez l’image manuellement dans ce navigateur.');
          }
        }
        dirty = true;
        savedRange = null;
        importNotice.hidden = result.avertissements.length > 0;
        if (result.avertissements.length > 0) {
          status.classList.add('import-problem');
          status.setAttribute('role', 'alert');
          status.scrollIntoView({ block: 'center' });
        }
        importNoticeTimer = window.setTimeout(() => {
          importNotice.hidden = true;
        }, 6500);
        status.textContent = `« ${file.name} » importé. Vérifiez les champs avant d’enregistrer. ${result.avertissements.join(' ')}`;
      } catch (error) {
        status.classList.add('import-problem');
        status.setAttribute('role', 'alert');
        status.textContent = error.message;
        status.scrollIntoView({ block: 'center' });
      } finally {
        importButton.disabled = false;
      }
    }
    importButton.addEventListener('click', () => importDocument(fileInput.files[0]));
    const dropZone = document.querySelector('#docx-drop');
    // Autoriser le dépôt sur toute la zone Word, y compris par-dessus le sélecteur de fichier.
    dropZone.addEventListener('dragover', event => {
      event.preventDefault();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = importButton.disabled ? 'none' : 'copy';
      }
      dropZone.classList.toggle('is-dragging', !importButton.disabled);
    }, true);
    dropZone.addEventListener('dragleave', event => {
      if (!(event.relatedTarget instanceof Node) || !dropZone.contains(event.relatedTarget)) {
        dropZone.classList.remove('is-dragging');
      }
    });
    dropZone.addEventListener('drop', event => {
      event.preventDefault();
      dropZone.classList.remove('is-dragging');
      if (importButton.disabled) return;

      const files = event.dataTransfer?.files;
      if (!files?.length) {
        status.textContent = 'Aucun fichier reçu. Déposez un DOCX depuis votre explorateur de fichiers ou sélectionnez-le avec le bouton.';
        return;
      }
      if (files.length !== 1) {
        status.textContent = 'Déposez un seul fichier Word à la fois.';
        return;
      }
      importDocument(files[0]);
    }, true);
  }
