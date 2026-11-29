# KittenVoice website

Marketing site for KittenVoice (React + Vite). The characters are the app's real avatar code, vendored into
`src/kv/` by `npm run sync`; voice clips in `public/voices/` were generated with KittenTTS (kitten-tts-2-nano).

```sh
npm install
npm run dev      # http://localhost:5173
npm run build    # -> dist/
```

**Performance:** the design kit in `public/assets` is generic, so `vite.config.js` strips its unused CSS (PurgeCSS
against the built HTML and scripts) and merges the seven kit stylesheets into one minified file at build time.
Character stills, the cast lineup and the diagram library load only when they come near the screen; a voice clip
starts downloading when a finger or pointer lands on its play control. Dev (`npm run dev`) serves the kit as is.

**Vercel:** set the project's root directory to `website/`, build command `npm run build`, output `dist`.

**Before launch:** set `BUY_ME_A_COFFEE_URL` in `src/config.js` to your Buy Me a Coffee page, and add a canonical
URL once a domain exists. Design system: `../DESIGN.md`.
