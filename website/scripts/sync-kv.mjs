// Copies the app's real avatar + pet code into src/kv so the site renders the same characters as the app.
// Run after changing characters in the app: `npm run sync` (the copy is committed so Vercel builds standalone).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, '../../app');
const out = path.resolve(here, '../src/kv');
fs.rmSync(out, { recursive: true, force: true });
const copy = (from, to) => fs.cpSync(path.join(app, from), path.join(out, to), { recursive: true, filter: (f) => !f.endsWith('preview.html') });
copy('renderer/avatars', 'avatars');
copy('shared/pet-brain.js', 'pet-brain.js');
copy('shared/characters.js', 'characters.js');
// pet-brain/rig paths are self-contained; avatars import '../rig.js' etc. within the folder.
console.log('synced app avatars into', out);
