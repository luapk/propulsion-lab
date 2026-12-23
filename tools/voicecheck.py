#!/usr/bin/env python3
"""Check voice takes against their scripts, to catch ElevenLabs v4 repeating a word (Paul, 23 Dec: "Well. Well. That's one way...").

  python3 tools/voicecheck.py join OUT_DIR audio/kar_*.mp3 audio/talk_*.mp3
      joins the takes into OUT_DIR/all.mp3 with 1.6 s gaps and writes OUT_DIR/idx.json (where each take sits)
  (transcribe OUT_DIR/all.mp3 with ElevenLabs Scribe and save its word list as OUT_DIR/words.json: {"words": [...]})
  python3 tools/voicecheck.py check OUT_DIR
      prints every take whose transcript repeats a word or phrase the script doesn't, or adds words to it

Scripts come from index.html: KAR_LINES ("id_n": "text" -> kar_id_n) and TALK_LINES (id: ['who', 'text'] -> talk_id).
Takes with no script found are still checked for repeated words.
"""
import json, os, re, subprocess, sys, difflib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
norm = lambda s: re.sub(r"[^a-z0-9']", '', s.lower())

def scripts():
    s = open(os.path.join(ROOT, 'index.html')).read(); exp = {}
    for m in re.finditer(r'"([a-z0-9]+(?:_[a-z0-9]+)*_\d+)"\s*:\s*"((?:[^"\\]|\\.)*)"', s): exp.setdefault('kar_' + m.group(1), m.group(2))
    for m in re.finditer(r"\b([a-z0-9_]+)\s*:\s*\[\s*'[a-z]+'\s*,\s*(['\"])((?:(?!\2)[^\\]|\\.)*)\2", s): exp.setdefault('talk_' + m.group(1), m.group(3))
    return exp

def join(out, files):
    os.makedirs(out, exist_ok=True); gap = os.path.join(out, 'gap.wav')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=16000:cl=mono', '-t', '1.6', gap], check=True)
    idx, off, lst = [], 0.0, open(os.path.join(out, 'list.txt'), 'w')
    for f in files:
        w = os.path.join(out, os.path.basename(f)[:-4] + '.wav')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-ar', '16000', '-ac', '1', w], check=True)
        d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', w], capture_output=True, text=True).stdout)
        idx.append({'f': os.path.basename(f), 't0': off, 't1': off + d}); off += d + 1.6
        lst.write(f"file '{os.path.abspath(w)}'\nfile '{os.path.abspath(gap)}'\n")
    lst.close(); json.dump(idx, open(os.path.join(out, 'idx.json'), 'w'))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', os.path.join(out, 'list.txt'), '-b:a', '48k', os.path.join(out, 'all.mp3')], check=True)
    print(f'{len(files)} takes, {off / 60:.1f} min -> {out}/all.mp3')

def check(out):
    W = [w for w in json.load(open(os.path.join(out, 'words.json')))['words'] if w.get('type', 'word') == 'word']
    idx, exp, bad = json.load(open(os.path.join(out, 'idx.json'))), scripts(), 0
    for x in idx:
        ws = [norm(w['text']) for w in W if x['t0'] - .2 <= w['start'] <= x['t1'] + .2]; ws = [w for w in ws if w]
        e = exp.get(x['f'][:-4]); ew = [w for w in (norm(t) for t in re.sub(r'\[[^\]]*\]', '', e).split()) if w] if e else None
        reps = [' '.join(ws[i:i + k]) for k in (1, 2, 3) for i in range(len(ws) - 2 * k + 1) if ws[i:i + k] == ws[i + k:i + 2 * k]]
        if ew: reps = [r for r in reps if (r + ' ' + r) not in ' '.join(ew)]
        extra = []
        if ew:
            for op, a1, a2, b1, b2 in difflib.SequenceMatcher(a=ew, b=ws, autojunk=False).get_opcodes():
                if op in ('insert', 'replace') and any(w in ew for w in ws[b1:b2]): extra.append(' '.join(ws[b1:b2]))
        if reps or extra:
            bad += 1; print(f"{x['f']}: repeats {reps} extra {extra}\n   heard: {' '.join(ws)}\n   script: {e}")
    print(f'{bad} of {len(idx)} takes flagged')

if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == 'join': join(sys.argv[2], sys.argv[3:])
    elif len(sys.argv) == 3 and sys.argv[1] == 'check': check(sys.argv[2])
    else: print(__doc__)
