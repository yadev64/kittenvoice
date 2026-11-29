# KittenVoice website

Marketing site for KittenVoice (React + Vite). The characters are the app's real avatar code, vendored into
`src/kv/` by `npm run sync`; voice clips in `public/voices/` were generated with KittenTTS (kitten-tts-2-nano).

```sh
npm install
npm run dev      # http://localhost:5173
npm run build    # -> dist/
```

**Vercel:** set the project's root directory to `website/`, build command `npm run build`, output `dist`.

**Before launch:** set `BUY_ME_A_COFFEE_URL` in `src/config.js` to your Buy Me a Coffee page, and add a canonical
URL once a domain exists. Design system: `../DESIGN.md`.
