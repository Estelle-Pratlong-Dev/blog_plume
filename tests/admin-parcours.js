// Lancer : node tests/admin-parcours.js (PHP et Chrome/Chromium requis).
// Serveur local, compte fictif et copie temporaire : aucune connexion à la production.
const fs = require('fs');
const os = require('os');
const path = require('path');
const net = require('net');
const { spawn, execFileSync } = require('child_process');
const { once } = require('events');
const project = path.resolve(__dirname, '..');
const php = process.env.PHP_BINARY || 'php';
const pause = delay => new Promise(resolve => setTimeout(resolve, delay));

function check(condition, message) {
  if (!condition) throw new Error(message);
}

async function until(operation, message) {
  for (let attempt = 0; attempt < 120; attempt++) {
    try {
      const value = await operation();
      if (value) return value;
    } catch (error) {
      if (attempt === 119) throw error;
    }
    await pause(100);
  }
  throw new Error(message);
}

async function portAvailable() {
  const server = net.createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

async function browserClient(address) {
  const socket = new WebSocket(address);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  let sequence = 0;
  const waiting = new Map();
  const errors = [];
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    if (message.id) {
      const request = waiting.get(message.id);
      waiting.delete(message.id);
      if (message.error) request.reject(new Error(message.error.message));
      else request.resolve(message.result);
    } else if (message.method === 'Runtime.exceptionThrown') {
      errors.push(message.params.exceptionDetails.text);
    }
  };
  const command = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++sequence;
    waiting.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async expression => {
    const result = await command('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  };
  await command('Runtime.enable');
  return { command, evaluate, errors, close: () => socket.close() };
}

async function stop(process) {
  if (!process || process.exitCode !== null) return;
  const exited = once(process, 'exit');
  process.kill();
  await Promise.race([exited, pause(3000)]);
}

(async () => {
  const chrome = [process.env.CHROME_BINARY, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/chromium', '/usr/bin/google-chrome'].find(file => file && fs.existsSync(file));
  check(chrome, 'Chrome/Chromium introuvable. Renseigner CHROME_BINARY.');
  const directory = execFileSync(php, [path.join(__dirname, 'verifier.php'), '--preparer-navigateur'], { encoding: 'utf8', cwd: project }).trim();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'plume-tests-chrome-'));
  let server;
  let browser;
  let client;
  const results = [];
  try {
    const port = await portAvailable();
    const origin = 'http://127.0.0.1:' + port;
    fs.writeFileSync(path.join(directory, 'config/site.php'), "<?php $config = require __DIR__ . '/site.example.php'; $config['public_url'] = '" + origin + "'; return $config;");
    server = spawn(php, ['-S', '127.0.0.1:' + port, '-t', directory, path.join(directory, 'router.php')], { cwd: directory, windowsHide: true, stdio: 'ignore' });
    await until(async () => (await fetch(origin + '/admin/connexion.php')).ok, 'Serveur PHP indisponible.');
    browser = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run', 'about:blank'], { windowsHide: true, stdio: 'ignore' });
    const debugPort = await until(() => {
      const file = path.join(profile, 'DevToolsActivePort');
      return fs.existsSync(file) && Number(fs.readFileSync(file, 'utf8').split('\n')[0]);
    }, 'Navigateur indisponible.');
    const targets = async () => (await fetch('http://127.0.0.1:' + debugPort + '/json')).json();
    client = await browserClient((await targets()).find(target => target.type === 'page').webSocketDebuggerUrl);
    const { command, evaluate } = client;
    async function navigate(url) {
      await command('Page.navigate', { url: origin + url });
      await until(() => evaluate('document.readyState === "complete" && location.href === ' + JSON.stringify(origin + url)), 'Chargement : ' + url);
    }

    // Authentification réelle sur le seul compte artificiel de la copie temporaire.
    await navigate('/admin/connexion.php');
    await evaluate(`(() => {
      document.querySelector('#identifiant').value = 'admin';
      document.querySelector('#mot-de-passe').value = 'mot-de-passe-de-test-uniquement';
      document.querySelector('button[type=submit]').click();
    })()`);
    await until(() => evaluate('location.pathname === "/admin/index.php" && document.readyState === "complete"'), 'Connexion de test échouée.');

    async function preview(view) {
      const before = new Set((await targets()).map(target => target.id));
      await evaluate('document.querySelector(\'[data-monthly-preview="' + view + '"]\').click()');
      let target;
      try {
        target = await until(async () => (await targets()).find(item => item.type === 'page' && !before.has(item.id) && item.url.startsWith('blob:')), 'Aperçu complet absent : ' + view);
      } catch (error) {
        throw new Error(error.message + ' / ' + await evaluate('document.querySelector("#import-status")?.textContent'));
      }
      const popup = await browserClient(target.webSocketDebuggerUrl);
      try {
        await until(() => popup.evaluate('document.readyState === "complete" && Boolean(document.querySelector(".site-header"))'), 'Aperçu incomplet.');
        const result = await popup.evaluate(`({
          warning: /Warning:|Fatal error:/.test(document.body.textContent),
          noindex: document.querySelector('meta[name=robots]')?.content.includes('noindex'),
          content: document.body.textContent.includes(${JSON.stringify(view === 'accueil' ? 'Accueil inchangé' : 'Corps importé')}),
          image: ${view === 'page' ? '[...document.images].some(image => image.alt === "Illustration de test" && image.naturalWidth === 1)' : 'true'}
        })`);
        check(!result.warning && result.noindex && result.content && result.image, 'Rendu incorrect : ' + JSON.stringify(result));
        await popup.command('Page.close');
      } finally {
        popup.close();
      }
    }

    // Cinq rubriques sous Jodit, puis le même parcours mensuel sous le secours.
    for (const mode of ['jodit', 'classique']) {
      for (const category of mode === 'jodit' ? ['microfictions', 'nouvelles', 'romans', 'avent', 'ephemere'] : ['ephemere']) {
        const query = '/admin/editer.php?rubrique=' + category + (mode === 'classique' ? '&editeur=classique' : '');
        await navigate(query);
        await until(() => evaluate('Boolean(window.plumeEditorBridge?.setContent)'), 'Éditeur indisponible.');
        await evaluate(`(() => {
          window.confirm = () => true;
          window.prompt = () => 'Illustration de test';
          document.querySelector('#titre').value = 'Essai navigateur';
          const month = document.querySelector('#mois-invite');
          if (month) month.value = ${JSON.stringify(mode === 'jodit' ? '2099-12' : '2099-11')};
          const date = document.querySelector('#date-publication');
          if (date) date.value = '2099-12-01';
          const year = document.querySelector('#annee-avent');
          if (year) {
            year.value = '2099';
            year.dispatchEvent(new Event('input'));
            document.querySelector('#jour').value = '1';
          }
          if (document.querySelector('#accueil-texte')) {
            if (window.plumeJoditEditors) plumeJoditEditors[1].value = '<p>Accueil inchangé</p>';
            else {
              const home = document.querySelector('#accueil-editeur');
              home.innerHTML = '<p>Accueil inchangé</p>';
              home.dispatchEvent(new Event('input', { bubbles: true }));
            }
          }
        })()`);
        const document = await command('DOM.getDocument');
        const input = await command('DOM.querySelector', { nodeId: document.root.nodeId, selector: '#document' });
        await command('DOM.setFileInputFiles', { nodeId: input.nodeId, files: [path.join(directory, 'fixture.docx')] });
        await evaluate('document.querySelector("#importer-document").click()');
        await until(() => evaluate('document.querySelector("#import-status").textContent.includes("importé.")'), 'Import Word échoué.');
        check(await evaluate('window.plumeEditorBridge.getContent().includes("Corps importé")'), 'Corps importé absent.');
        await evaluate(`(() => {
          if (document.querySelector('#consigne')) plumeEditorBridge.setConstraint('<p>Contrainte de test</p>');
          const alt = document.querySelector('#image-description');
          if (alt) alt.value = 'Illustration de test';
        })()`);
        if (category === 'ephemere') {
          await until(() => evaluate('Boolean(document.querySelector("img[data-inline-image]")?.naturalWidth)'), 'Image du DOCX absente dans l’éditeur.');
          check(await evaluate('plumeEditorBridge.getPreviewContent().accueil_texte.includes("Accueil inchangé")'), 'L’import a modifié la présentation d’accueil.');
          await preview('accueil');
          await preview('page');
        }
        await evaluate('document.querySelector("#edition button[type=submit]").click()');
        await until(() => evaluate('location.search.includes("enregistre=1") && Boolean(document.querySelector(".save-status"))'), 'Sauvegarde échouée : ' + category + '/' + mode);
        await until(() => evaluate('Boolean(window.plumeEditorBridge?.getContent().includes("Corps importé"))'), 'Texte perdu après sauvegarde.');
        if (category === 'ephemere') {
          await until(() => evaluate('Boolean(document.querySelector("img[data-inline-image]")?.naturalWidth)'), 'Image perdue après sauvegarde.');
        }
        results.push({ rubrique: category, editeur: mode, importWord: true, enregistrement: true, apercus: category === 'ephemere' ? 2 : 0 });
      }
    }
    // Chaque page réellement modifiée doit rendre ses métadonnées sans avertissement PHP.
    const publicPages = ['/', '/pages/microfictions.php', '/pages/nouvelles.php', '/pages/romans.php', '/pages/lire-ou-relire.php', '/pages/ephemere.php', '/pages/contact.php', '/pages/obligatoires/mentions-legales.php', '/pages/obligatoires/confidentialite.php', '/pages/obligatoires/404.php', '/pages/indisponible.php'];
    const rendering = await evaluate('(async () => { const results = []; for (const url of ' + JSON.stringify(publicPages) + ') { const response = await fetch(url); const html = await response.text(); const page = new DOMParser().parseFromString(html, "text/html"); results.push({ url, warning: /Warning:|Fatal error:/.test(html), titles: page.querySelectorAll("title").length, robots: page.querySelector("meta[name=robots]")?.content }); } return results; })()');
    check(rendering.every(page => !page.warning && page.titles === 1 && page.robots.includes('noindex')), 'Erreur de rendu ou métadonnées : ' + JSON.stringify(rendering));
    const protections = await evaluate(`(async () => {
      const statuses = [];
      for (const url of ['/admin/importer.php', '/admin/previsualiser-mensuel.php']) {
        statuses.push((await fetch(url, { method: 'POST', body: new FormData() })).status);
      }
      return statuses;
    })()`);
    check(protections.every(status => status === 403), 'Jeton CSRF manquant accepté.');
    check(client.errors.length === 0, 'Exception JavaScript : ' + client.errors.join(', '));
    console.log(JSON.stringify({ parcours: results, pagesVerifiees: rendering.length, csrf: 'refus confirmé', erreursJavaScript: 0 }, null, 2));
  } finally {
    client?.close();
    await stop(browser);
    await stop(server);
    execFileSync(php, [path.join(__dirname, 'verifier.php'), '--nettoyer', directory], { cwd: project });
    // Le profil éphémère ne contient que les visites et le compte de test.
    if (path.dirname(profile) === os.tmpdir() && path.basename(profile).startsWith('plume-tests-chrome-')) {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
    }
  }
})().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
