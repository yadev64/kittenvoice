// Each character's own voice (chosen by measured pitch/expressiveness of the KittenTTS 2 English voices) and the
// line it says when you pick it. Shared by the main process (applies the voice) and the renderer.
export const CHARACTER_VOICES = {
  kitten: { voice: 'Serena', language: 'en', intro: "Hi! I'm Kitten. I'll keep you company while you code." }, // brightest, most playful female
  owl: { voice: 'Edith', language: 'en', intro: "Hello. I'm Owl. I'll keep watch over your sessions tonight." }, // lower, expressive female
  dog: { voice: 'Danny', language: 'en', intro: "Hey hey! I'm Dog. Let's ship something great together!" }, // bright, lively male
  buddy: { voice: 'Grace', language: 'en', intro: "Hi there! I'm Buddy, your coding sidekick." }, // youthful female
  robot: { voice: 'Max', language: 'en', intro: 'Greetings. Robot online. Awaiting your agents.' }, // flattest, most even male
  orb: { voice: 'Otis', language: 'en', intro: 'Good evening. All systems online.' }, // deepest male
};

/**
 * Settings patch to apply when the avatar changes: the character's voice, unless the same patch already chose one.
 * Returns {} when nothing should change.
 */
export function voiceFor(patch, current) {
  if (!patch || !('avatar' in patch) || patch.avatar === current?.avatar) return {};
  if ('voice' in patch) return {};
  const c = CHARACTER_VOICES[patch.avatar];
  return c ? { voice: c.voice, language: c.language } : {};
}
