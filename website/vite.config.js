import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { transform } from 'esbuild';
import { PurgeCSS } from 'purgecss';

/**
 * The design kit's stylesheets (public/assets) are written for every kind of page, so this one uses about a fifth
 * of them. After the build, the kit <link>s in dist/index.html become one stylesheet: the rules no built file can
 * use are dropped (every class, id and attribute named in the HTML, the app bundle or the kit's own scripts is
 * kept), and the rest is minified. One request instead of seven, ~300 KB down to a fraction. Dev is untouched.
 */
function kitCss() {
  let outDir = 'dist';
  return {
    name: 'kv-kit-css',
    apply: 'build',
    configResolved(c) {
      outDir = c.build.outDir;
    },
    async closeBundle() {
      const htmlPath = path.join(outDir, 'index.html');
      let html = fs.readFileSync(htmlPath, 'utf8');
      const links = [...html.matchAll(/<link rel="stylesheet" href="(\/assets\/[^"]+\.css)">\n?/g)];
      if (!links.length) return;
      const css = links.map(([, href]) => fs.readFileSync(path.join(outDir, href), 'utf8')).join('\n');
      const files = (dir, ext) =>
        fs.readdirSync(dir, { recursive: true }).filter((f) => f.endsWith(ext)).map((f) => path.join(dir, f));
      const [{ css: kept }] = await new PurgeCSS().purge({
        content: [htmlPath, ...files(path.join(outDir, '_app'), '.js'), ...files(path.join(outDir, 'assets'), '.js'), ...files(path.join(outDir, 'assets'), '.html')],
        css: [{ raw: css }],
        keyframes: false,
        fontFace: false,
        variables: false,
        // states the kit and the app switch on at run time
        safelist: { greedy: [/^is-/, /^has-/, /^m-/, /^mo-/, /^no-/, /^js-/, /^dg/, /^ground-/, /^btn--/, /^err-/], standard: ['open', 'go', 'on', 'hidden'] },
      });
      const { code } = await transform(kept, { loader: 'css', minify: true, target: ['chrome100', 'safari15', 'firefox100'] });
      const name = `_app/kit-${createHash('sha256').update(code).digest('hex').slice(0, 8)}.css`;
      fs.writeFileSync(path.join(outDir, name), code);
      const first = links[0][0];
      html = links.reduce((h, [tag]) => h.replace(tag, tag === first ? `<link rel="stylesheet" href="/${name}">\n` : ''), html);
      fs.writeFileSync(htmlPath, html);
      console.log(`kit css: ${links.length} files, ${(css.length / 1024).toFixed(0)} KB -> ${name} ${(code.length / 1024).toFixed(0)} KB`);
    },
  };
}

// The design kit lives in public/assets (plain files the page loads as they are), so the
// bundle goes to /_app to keep the two apart.
export default defineConfig({
  plugins: [react(), kitCss()],
  build: {
    assetsDir: '_app',
    chunkSizeWarningLimit: 900,
  },
});
