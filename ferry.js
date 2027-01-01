'use strict';
/**
 * Takes the heroes along when the game moves to an address of its own. A browser keeps them per address, and once
 * the game page has another address, its old one only points to the new one: no page opens there any more that could
 * read them. So the page leaves this worker in the browser while the old address still works. Nothing changes until
 * the old address answers with "moved to …". Then the worker opens a small page there, which packs the heroes into the
 * link to the new address, behind the "#", where no server sees them. The game unpacks them (Web/game.js).
 */
addEventListener('install', () => skipWaiting());
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => { if (e.request.mode === 'navigate' && e.request.method === 'GET') e.respondWith(open_(e.request)); });

async function open_(request) {
  const answer = await fetch(request); if (answer.type !== 'opaqueredirect') return answer;
  let to; try { to = new URL((await fetch(request.url.split('#')[0], {credentials: 'omit', cache: 'no-store'})).url); } catch { return answer; } // where to? If that cannot be told yet, the heroes stay and wait
  if (to.origin === location.origin || to.protocol !== 'https:') return answer;
  return new Response(`<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>MathMagic</title>
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:16px;padding:24px;box-sizing:border-box;background:#241d4d;color:#fff;font:20px/1.4 system-ui,sans-serif;text-align:center}a{color:#ffd75a}</style>
<p id="say">MathMagic has moved. Your heroes are packing.</p><p><a id="go"></a></p><script>(${pack})(${JSON.stringify(to.href)})</script>`, {headers: {'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store'}});
}

/** Runs in that small page, and not here. */
async function pack(to) {
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, MOVED = 'mathmagic.moved', asked = location.hash === '#bring';
  let link = to + (asked ? '#nobody' : location.hash);
  try {
    const keys = Object.keys(localStorage), moved = get(MOVED) || {}, all = {}, deeds = {};
    for (const k of keys) { const m = /^mathmagic\.(sailed|sat|falsum|camp|lock\..+|sea\..+)$/.exec(k); if (m) deeds[m[1]] = get(k); } // older versions kept these for the whole browser
    for (const k of keys) { const own = k.startsWith('mathmagic.hero.'); if (!own && k !== 'mathmagic.save') continue; const h = get(k), id = own ? k.slice(15) : String(h?.id || 'save'); if (h && (h.at || 0) >= (all[id]?.at || 0)) all[id] = {...h, id}; }
    const heroes = Object.values(all).filter(h => !h.gone && h.text && (asked || (h.at || 0) > (moved[h.id] ?? -1))).sort((a, b) => b.at - a.at); for (const h of heroes) h.deeds ||= deeds;
    const squeeze = async () => {
      let bytes = new TextEncoder().encode(JSON.stringify({game: 'MathMagic', heroes})), sign = 't';
      if (self.CompressionStream) { bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()); sign = 'z'; }
      let s = ''; for (const b of bytes) s += String.fromCharCode(b); return sign + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    };
    if (heroes.length) {
      let text = await squeeze(); while (text.length > 1e6 && heroes.length > 1) { heroes.pop(); text = await squeeze(); } // the others come next time
      let tongue = ''; try { tongue = localStorage.getItem('mathmagic.language') || ''; } catch { /* then as the browser speaks */ } if (/^#(en|pt)$/.test(location.hash)) tongue = location.hash.slice(1);
      if (tongue === 'pt') { document.documentElement.lang = 'pt-BR'; document.getElementById('say').textContent = 'O MathMagic mudou de endereço. Seus heróis estão fazendo as malas.'; }
      link = to + '#' + (/^(en|pt)$/.test(tongue) ? tongue : 'en') + '&heroes=' + text; for (const h of heroes) moved[h.id] = h.at || 0; localStorage.setItem(MOVED, JSON.stringify(moved));
    }
  } catch { /* the way to the game stays open */ }
  const a = document.getElementById('go'); a.href = link; a.textContent = new URL(to).host; location.replace(link);
}
