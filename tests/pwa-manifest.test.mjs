import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { discoverPluginIds, pluginsRoot, readManifest } from '../scripts/lib.mjs';

const origin = 'http://127.0.0.1:9002';

for (const id of await discoverPluginIds()) {
  const plugin = await readManifest(id);
  if (!plugin.control) continue;
  const root = path.join(pluginsRoot, id, plugin.public);
  const html = await readFile(path.join(root, plugin.control.path), 'utf8');
  if (!html.includes('manifest.webmanifest')) continue;

  test(`${id} installs as a separate web app on the shared GMIB origin`, async () => {
    const manifest = JSON.parse(await readFile(path.join(root, 'manifest.webmanifest'), 'utf8'));
    const base = new URL(`/plugins/${id}/`, origin);
    const start = new URL(manifest.start_url, base);
    assert.equal(start.href, new URL(plugin.control.path, base).href);
    assert.equal(new URL(manifest.scope, base).href, base.href);
    // Unlike start_url, id resolves against the origin, without the manifest directory.
    const appId = new URL(manifest.id, start.origin);
    appId.hash = '';
    assert.equal(appId.href, start.href);
  });
}
