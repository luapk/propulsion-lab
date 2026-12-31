/* Teahupo'o (Paul, 31 Dec, from his spec sheet): a slab. The same engine told to be somewhere else, as jbay.js does it. It is a left, so nothing is mirrored */
window.SPOT = {
  id: 'teahupoo', name: "TEAHUPO'O", fish: false, half: false, even: .35,
  /* C and P put the break itself at 40 km/h. H is the top of the lip above the sea; the foot of the face is slab.trough below it, so the face is H + trough: 7.4 m, twice the back */
  wave: { H: 3.9, C: 8.6, P: 7.0, U: 6.9, far: 40, wall: 30 }, slab: { trough: 3.5, lip: 2.3, drain: 19, shut: 2.1 },
  /* a clear winter morning in the trades: high sun over the pass, deep blue outside, turquoise on the shelf */
  light: { sun: [-.42, .52, -.74], sunc: [5.2, 4.55, 3.6], hor: [.42, .60, .74], mid: [.075, .235, .54], zen: [.022, .090, .31], glow: [1, .70, .42], band: [.70, .66, .60], cloud0: [.42, .49, .58], cloud1: [1.08, .98, .86], amb: [.19, .32, .46], thru: [.40, 1.0, .88], mist: [.28, .37, .46], air: [.27, .43, .60], airs: [.92, .82, .66], key: 0xffe2bd, keyI: 4.3, hemi: [0x86b4dc, 0x2f8f8c], hemiI: 1.5, fill: 0xb4e2e8, fillI: .75, exp: .98 },
  sea: { deep: 'vec3(.003,.040,.075)', turq: 'vec3(.016,.30,.30)', reef: .85, chop: .8 },
};
