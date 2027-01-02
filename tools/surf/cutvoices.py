#!/usr/bin/env python3
"""The commentators' recordings (1 Jan 2027): cuts each ElevenLabs take into single lines at its real pauses, levels them by how they were meant to be said, and writes audio/com/*.mp3 and surflines.js
  python3 tools/surf/cutvoices.py STATUS.json      (STATUS = creative_get_flow_run_status, which carries the word times)"""
import json, re, subprocess, sys, os
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); W = '/tmp/vo'; out = R + '/audio/com'; os.makedirs(out, exist_ok=True); os.makedirs(W, exist_ok=True)
# what each take holds, in order. Same name twice = two versions of the same moment
CAT = {  # first words of the take: (who, [moments])
 'Good morning': ('b', 'pipeline_open pipeline_open pipeline_open jbay_open jbay_open jbay_open teahupoo_open teahupoo_open teahupoo_open'),
 "She's letting": ('b', 'skip wait wait spot wait go up up up up up up up'),
 'Deep off': ('b', 'bottom bottom bottom bottom bottom cut cut cut cut cut cut float float float float float'),
 "She's stalling": ('b', 'in in in in in in in still still still still still'),
 "She's OUT": ('b', 'out out out out out out out fall fall fall fall fall back back back'),
 'The judges': ('b', 'low low mid mid mid high high high minute hooter bye'),
 'Close enough': ('b', 'pipeline pipeline jbay_st jbay_dol jbay teahupoo teahupoo teahupoo naz_go naz naz naz_made naz_made'),
 'And less': ('t', 'pipeline_open pipeline_open pipeline_open jbay_open jbay_open jbay_open teahupoo_open teahupoo_open teahupoo_open naz_open naz_open naz_open'),
 'Good That': ('t', 'skip deep wait wait far wait up up up up up'),
 "There's the": ('t', 'bottom bottom bottom bottom bottom cut cut cut cut cut cut float float float float float'),
 'Hand in': ('t', 'in in in in in still still still still still'),
 'Oh you': ('t', 'out out out out out fall fall fall fall fall back back back'),
 'Took the': ('t', 'low low low mid mid mid high high high need stillon'),

 # second session (1 Jan, evening): Buck is John, brash; Snakes rewritten; the ten exchanges (x1 Buck starts, x1 Tez, y1 Buck again)
 'Letting that': ('b', 'skip wait wait spot wait go up up up up up up up'),
 'Way off': ('b', 'bottom bottom bottom bottom bottom cut cut cut cut cut cut float float float float float'),
 'Hitting the': ('b', 'in in in in in in in still still still still still'),
 "And she's": ('b', 'out out out out out out out fall fall fall fall fall back back back'),
 'Judges hated': ('b', 'low low mid mid mid high high high minute hooter bye ask ask ask asknum'),
 'So close': ('b', 'pipeline pipeline jbay_st jbay_dol jbay teahupoo teahupoo teahupoo naz_go naz naz naz_made naz_made'),
 'I taught': ('b', 'xa xb xc xd xe xf xg xh xi xj'), "That's exactly": ('b', 'ya yb yc yd ye yf yg yh yi yj'), 'And then': ('t', 'xa xb xc xd xe xf xg xh xi xj'),
 'Roll it': ('b', 'repbad repbad repbad repgood repgood repgood'), 'Watch the': ('t', 'repbad repbad repbad repgood repgood repgood'),
 'Howzit Day': ('s', 'sand sand sand sand sand sand sand'), 'Three days': ('s', 'sand sand sand sand sand pipeline pipeline pipeline jbay jbay jbay'),
 "Right I've": ('s', 'res res res poor poor poor good good good great'), 'That woke': ('s', 'great great best best none none bye bye bye'),
 'Warm sand': ('s', 'sand sand sand sand sand sand jbay jbay pipeline pipeline'),
 'Right Pencils': ('s', 'res res res poor poor poor good good good great great great best best none none bye bye bye'),
 'Ag nought': ('s', 'n0 n1 n2 n3 n4 n5 n6'), "Ja it's": ('s', 'n7 n8 n9 n10 n11 n12 n13'), 'Lekker hey': ('s', 'n14 n15 n16 n17 n18 n19 n20'),
 "Snakes what's": ('b', 'ask ask ask asknum'), "Snakes you're": ('t', 'ask ask ask asknum'),
 # third session (2 Jan): Snakes says something about himself, then something about the wave. w* = what happened on it, c* = what it does to her heat
 'A seagull': ('s', 'sand sand sand sand sand sand sand -'), 'Breakfast was': ('s', 'sand sand - sand jbay jbay pipeline pipeline'), 'These shorts': ('s', 'sand sand sand sand'),
 'So close hey': ('s', 'wtubefall wtubefall wtubefall wtubefall wfall wfall wfall wfall wfall'),
 'She was': ('s', 'wearly wearly wearly wtube wtube wtube wtube wdeep wdeep wdeep'),
 'Look at': ('s', 'wturn wturn wturn wturn wfloat wfloat whigh whigh whigh whigh'),
 'Solid wave': ('s', 'wmid wmid wmid wlow wlow wlow cbest cbest cout cout cone'),
 'The scores': ('s', 'res res poor poor two two great great best'),
 # fourth session (2 Jan, afternoon): fifteen more exchanges where she takes him apart and he takes it as a compliment (k to y), and five that end by handing over to Snakes (ha to he)
 'I never': ('b', 'xk xl xm xn xo xp xq xr'), 'You ever': ('b', 'xs xt xu xv xw xx xy ha hb hc hd he'), "See that's": ('b', 'yk yl ym yn yo yp yq yr ys yt yu yv yw yx yy'),
 'No And': ('t', 'xk xl xm xn xo xp xq xr'), 'I picture': ('t', 'xs xt xu xv xw xx xy'), 'And within': ('t', 'ha hb hc hd he'), "Ag it's": ('s', 'ha hb hc hd he'),
 "That's lava": ('t', 'pipeline pipeline pipeline jbay_imp jbay jbay teahupoo teahupoo teahupoo naz_go naz naz naz naz_fall')}
LOUD = {'shouting': -14.5, 'excited': -15.5, 'alarmed': -16, 'urgently': -17, 'delighted': -17.5, 'whispers': -22.5, 'quietly': -21, 'softly': -20, 'low voice': -19.5}
d = json.load(open(sys.argv[1])); lines, n = [], {}
if '--add' in sys.argv:  # new ones go on the end of what is there; a '-' in CAT is a line nobody wanted
    for f in json.loads(open(R + '/surflines.js').read().split('LINES = ', 1)[1].rstrip().rstrip(';')): k, i = f.rsplit('_', 1); n[k] = max(n.get(k, 0), int(i))
run = lambda *a: subprocess.run(a, capture_output=True, text=True)
for m in d['media']:
    src = f"{W}/{m['generation_id']}.mp3"
    if not os.path.exists(src): run('curl', '-fsSL', '-o', src, m['url'])
    parts = [p.strip() for p in m['prompt'].split('[long pause]')]; words = [w for w in m.get('words', []) if w['type'] == 'word']
    key = re.sub(r'\[[^\]]*\]', '', parts[0]); key = ' '.join(re.sub(r'[^\w\' ]', '', key).split()[:2]); who, cats = CAT[key + ' hey' if key == 'So close' and 'hey' in parts[0] else key]; cats = cats.split(); assert len(cats) == len(parts), (key, len(cats), len(parts))
    err = run('ffmpeg', '-hide_banner', '-i', src, '-af', 'silencedetect=-40dB:d=0.22', '-f', 'null', '-').stderr
    sil = list(zip(map(float, re.findall(r'silence_start: ([\d.-]+)', err)), map(float, re.findall(r'silence_end: ([\d.-]+)', err)))); total = m['duration_secs']
    # spoken words only, matched in order
    clean = lambda s: re.sub(r'\[[^\]]*\]', ' ', s).split(); W_, buf = [], ''
    for w in words:
        t = w['text']
        if buf or t.startswith('['):
            buf += t
            if ']' in t: buf = ''
            continue
        W_.append(w)
    if W_:
        i, spans = 0, []
        for p in parts:
            c = clean(p); a, b = W_[i], W_[i + len(c) - 1]; assert a['text'] == c[0] and b['text'] == c[-1], (key, c, a['text'], b['text']); spans.append((a['start'], b['end'])); i += len(c)
        cuts = [0.0]
        for (a, b), (a2, b2) in zip(spans, spans[1:]):
            mid = (b + a2) / 2; s = max((s for s in sil if s[1] > b - .35 and s[0] < a2 + .35), key=lambda s: min(s[1], a2 + .3) - max(s[0], b - .3), default=None); assert s, (key, b, a2); cuts.append((s[0] + s[1]) / 2)
    else:  # no word times came with it (2 Jan: long takes had none): the long pauses, chosen so each line comes out about as long as its words say it should
        ln = [len(' '.join(clean(p))) + 9 for p in parts]; S = [q for q in sil if q[0] > .3 and q[1] < total - .3]; talk = total - sum(sorted((e - s for s, e in S), reverse=True)[:len(parts) - 1]); rate = talk / sum(ln); best = {(0, -1): (0, [])}
        for k in range(1, len(parts)):
            for j in range(k - 1, len(S)):
                o = [(c + ((S[j][0] - (S[i][1] if i >= 0 else 0)) / (ln[k - 1] * rate) - 1) ** 2 * 2 - 1.6 * min(1.2, S[j][1] - S[j][0]), p + [j]) for (kk, i), (c, p) in best.items() if kk == k - 1 and i < j]
                if o: best[(k, j)] = min(o)
        o = min((c + ((total - S[j][1]) / (ln[-1] * rate) - 1) ** 2 * 2, p) for (k, j), (c, p) in best.items() if k == len(parts) - 1); cuts = [0.0] + [(S[j][0] + S[j][1]) / 2 for j in o[1]]; print(key, 'pauses', [round(S[j][1] - S[j][0], 2) for j in o[1]], 'others', sorted((round(e - s, 2) for j, (s, e) in enumerate(S) if j not in o[1]), reverse=True)[:4])
    cuts.append(total)
    for p, c, a, b in zip(parts, cats, cuts, cuts[1:]):
        if c == '-': continue
        tags = re.findall(r'\[([^\]]*)\]', p); text = ' '.join(clean(p)).replace("She's OUT!", "She's out!"); k = f'{who}_{c}'; n[k] = n.get(k, 0) + 1; f = f'{k}_{n[k]}'
        target = LOUD.get(tags[0] if tags else '', -18.5); trim = 'areverse,silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.10,areverse,silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.02'
        e = run('ffmpeg', '-hide_banner', '-ss', f'{a:.3f}', '-t', f'{b - a:.3f}', '-i', src, '-af', trim + ',apad=pad_dur=1,loudnorm=print_format=json', '-f', 'null', '-').stderr; q = json.loads(e[e.rindex('{'):e.rindex('}') + 1]); g = min(target - float(q['input_i']), -1.2 - float(q['input_tp']))
        run('ffmpeg', '-loglevel', 'error', '-y', '-ss', f'{a:.3f}', '-t', f'{b - a:.3f}', '-i', src, '-af', f'{trim},volume={g:.2f}dB,afade=t=in:d=0.006', '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '112k', f'{out}/{f}.mp3')
        dur = float(run('ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f'{out}/{f}.mp3').stdout); lines.append((f, round(dur, 2), text, round(g, 1)))
for f, t, s, g in lines:
    r = len(s) / max(t, .1); flag = ' <<<' if r > 24 or r < 6 else ''
    print(f'{f:20s}{t:5.2f}s {g:+5.1f}dB {r:4.1f}  {s}{flag}')
L = {}
if '--add' in sys.argv: L = json.loads(open(R + '/surflines.js').read().split('LINES = ', 1)[1].rstrip().rstrip(';'))
for f, t, s, g in lines: L[f] = [t, s]
open(R + '/surflines.js', 'w').write('/* written by tools/surf/cutvoices.py: every line the commentators have, how long it runs and what it says. b = Buck, t = Tez, s = Snakes */\nexport const LINES = ' + json.dumps(L, ensure_ascii=False, indent=0) + ';\n'); print(len(lines), 'lines', round(sum(x[1] for x in lines)), 's')
