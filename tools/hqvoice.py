#!/usr/bin/env python3
# High-quality finishing for ElevenLabs takes, as used for Robot Cat Steve: keeps the voice as rendered.
#
#   python3 tools/hqvoice.py IN.mp3 OUT.mp3 [target_lufs]
#
# Trims leading and trailing silence, then applies one fixed gain to reach the target loudness (default -18 LUFS),
# capped so the true peak stays at or under -1 dBTP. No EQ, no compression, no dynamic loudnorm, one MP3 encode at
# 192 kbps mono 44.1 kHz. Download the take at the best quality on offer (the ElevenLabs connector gives ~192 kbps MP3).
# Not for voices whose character comes from processing (Psysquatch, the bouncer): see HANDOFF.md.
import json, subprocess, sys
src, dst = sys.argv[1], sys.argv[2]; target = float(sys.argv[3]) if len(sys.argv) > 3 else -18.0
trim = 'areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.08,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02'
err = subprocess.run(['ffmpeg', '-hide_banner', '-i', src, '-af', trim + ',loudnorm=print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
m = json.loads(err[err.rindex('{'):err.rindex('}') + 1]); gain = min(target - float(m['input_i']), -1.0 - float(m['input_tp']))
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', src, '-af', f'{trim},volume={gain:.2f}dB,afade=t=in:d=0.005',
                '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '192k', dst], check=True)
print(f'{dst}: {m["input_i"]} LUFS in, gain {gain:+.2f} dB')
