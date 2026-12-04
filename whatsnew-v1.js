/* "What's new" pop-up. The same file is used by Starlit Coach and Starlit Living.
   It reads whatsnew.json from the site, and if there is a release the person hasn't seen yet it shows
   a pop-up: when the app is opened, when they come back to it, and every few minutes while it is open.
   To announce something: add a release at the TOP of whatsnew.json with a new id. */
(() => {
  'use strict';
  const KEY = 'wn_seen:' + location.pathname.replace(/[^/]*$/, '');
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const onboarded = () => ['sc_path', 'sl_path'].some(k => { try { return JSON.parse(localStorage.getItem(k) || '{}').onboarded; } catch (e) { return false; } });
  const first = !get(KEY) && !onboarded();         // brand-new person: they get the welcome, not "what's new"
  let showing = false, fromStart = true;

  function css() {
    if (document.getElementById('wn-css')) return;
    const s = document.createElement('style'); s.id = 'wn-css';
    s.textContent = `
    #wn { position: fixed; inset: 0; z-index: 99999; display: flex; align-items: center; justify-content: center; padding: 22px; background: rgba(0, 8, 12, .72); backdrop-filter: blur(4px); animation: wnIn .35s ease; }
    @keyframes wnIn { from { opacity: 0; } to { opacity: 1; } }
    #wn .box { width: 100%; max-width: 380px; max-height: 82vh; overflow: auto; border-radius: 22px; padding: 22px 20px 18px; color: #fff; text-align: left;
      background: linear-gradient(180deg, var(--card-top, #1a2c3a), var(--card-bot, #0b1620)), #0b1620; border: 1.5px solid rgba(255, 205, 100, .75);
      box-shadow: 0 0 34px rgba(255, 190, 80, .28), 0 18px 50px rgba(0, 0, 0, .6); animation: wnUp .4s cubic-bezier(.2, .9, .3, 1.1); }
    @keyframes wnUp { from { transform: translateY(24px) scale(.96); opacity: 0; } to { transform: none; opacity: 1; } }
    #wn .tag { display: inline-block; font-size: .72rem; letter-spacing: .14em; text-transform: uppercase; font-weight: 700; color: #1b1000; background: linear-gradient(135deg, #fff1c9, #ffc247); padding: 4px 10px; border-radius: 99px; }
    #wn h2 { margin: 10px 0 4px; font-size: 1.35rem; color: #ffe6a8; }
    #wn .date { font-size: .8rem; opacity: .75; margin-bottom: 10px; }
    #wn .it { display: flex; gap: 12px; padding: 11px 0; border-top: 1px solid rgba(255, 205, 100, .25); }
    #wn .it .ic { font-size: 1.5rem; line-height: 1.2; }
    #wn .it b { display: block; margin-bottom: 2px; }
    #wn .it span { font-size: .93rem; line-height: 1.4; opacity: .95; }
    #wn .rel + .rel { margin-top: 12px; padding-top: 4px; border-top: 2px solid rgba(255, 205, 100, .35); }
    #wn button { width: 100%; margin-top: 14px; padding: 14px; border: 0; border-radius: 14px; font: inherit; font-weight: 700; font-size: 1rem; color: #fff; cursor: pointer;
      background: linear-gradient(180deg, #ffa24a, #ee7a1c); box-shadow: 0 6px 16px rgba(238, 122, 28, .45); }
    #wn button.ghost { margin-top: 8px; background: none; box-shadow: none; border: 1px solid rgba(255, 205, 100, .55); color: #ffe6a8; font-weight: 600; }`;
    document.head.appendChild(s);
  }
  const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };

  function show(list, id, midSession) {
    showing = true; css();
    const o = el('div'); o.id = 'wn'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true');
    const box = el('div', 'box'); o.appendChild(box);
    box.appendChild(el('span', 'tag', list.length > 1 ? "What's new" : 'New'));
    list.forEach(r => {
      const rel = el('div', 'rel');
      rel.appendChild(el('h2', '', r.title || "What's new"));
      if (r.date) rel.appendChild(el('div', 'date', r.date));
      if (r.text) rel.appendChild(el('div', 'it')).appendChild(el('span', '', r.text));
      (r.items || []).forEach(i => {
        const row = el('div', 'it'); row.appendChild(el('div', 'ic', i.icon || '✨'));
        const w = el('div'); w.appendChild(el('b', '', i.title || '')); w.appendChild(el('span', '', i.text || '')); row.appendChild(w); rel.appendChild(row);
      });
      box.appendChild(rel);
    });
    const done = el('button', '', 'Got it'); const close = () => { set(KEY, id); o.remove(); showing = false; };
    done.onclick = close; box.appendChild(done);
    if (midSession) {                                  // the app was already open when this went live: offer to load the new version
      const r = el('button', 'ghost', 'Refresh to get it now'); r.onclick = () => { set(KEY, id); location.reload(); }; box.appendChild(r);
    }
    document.body.appendChild(o);
  }

  async function check() {
    if (showing) return;
    let data; try { const r = await fetch('whatsnew.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; data = await r.json(); } catch (e) { return; }
    const rels = (data.releases || []).filter(r => r && r.id); if (!rels.length) return;
    const seen = get(KEY);
    if (first && !seen) { set(KEY, rels[0].id); return; }       // new person: start them off up to date
    if (seen === rels[0].id) return;
    const at = rels.findIndex(r => r.id === seen);
    const unseen = (at === -1 ? [rels[0]] : rels.slice(0, at)).slice(0, 3);
    const midSession = !fromStart;
    // wait until the opening splash and any other pop-up has gone
    let tries = 0; const wait = () => {
      const busy = document.body.classList.contains('splashing') || document.getElementById('splash') || document.querySelector('#popup.open, #sheet.open');
      if (!busy || ++tries > 60) show(unseen, rels[0].id, midSession); else setTimeout(wait, 500);
    }; wait();
  }

  const start = () => { check().then(() => { fromStart = false; }); };
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { fromStart = false; check(); } });
  setInterval(() => { if (document.visibilityState === 'visible') { fromStart = false; check(); } }, 5 * 60 * 1000);
})();
