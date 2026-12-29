/* How people play (Paul, 27 Dec): Vercel Web Analytics, no cookies and nothing personal. One event the first time each thing happens in a visit, with the minutes played so far.
   Paul's own plays are left out: opening the game once with ?me on a device marks that browser (?me=off undoes it), and using any test cheat marks it too.
   Numbered steps are the main road through the game in order; the rest say Side, so the list in Vercel reads as a funnel.
   add(name, test) registers a milestone; tick() is called once a second by the game. */
const KEY = 'pl-me'; let me = false; try { me = localStorage.getItem(KEY) === '1'; } catch (e) {}
const live = /(^|\.)vercel\.app$/.test(location.hostname) || /[?&]tracktest\b/.test(location.search), sent = new Set(), log = []; let list = [], t0 = 0, active = 0, last = 'Opened the page', left = false, errs = 0, frames = 0, fpsT = 0, fpsDone = false, info = () => ({});
const mark = v => { me = v; try { v ? localStorage.setItem(KEY, '1') : localStorage.removeItem(KEY); } catch (e) {} };
const mins = () => Math.round(active / 6) / 10;
export const send = (name, data = {}) => { const d = { mins: mins(), ...data }; log.push([name, d]); if (log.length > 200) log.shift(); if (me || !live || !window.va) return; try { window.va('event', { name, data: d }); } catch (e) {} };
export const once = (name, data) => { if (sent.has(name)) return; sent.add(name); if (/^\d/.test(name) && (!/^\d/.test(last) || name > last)) last = name; send(name, data); };
export const isMe = () => me; export const markMe = () => { if (!me) mark(true); };
export const milestones = (l, f) => { list = l; if (f) info = f; };
const BEATS = [1, 3, 5, 10, 15, 20, 30, 45, 60, 90, 120];
export const tick = () => { if (document.hidden || !t0) return; active++; if (held) { skip(); return; } for (let i = list.length - 1; i >= 0; i--) { let ok = false; try { ok = list[i][1](); } catch (e) {} if (ok) { const n = list[i][0]; list.splice(i, 1); once(n); } } for (const b of BEATS) if (active === b * 60) send('Still playing', { minute: b, furthest: last }); };
export const played = () => { if (t0) return; t0 = performance.now(); const n = document.getElementById('trackNote'); if (n) n.remove(); };
/* how smoothly it runs, measured once over ten seconds, two minutes in: helps decide what to optimise */
export const frame = dt => { if (fpsDone || !t0 || active < 120 || document.hidden) return; frames++; fpsT += dt; if (fpsT >= 10) { fpsDone = true; const f = Math.round(frames / fpsT); send('Frame rate', { fps: f, band: f >= 55 ? '55 and up' : f >= 40 ? '40 to 54' : f >= 25 ? '25 to 39' : 'under 25', ...info() }); } };
export const start = () => {
  const q = new URLSearchParams(location.search); let note = ''; if (q.has('me')) { const v = q.get('me') !== 'off'; mark(v); note = v ? "THIS BROWSER ISN'T COUNTED" : 'THIS BROWSER IS COUNTED AGAIN'; q.delete('me'); try { history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); } catch (e) {} }
  if (note) { const n = document.createElement('div'); n.textContent = note; n.id = "trackNote"; n.style.cssText = 'position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:99999;background:#ffe14d;color:#0b0b14;font:700 14px Orbitron,system-ui,sans-serif;padding:12px 20px;border-radius:999px;letter-spacing:.06em;white-space:nowrap'; document.body.append(n); /* stays up until Play: loading is so busy that a timed note can go before it's seen */ }
  if (live) { window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); }; window.va('beforeSend', e => me ? null : e); const s = document.createElement('script'); s.defer = true; s.src = '/_vercel/insights/script.js'; s.onerror = () => {}; document.head.append(s); }
  addEventListener('pagehide', () => { if (left) return; left = true; send('Left', { furthest: last, played: t0 ? 'yes' : 'no', ...info() }); });
  const bad = m => { if (errs++ < 3) send('Error', { what: String(m || 'unknown').slice(0, 180) }); }; addEventListener('error', e => { if (e.message) bad(e.message); }); addEventListener('unhandledrejection', e => bad(e.reason && e.reason.message || e.reason)); };
export const debug = () => ({ me, live, log, last, active });

/* back from a saved game: while it is being put back (hold) the steps she had already done are ticked off without being sent, but the furthest one still counts */
let held = false; const skip = () => { for (let i = list.length - 1; i >= 0; i--) { let ok = false; try { ok = list[i][1](); } catch (e) {} if (!ok) continue; const n = list[i][0]; list.splice(i, 1); sent.add(n); if (/^\d/.test(n) && (!/^\d/.test(last) || n > last)) last = n; } };
export const hold = on => { if (held && !on) skip(); held = on; };
