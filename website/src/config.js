// Site-wide links and the one install prompt, in one place.

export const GITHUB_URL = 'https://github.com/yadev64/kittenvoice';

// OWNER: replace this with your own Buy Me a Coffee page (https://www.buymeacoffee.com/<your-handle>).
// Until then the button opens the Buy Me a Coffee home page so it still lands somewhere real.
export const BUY_ME_A_COFFEE_URL = 'https://www.buymeacoffee.com';

export const INSTALL_PROMPT = 'Install KittenVoice from https://github.com/yadev64/kittenvoice — follow its AGENTS.md';

export const CLONE_UNIX = `git clone https://github.com/yadev64/kittenvoice ~/.kittenvoice-app
cd ~/.kittenvoice-app
sh scripts/install.sh`;

export const CLONE_WINDOWS = `git clone https://github.com/yadev64/kittenvoice $HOME\\.kittenvoice-app
cd $HOME\\.kittenvoice-app
powershell -ExecutionPolicy Bypass -File scripts\\install.ps1`;

export const KITTENTTS_URL = 'https://github.com/KittenML/KittenTTS';
export const KITTENTTS2_LICENSE_URL = 'https://huggingface.co/KittenML/kitten-tts-2/blob/main/LICENSE.md';
