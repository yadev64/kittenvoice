import { KITTENTTS_URL } from '../config.js';

// How a reply reaches the voice, all on 127.0.0.1, as the kit's fan-in diagram card (assets/diagrams).
const DIAGRAM = {
  layout: 'fanin',
  alt: 'Claude Code through its Stop hook, OpenCode through its plugin and any script through the kittenvoice CLI send replies to KittenVoice on 127.0.0.1, which speaks them with KittenTTS on your CPU.',
  sources: [
    { label: 'Claude Code', icon: 'claude-code', sub: 'Stop hook' },
    { label: 'OpenCode', icon: 'opencode-icon', sub: 'Plugin' },
    { label: 'Any script', icon: 'ui:terminal', sub: 'kittenvoice say' },
  ],
  target: { label: 'KittenVoice', icon: 'ui:audio-lines', meta: '127.0.0.1' },
  then: { label: 'KittenTTS', icon: 'ui:cpu', meta: 'on your CPU' },
};

export default function Private() {
  return (
    <section className="section ground-surface kv-two kv-three" id="private" aria-labelledby="private-h">
      <div className="wrap grid">
        <div className="group">
          <div className="section-head">
            <h2 id="private-h">KittenVoice runs on your machine</h2>
          </div>
          <ul className="facts span-5 kv-r2">
            <li>
              <h3>Powered by KittenTTS, on your CPU</h3>
              <p>Behind the scenes, <a className="inline-link" href={KITTENTTS_URL}>KittenTTS</a> 2 nano, a voice model of about 50 MB, runs locally. No account and no API key.</p>
            </li>
            <li>
              <h3>Listens on 127.0.0.1 only</h3>
              <p>The local API refuses requests from browsers, so a web page cannot make it talk.</p>
            </li>
            <li>
              <h3>Works with your agents and scripts</h3>
              <p>Claude Code through a Stop hook, OpenCode through a plugin, anything else with <code>kittenvoice say "Build finished"</code>.</p>
            </li>
          </ul>
        </div>
        <div className="group">
          <div className="span-6 start-7 kv-r2 card card--open private-diagram">
            <div className="panel panel--top panel--wide">
              <div className="dg" data-diagram>
                <script type="application/json" dangerouslySetInnerHTML={{ __html: JSON.stringify(DIAGRAM) }} />
              </div>
            </div>
          </div>
          <p className="kv-r3 mem-line" data-moment="counter-rolls">
            Measured on macOS: about <b data-count>210</b>&nbsp;MB of memory while it waits, about <b data-count>400</b>&nbsp;MB
            while the voice engine is loaded, and the engine lets go after <b data-count>15</b>&nbsp;minutes without a reply.
          </p>
        </div>
      </div>
    </section>
  );
}
