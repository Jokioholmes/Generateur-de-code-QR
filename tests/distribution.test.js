import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Git sous Windows convertit les fins de ligne en CRLF : on les normalise avant de comparer.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const workflow = read('.github/workflows/android.yml');

test('le site et le README utilisent l’URL de la Release configurée dans le workflow', () => {
  const tag = workflow.match(/^\s*TAG="([^"]+)"/m)?.[1];
  const assetName = workflow.match(/^\s*APK="release\/([^"]+)"/m)?.[1];
  assert.ok(tag, 'Le tag de Release doit être défini');
  assert.ok(assetName, 'Le nom de l’APK dans la Release doit être défini');
  const publicUrl = `https://github.com/Jokioholmes/Generateur-de-code-QR/releases/download/${tag}/${assetName}`;
  assert.ok(read('index.html').includes(`href="${publicUrl}"`));
  assert.ok(read('README.md').includes(`](${publicUrl})`));
  assert.match(workflow, /gh release create "\$TAG" "\$APK"/);
  assert.match(workflow, /gh release upload "\$TAG" "\$APK" --clobber/);
});

test('l’installation Android ne renvoie plus vers les artefacts Actions', () => {
  const readme = read('README.md');
  const section = readme
    .split('## Installer l’application Android\n')[1]
    ?.split('\n## En trois étapes')[0];

  assert.ok(section, 'La section d’installation Android doit exister');
  assert.ok(section.includes('releases/download/android-debug/qr-atelier-debug.apk'));
  assert.doesNotMatch(section, /Artifacts|actions\/runs|actions\/workflows/);
});

test('la Release publique est limitée à main et aux builds manuels', () => {
  assert.match(workflow, /needs: build/);
  assert.match(
    workflow,
    /if: github\.ref == 'refs\/heads\/main' \|\| github\.event_name == 'workflow_dispatch'/,
  );
  assert.match(workflow, /permissions:\n      actions: read\n      contents: write/);
});
