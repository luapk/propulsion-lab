#!/bin/bash
# one job by name; leaves a mark when it is done
j=$1; P=$2; [ -f /tmp/hs/$j.done ] && exit 0
cd /tmp/vt
case $j in
fish) FISH=1 SPOT=pipeline N=h PORT=$P node reel_hd.mjs /tmp/hs/fish.json;; tail|pi) SPOT=pipeline N=h PORT=$P node reel_hd.mjs /tmp/hs/$j.json;;
jturn|jb|dol|air) SPOT=jbay N=h$j PORT=$P node reel_hd.mjs /tmp/hs/$j.json;; te) SPOT=teahupoo N=h PORT=$P node reel_hd.mjs /tmp/hs/te.json;; nz|nzs) SPOT=nazare N=h PORT=$P node reel_hd.mjs /tmp/hs/$j.json;;
jsun) cd /home/claude/propulsion-lab; WHO=jbay OUT=/tmp/hd/jsun_raw SZ=1080 SH=1920 F=$(seq -s, 42 76) PORT=$P node tools/surf/picker_films.mjs;;
plA) cd /home/claude/propulsion-lab; PAN=4.03,6.9,11,2 SLOW=.55 WHO=pipeline OUT=/tmp/hd/ploc4 SZ=1080 SH=1920 F=$(seq -s, 175 252) PORT=$P node tools/surf/picker_films.mjs;;
plB) cd /home/claude/propulsion-lab; PAN=4.03,6.9,11,2 SLOW=.55 WHO=pipeline OUT=/tmp/hd/ploc4 SZ=1080 SH=1920 F=$(seq -s, 253 330) PORT=$P node tools/surf/picker_films.mjs;;
esac && touch /tmp/hs/$j.done
