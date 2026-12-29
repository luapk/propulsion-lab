/* Saved games (Paul, 29 Dec 2026). The game saves itself: at every step of the story, and quietly now and then while nothing is going on. One save, in this browser.
   A new game does not touch the old save until it reaches a step of its own, so pressing New game by mistake loses nothing; the one it replaces is kept as well (PREV).
   H: snap() the whole state as plain data, sig(s) the part of it that counts as progress, calm() nothing is playing or half done, paint() the wall as a picture or null, paintN() changes when the wall does */
const KEY = 'wm-save', PREV = 'wm-save-prev', WALL = 'wm-wall', V = 1;
const get = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); return true; } catch (e) { return false; } };
export const read = () => { const s = get(KEY); return s && s.v === V && s.kicks !== undefined ? s : null; };
export const wall = () => { try { return localStorage.getItem(WALL); } catch (e) { return null; } };
export const drop = () => { try { [KEY, PREV, WALL].forEach(k => localStorage.removeItem(k)); } catch (e) {} };
/* the furthest thing she has done, for the start card */
const STEPS = [['won', 'THE FLIGHT IS WON', '飛行成功'], ['rio', 'CHAPTER 2 · STORMCUNT', '第二章'], ['ball', 'THE 6-7 BALL', '六・七のボール'], ['phil', 'MADAME PHILOMEL', 'フィロメル夫人'], ['pag', 'TURNED AWAY BY THE SHIP', '乗船拒否'], ['lit', 'THE HAND IS BURNING', '手の中の太陽'], ['hatch', 'THE HATCH IS OPEN', 'ハッチ開放'], ['matches', 'STORM MATCHES', '嵐のマッチ'], ['gave', "THE CAPTAIN'S KEYRING", '船長の鍵'], ['bnc', 'PAST THE BOUNCER', '用心棒突破'], ['pw', 'THE PASSWORD', '合言葉'], ['dancer', 'THE DANCER IS FREE', 'ダンサー解放'], ['dead', 'THE SKULL IS BEATEN', '髑髏撃破'], ['awake', 'THE SKULL IS AWAKE', '髑髏覚醒'], ['eye', "THE CAT'S EYE", '猫の目'], ['bag', "THE STRANGER'S BAG", '見知らぬ男の袋'], ['kicks', 'KICKS RESTORED', '蹴り復活']];
export const step = s => STEPS.find(q => s.at && s.at[q[0]]) || ['start', 'FREE YOUR MIND', '第一章'];
export const when = s => { try { const d = new Date(s.t), n = new Date(), day = d.toDateString() === n.toDateString() ? 'TODAY' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }).toUpperCase(); return day + ' ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
export const makeSave = H => {
  let last = null, live = false, kept = false, quiet = 0, wallN = null; const S = { count: 0, get on() { return live; } };
  const st = document.createElement('style'); st.textContent = `#saved{position:fixed;right:22px;bottom:22px;z-index:47;display:flex;align-items:center;gap:10px;padding:9px 14px 9px 12px;border-radius:10px;background:#07101699;border:1px solid #7ff4ff55;color:#e9fbff;font:700 11px/1 Orbitron,sans-serif;letter-spacing:.18em;opacity:0;transform:translateY(8px);transition:opacity .3s,transform .3s;pointer-events:none}#saved.on{opacity:1;transform:none}#saved i{width:8px;height:8px;border-radius:50%;background:#7ff4ff;box-shadow:0 0 10px #7ff4ff}#saved span{font:400 13px/1 DotGothic16,sans-serif;letter-spacing:.1em;opacity:.8}`; document.head.append(st);
  const el = document.createElement('div'); el.id = 'saved'; el.innerHTML = '<i></i>SAVED<span>記録</span>'; document.body.append(el);
  const tell = () => { el.classList.add('on'); clearTimeout(tell.t); tell.t = setTimeout(() => el.classList.remove('on'), 1900); };
  const write = (s, loud) => { if (!kept) { kept = true; const o = get(KEY); if (o && !S.resumed) put(PREV, o); } const ok = put(KEY, { v: V, t: Date.now(), ...s }); if (ok) { S.count++; if (loud) tell(); }
    const n = H.paintN(); if (n !== wallN) { const p = H.paint(); if (p === null) { try { localStorage.removeItem(WALL); } catch (e) {} wallN = n; } else if (put(WALL, p)) wallN = n; else wallN = n; } return ok; };
  /* begin(): from here on progress is measured against how things stand now */
  S.begin = resumed => { live = true; S.resumed = resumed; last = H.sig(H.snap()); wallN = resumed ? H.paintN() : null; quiet = 0; };
  S.tick = () => { if (!live || !H.calm()) return; const s = H.snap(), g = H.sig(s); if (g !== last) { last = g; write(s, true); quiet = 0; return; } if ((kept || S.resumed) && ++quiet >= 20) { quiet = 0; write(s, false); } };
  S.now = () => { if (!live) return; const s = H.snap(); last = H.sig(s); write(s, false); };
  addEventListener('pagehide', () => { if (live && (kept || S.resumed) && H.calm()) write(H.snap(), false); }); document.addEventListener('visibilitychange', () => { if (document.hidden && live && (kept || S.resumed) && H.calm()) write(H.snap(), false); });
  return S; };
