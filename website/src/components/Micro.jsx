import { dropPet, set, useStore } from '../lib/store.js';
import { byId } from '../lib/avatar.js';

export default function Micro() {
  const { pet, cast } = useStore();
  const name = byId(cast).name;
  return (
    <section className="section" id="micro" aria-labelledby="micro-h">
      <div className="wrap">
        <div className="section-head">
          <h2 id="micro-h">Micro mode turns the character into a taskbar pet</h2>
        </div>
        <div className="grid micro-intro">
          <p className="t-lead span-6">
            It notices your pointer, chases it and pounces. Pick it up and throw it: it falls, bounces and dusts itself off. When an
            agent speaks, it stops and talks in a speech bubble. Double-click it to bring back the full widget.
          </p>
          <div className="span-6 start-7 micro-try desk-only">
            <p className="micro-note">
              {pet === 'hidden' ? 'The pet is put away.' : `The ${name} at the bottom of this window runs the same code. Drag it.`}
            </p>
            <div className="btn-row">
              <button type="button" className="btn btn--secondary" onClick={() => (pet === 'hidden' ? dropPet() : set({ pet: 'hidden' }))}>
                {pet === 'hidden' ? 'Drop the pet here' : 'Hide the pet'}
              </button>
            </div>
          </div>
        </div>
        <div className="frame fill micro-frame" style={{ '--g1': '#bfe7ff', '--g2': '#fff1c7' }}>
          <img loading="lazy"
            className="micro-shot"
            srcSet="/shots/widget-micro-dog-sm.webp 520w, /shots/widget-micro-dog.webp 1040w"
            sizes="(max-width: 639px) 300px, 720px"
            src="/shots/widget-micro-dog.webp"
           
            decoding="async"
            width="520"
            height="130"
            alt="Pumi the Dog standing on the taskbar edge with a speech bubble: Claude Code · kittenvoice, Done. I refactored the session queue"
          />
          <span className="micro-bar" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
