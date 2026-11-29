import { useRef, useState } from 'react';
import Widget, { PlayCard, useFit } from './Widget.jsx';

const PARTS = [
  {
    key: 'labels',
    title: 'Labels every session',
    body: 'A coloured dot and a label such as Claude Code · kittenvoice. Two sessions finishing at once queue instead of talking over each other.',
  },
  {
    key: 'captions',
    title: 'Types the reply as it speaks',
    body: 'Prose only: code blocks, tables, links and file paths are left out of both the voice and the caption.',
  },
  {
    key: 'history',
    title: 'Keeps the last replies',
    body: 'Each line keeps its session colour and how long ago it was said.',
  },
  {
    key: 'stop',
    title: 'Stops when you type',
    body: 'Your next prompt silences that session. Muted, the captions and lip-sync keep going.',
  },
];

const OWL_HISTORY = [
  { label: 'api-server', color: 'hsl(28 90% 58%)', text: 'All 31 tests pass.', when: '2m' },
  { label: 'web-app', color: 'hsl(205 85% 58%)', text: 'CI is green.', when: '10m' },
];

export default function Normal() {
  const [on, setOn] = useState('labels');
  const fitRef = useRef(null);
  useFit(fitRef, { extraW: 236, extraH: 72, room: 16 });
  return (
    <section className="section g2m kv-two" id="normal" aria-labelledby="normal-h">
      <div className="wrap grid">
        <div className="group">
          <div className="section-head">
            <h2 id="normal-h">Normal mode shows which agent is talking</h2>
          </div>
          <ul className="tour span-5 kv-r2" aria-label="Parts of the Normal panel">
            {PARTS.map((p) => (
              <li key={p.key}>
                <button
                  type="button"
                  className="tour__row"
                  aria-pressed={on === p.key}
                  onMouseEnter={() => setOn(p.key)}
                  onFocus={() => setOn(p.key)}
                  onClick={() => setOn(p.key)}
                >
                  <span className="tour__title">{p.title}</span>
                  <span className="tour__body">{p.body}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="group">
          <div className="frame frame--fill span-6 start-7 kv-r2 normal-frame">
            <div className="normal-fit ui-app" ref={fitRef}>
              <Widget id="owl" session="Claude Code · kittenvoice" history={OWL_HISTORY} lit={on} />
              <PlayCard id="owl" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
