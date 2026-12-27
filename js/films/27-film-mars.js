'use strict';
/* The Mars films. */
/* ========================= THE MARS FILMS ========================= */
/* Three films: the SP-1 flies to Mars (with the Mutation Vial: the end of Chapter 12), Marine ships come down on the plain (after wave 15 of Chapter 13),
   and the SP-1 flies home (the end of Chapter 13). Like the other films, every frame is a pure function of time. */
/* The films' own sounds, made the way the game makes all its others (a tone, a burst of filtered noise; nothing recorded), here and in the Air Chase films
   (js/sky/44zzzzk-sky-films.js): the sea against a hull and round her legs, a splash, water pouring in, glass, a helicopter's rotor beat, a crash, a door,
   and for the films from Mars to the Fort an engine's roar, the vial's hum, an alarm, wind, a step, a lift's chime and a fire.
   filmSnd(kind, v) plays one, v (0 to 1) as loud as it is; filmRotor(t0, t1, gap0, gap1, v0, v1) is a rotor's beat from t0 to t1, its beats gap0 apart at the
   start and gap1 at the end, from v0 to v1 loud; filmCues(own, more) puts the sounds among a film's own cues, in time order. */
const FILM_SND = {
  lap(v){ SFX.burst(0.24, 0.06 * v, 900, 320, 0.8, 0, 'lowpass'); },                                                                                      /* the sea against the hull */
  wade(v){ SFX.burst(0.16, 0.08 * v, 1300, 380, 0.9, 0, 'lowpass'); SFX.burst(0.08, 0.035 * v, 3200, 1500, 1.2, 0.03, 'bandpass'); },                    /* a step in the shallows */
  splash(v){ SFX.burst(0.36, 0.14 * v, 1600, 220, 0.8, 0, 'lowpass'); SFX.burst(0.22, 0.07 * v, 3400, 1200, 1.2, 0.03, 'bandpass'); SFX.tone('sine', 220, 90, 0.2, 0.05 * v, 0, 0); },
  pour(v){ SFX.burst(1.2, 0.07 * v, 700, 320, 0.6, 0, 'lowpass'); SFX.burst(0.9, 0.03 * v, 2400, 1600, 0.8, 0.1, 'bandpass'); },                         /* water pouring in */
  glass(v){ SFX.burst(0.22, 0.12 * v, 5600, 2800, 2, 0, 'highpass'); SFX.tone('triangle', 2600, 1800, 0.12, 0.05 * v, 0.02, 0); SFX.tone('triangle', 3300, 2500, 0.08, 0.035 * v, 0.08, 0); },
  thud(v){ SFX.tone('sine', 80, 46, 0.11, 0.1 * v, 0, 0); SFX.burst(0.06, 0.025 * v, 520, 200, 0.7, 0, 'lowpass'); },                                     /* one beat of a rotor */
  bang(v){ SFX.tone('sine', 150, 40, 0.4, 0.3 * v, 0, 0); SFX.burst(0.3, 0.2 * v, 1200, 120, 0.5, 0, 'bandpass'); },                                     /* an engine hit */
  crash(v){ SFX.tone('sine', 120, 28, 0.7, 0.42 * v, 0, 0); SFX.burst(0.55, 0.26 * v, 1400, 80, 0.5, 0, 'bandpass'); SFX.burst(0.3, 0.1 * v, 4200, 1600, 1.4, 0.05, 'highpass'); SFX.tone('sawtooth', 90, 40, 0.4, 0.06 * v, 0.04, 0); },
  slide(v){ SFX.burst(0.8, 0.05 * v, 500, 1300, 3, 0, 'bandpass'); },                                                                                    /* a door running back on its rail */
  clunk(v){ SFX.tone('square', 150, 70, 0.14, 0.08 * v, 0, 0); SFX.burst(0.08, 0.09 * v, 900, 300, 1, 0, 'lowpass'); },
  whir(v){ SFX.tone('sawtooth', 380, 560, 0.35, 0.02 * v, 0, 0); SFX.tone('square', 760, 1100, 0.3, 0.008 * v, 0.02, 0); },                               /* a drone going by */
  horn(v){ SFX.tone('sawtooth', 110, 108, 0.9, 0.06 * v, 0, 0); SFX.tone('sawtooth', 165, 162, 0.9, 0.035 * v, 0, 0); },                                    /* a boat's horn, far off */
  rumble(v){ SFX.burst(1.5, 0.11 * v, 240, 80, 0.7, 0, 'lowpass'); SFX.tone('sawtooth', 52, 44, 1.3, 0.04 * v, 0, 0); },                                    /* a rocket engine's roar */
  hum(v){ SFX.tone('sine', 220, 226, 1.3, 0.04 * v, 0, 0); SFX.tone('sine', 331, 337, 1.1, 0.022 * v, 0.12, 0); },                                         /* the vial, humming */
  siren(v){ SFX.tone('square', 620, 900, 0.45, 0.022 * v, 0, 0); SFX.tone('square', 900, 620, 0.45, 0.022 * v, 0.45, 0); },                               /* an alarm, one rise and fall */
  wind(v){ SFX.burst(1.6, 0.05 * v, 520, 260, 0.6, 0, 'bandpass'); },
  step(v){ SFX.tone('sine', 120, 70, 0.09, 0.06 * v, 0, 0); SFX.burst(0.06, 0.03 * v, 700, 260, 0.8, 0, 'lowpass'); },                                     /* a hoof on a hard floor */
  ding(v){ SFX.tone('sine', 1320, 1320, 0.5, 0.05 * v, 0, 0); SFX.tone('sine', 990, 990, 0.7, 0.04 * v, 0.2, 0); },                                         /* a lift arriving */
  crackle(v){ for (let k = 0; k < 4; k++) SFX.burst(0.05, 0.05 * v, 3000, 1400, 1.5, k * 0.13, 'highpass'); SFX.burst(0.9, 0.04 * v, 400, 200, 0.6, 0, 'lowpass'); }    /* a fire still burning */
};
function filmSnd(k, v){ try { if (FILM_SND[k]) FILM_SND[k](v === undefined ? 1 : v); } catch (e) {} }
function filmRotor(t0, t1, gap0, gap1, v0, v1){
  const out = [];
  for (let t = t0; t < t1; ){ const f = (t - t0) / Math.max(0.01, t1 - t0), v = v0 + (v1 - v0) * f, at = Math.round(t * 1000) / 1000;
    out.push([at, () => { if (!G.cut || G.cut.t - at < 0.15) filmSnd('thud', v); }]); t += gap0 + (gap1 - gap0) * f; }                              /* a slow frame fires the beats it missed at once: only the latest one sounds */
  return out;
}
function filmCues(own, more){ return own.concat(more).sort(function(a, b){ return a[0] - b[0]; }); }
/* the four older films (the Moon, Venus, the Homecoming, Area 51) were made before these sounds and had only the game's clicks and booms: their big moments get them here,
   in among the cues they already have (CS_CUES, CV_CUES, HM_CUES, A51_CUES, built by the time this file loads) */
(function(){
  const S = (k, v) => () => filmSnd(k, v), put = (cues, more) => { more.forEach(function(c){ cues.push([c[0], S(c[1], c[2])]); }); cues.sort(function(a, b){ return a[0] - b[0]; }); };
  const roar = (t0, t1, v0, v1) => { const out = []; for (let t = t0; t < t1; t += 1.35){ const f = (t - t0) / Math.max(0.01, t1 - t0); out.push([Math.round(t * 100) / 100, 'rumble', v0 + (v1 - v0) * f]); } return out; };   /* an engine burning, a roar every 1.35 s */
  put(CS_CUES, [[4.3, 'clunk', 0.5], [4.6, 'slide', 0.4], [6.2, 'pour', 0.8], [8.0, 'rumble', 0.6]].concat(roar(9.3, 25.2, 1, 0.45), [[21.0, 'wind', 0.6],      /* the pad, the water, the launch and Max Q */
    [25.4, 'bang', 0.6], [26.0, 'clunk', 0.6]], roar(27.3, 32.2, 0.6, 0.45), [[29.0, 'clunk', 0.4], [29.8, 'bang', 0.35], [32.2, 'clunk', 0.5], [33.0, 'clunk', 0.45]],   /* the stages going */
    roar(34.2, 35.5, 0.5, 0.5), roar(36.4, 40, 0.6, 0.4), [[40.2, 'clunk', 0.4], [46.4, 'clunk', 0.8], [48.4, 'slide', 0.4], [61.2, 'clunk', 0.6]],                   /* the burn for the Moon, docking, the lander let go */
    roar(64.4, 74.4, 0.5, 0.3), [[65.4, 'clunk', 0.4], [74.6, 'thud', 0.9], [74.7, 'clunk', 0.7], [91.0, 'siren', 0.6], [91.9, 'siren', 0.55], [92.8, 'siren', 0.5], [93.7, 'crash', 0.6]]));   /* the descent, touchdown, the alarm */
  put(CV_CUES, [[4.6, 'step', 0.5], [5.1, 'step', 0.5], [5.6, 'step', 0.5], [7.4, 'slide', 0.5], [7.6, 'clunk', 0.6]].concat(roar(9.9, 17.2, 1, 0.6),             /* boarding, the hatch, liftoff */
    [[13.4, 'bang', 0.8], [14.0, 'siren', 0.4], [20.0, 'siren', 0.5], [20.9, 'siren', 0.4], [23.6, 'siren', 0.5], [26.4, 'wind', 0.7], [28.0, 'wind', 0.8], [29.6, 'rumble', 0.6], [29.8, 'siren', 0.5], [31.0, 'wind', 0.8],   /* hit, damaged, entry */
    [32.2, 'bang', 0.6], [33.5, 'wind', 0.7], [35.4, 'wind', 0.5], [37.3, 'crash', 1], [41.6, 'wind', 0.4], [43.0, 'crackle', 0.5], [44.2, 'step', 0.5], [44.8, 'step', 0.5]]));   /* eject, the parachute, impact, the hot surface */
  put(HM_CUES, [[4.7, 'step', 0.5], [5.2, 'step', 0.5], [5.7, 'slide', 0.5], [8.5, 'hum', 0.6]].concat(roar(8.6, 14.6, 0.7, 1), roar(15.6, 18.4, 0.5, 0.3),     /* boarding, the engine core lighting, liftoff */
    [[29.5, 'wind', 0.7], [31.0, 'wind', 0.8], [32.4, 'rumble', 0.5], [39.8, 'thud', 0.8], [39.9, 'clunk', 0.8], [40.4, 'wind', 0.4], [42.9, 'slide', 0.5], [43.2, 'wind', 0.4],   /* re-entry, touchdown, the canopy */
    [46.0, 'step', 0.5], [46.5, 'step', 0.5], [47.0, 'step', 0.5], [47.6, 'clunk', 0.6], [47.8, 'slide', 0.5]]));                                                /* across the hangar, and the hatch */
  put(A51_CUES, [[4.8, 'step', 0.5], [5.3, 'step', 0.5], [6.4, 'clunk', 0.5]].concat(roar(9.1, 13, 0.8, 0.5),                                                    /* the old jet, and takeoff */
    [[28.0, 'siren', 0.6], [28.9, 'siren', 0.5], [31.0, 'wind', 0.6], [32.4, 'wind', 0.7], [35.0, 'wind', 0.9], [36.6, 'wind', 0.9], [38.2, 'wind', 0.8], [39.8, 'wind', 0.8], [41.4, 'wind', 0.7], [43.0, 'wind', 0.6],   /* the radar, the jump, freefall */
    [45.0, 'slide', 0.6], [45.4, 'wind', 0.4], [47.0, 'wind', 0.3], [52.4, 'thud', 0.8], [52.9, 'step', 0.5]]));                                                 /* the parachute, and down */
})();
function marsPlanet(ctx, cx, cy, r){
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip();
  const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r); g.addColorStop(0, '#E88A5A'); g.addColorStop(0.6, '#B8502E'); g.addColorStop(1, '#6A2A18'); ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  for (let k = 0; k < 11; k++){ const a = csR(k + 14000) * TAU, dd = csR(k + 14050) * 0.7 * r; ctx.globalAlpha = 0.45; ctx.fillStyle = '#7A3320'; ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * dd, cy + Math.sin(a) * dd, (0.1 + csR(k + 14100) * 0.2) * r, (0.06 + csR(k + 14150) * 0.1) * r, a, 0, TAU); ctx.fill(); }
  ctx.globalAlpha = 0.85; ctx.fillStyle = '#F4E8E0'; ctx.beginPath(); ctx.ellipse(cx, cy - r * 0.94, r * 0.3, r * 0.1, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  const sh = ctx.createRadialGradient(cx - r * 0.45, cy - r * 0.45, r * 0.5, cx + r * 0.2, cy + r * 0.2, r * 1.25); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(10,0,0,.7)'); ctx.fillStyle = sh; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,170,120,.25)'; ctx.lineWidth = Math.max(1, r * 0.04); ctx.beginPath(); ctx.arc(cx, cy, r * 1.02, 0, TAU); ctx.stroke();
}
/* the Mutation Vial, large: glass, glowing green liquid with a wavy top, rising bubbles */
function marsVial(ctx, cx, cy, s, t, glow){
  csGlow(ctx, cx, cy, 240 * s, '#9BE86A', 0.38 * glow);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.sin(t * 0.8) * 0.07); ctx.scale(s, s);
  const body = () => { ctx.beginPath(); ctx.moveTo(-26, -70); ctx.lineTo(26, -70); ctx.lineTo(26, -40); ctx.lineTo(70, 70); ctx.quadraticCurveTo(76, 112, 0, 112); ctx.quadraticCurveTo(-76, 112, -70, 70); ctx.lineTo(-26, -40); ctx.closePath(); };
  ctx.save(); body(); ctx.clip();
  const lg = ctx.createLinearGradient(0, 10, 0, 112); lg.addColorStop(0, '#CFFFB0'); lg.addColorStop(1, '#2FAE34'); ctx.fillStyle = lg;
  ctx.beginPath(); ctx.moveTo(-90, 120); ctx.lineTo(-90, 18 + Math.sin(t * 2) * 3); for (let x = -90; x <= 90; x += 10) ctx.lineTo(x, 18 + Math.sin(t * 2 + x * 0.08) * 4); ctx.lineTo(90, 120); ctx.closePath(); ctx.fill();
  for (let k = 0; k < 7; k++){ const a = (t * 0.35 + csR(k + 14300)) % 1; ctx.globalAlpha = 0.7 * (1 - a); fillCircle(ctx, (csR(k + 14350) - 0.5) * 80, 100 - a * 86, 2 + csR(k + 14400) * 3, '#E8FFD8'); } ctx.globalAlpha = 1;
  ctx.restore();
  body(); ctx.fillStyle = 'rgba(200,255,200,.10)'; ctx.fill(); ctx.strokeStyle = '#CFE8CF'; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-50, 50); ctx.quadraticCurveTo(-56, 84, -40, 100); ctx.stroke(); ctx.lineCap = 'butt';
  ctx.fillStyle = '#6A6E5A'; ctx.fillRect(-32, -96, 64, 28); ctx.fillStyle = '#8A8E7A'; ctx.fillRect(-32, -96, 64, 8); ctx.strokeStyle = '#2A2E22'; ctx.lineWidth = 2; ctx.strokeRect(-32, -96, 64, 28);
  ctx.restore();
}
const MARS_FILMS = {};
function marsFilmFade(T, END, t){
  let f = 1 - csSm(0, 1.0, t); f = Math.max(f, csSm(END - 1.8, END, t));
  for (let i = 0; i < T.length; i++) f = Math.max(f, 1 - csSm(0, 0.4, Math.abs(t - T[i])));
  return f;
}
function marsFilmCaps(ctx, caps, t, accent){
  let cap = null;
  for (let i = 0; i < caps.length; i++) if (t >= caps[i][0] && t < caps[i][0] + caps[i][3]) cap = caps[i];
  if (!cap) return;
  const a = csSm(0, 0.25, t - cap[0]) * (1 - csSm(cap[3] - 0.35, cap[3], t - cap[0])), wide = cap[1].length > 22 || (cap[2] && cap[2].length > 34);
  ctx.globalAlpha = a; ctx.fillStyle = 'rgba(0,0,10,.58)'; ctx.fillRect(0, 618, wide ? 860 : cap[2] ? 640 : 460, cap[2] ? 84 : 58); ctx.fillStyle = accent; ctx.fillRect(0, 618, 5, cap[2] ? 84 : 58);
  csText(ctx, cap[1], 26, 652, 25, '#F4F8FF', 'left', '800'); if (cap[2]) csText(ctx, cap[2], 26, 682, 15, '#C8D0E0', 'left', '600');
  ctx.globalAlpha = 1;
}
/* the red plain at dusk, ground line gy: sky, sun, ridges, ground */
function marsLand(ctx, t, gy, sc, dusk){
  afSky(ctx, dusk ? '#2A1230' : '#7A4A5A', dusk ? '#C0502E' : '#E89A6A', dusk ? '#F0A070' : '#F4C8A0');
  csGlow(ctx, 900, gy - 40, 300, '#FFD0A0', 0.45); fillCircle(ctx, 900, gy - 40, 34, '#FFE8CC');
  afClouds(ctx, sc * 0.05 + t * 6, 4, 60, 220, 0.2, '#F0B898');
  afRidge(ctx, gy - 36, 66, 3.1, '#8A4630', sc * 0.1); afRidge(ctx, gy - 6, 46, 6.2, '#6A3424', sc * 0.25);
  fillCircle(ctx, 1110, 120, 7, '#C8A898'); fillCircle(ctx, 1112, 118, 5, '#E0C4B4'); fillCircle(ctx, 300, 90, 4, '#B89888');   /* Phobos and Deimos */
  for (let k = 0; k < 2; k++){ const x = fdWrap(400 + k * 700 - sc * 0.15 + t * 8, -100, 1500), h = 110 + k * 30; ctx.fillStyle = 'rgba(200,120,80,.18)'; ctx.beginPath(); ctx.moveTo(x - 6, gy - 30); for (let yy = 0; yy <= h; yy += 10){ const w = 6 + yy * 0.22; ctx.lineTo(x + Math.sin(t * 3 + yy * 0.1 + k) * 6 - w, gy - 30 - yy); } for (let yy = h; yy >= 0; yy -= 10){ const w = 6 + yy * 0.22; ctx.lineTo(x + Math.sin(t * 3 + yy * 0.1 + k) * 6 + w, gy - 30 - yy); } ctx.closePath(); ctx.fill(); }   /* dust devils on the far plain */
  if (gy < CS_H){ const gg = ctx.createLinearGradient(0, gy, 0, CS_H); gg.addColorStop(0, '#A04A2C'); gg.addColorStop(1, '#5A2616'); ctx.fillStyle = gg; ctx.fillRect(0, gy, CS_W, CS_H - gy + 2);
    for (let k = 0; k < 5; k++){ const f = csR(27000 + k), x = fdWrap(csR(27010 + k) * 1500 - sc * (0.6 + f), -100, 1500), y = gy + 20 + f * (CS_H - gy - 30), r = 18 + f * 30; ctx.fillStyle = 'rgba(60,20,10,.3)'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.28, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(230,150,110,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y + 1, r, r * 0.28, 0, 0.1, Math.PI - 0.1); ctx.stroke(); }   /* small craters with a lit rim */
    fdStones(ctx, { n: 22, seed: 27100, sc: sc, y0: gy + 10, y1: CS_H - 4, col: '#B8603A', dk: '#6A2A18' }); }
}
/* ---- film 1 (18 s): the Mutation Vial, the SP-1 in space, the landing ---- */
const MARS_TRIP_T = { B: 5.5, C: 12, END: 18 };
const MARS_TRIP_CAPS = [
  [0.8, 'THE MUTATION VIAL', 'Taken from the hatch at the heart of Area 51', 3.6],
  [3.8, 'THE SOURCE IS NOT HERE', 'The samples were never from Earth', 3.4],
  [6.0, 'THE SP-1', 'The salvaged engine core takes her out past the Moon', 3.4],
  [9.8, 'MARS', 'The vial is pulling toward it', 2.4],
  [12.4, 'LANDING', '', 2.2],
  [15.2, 'THE RED PLAIN', 'Something is moving in the dust', 2.6]
];
function marsTripScene(ctx, t){
  const T = MARS_TRIP_T;
  if (t < T.B){
    const u = t; ctx.fillStyle = '#05080A'; ctx.fillRect(0, 0, CS_W, CS_H);
    const g = ctx.createRadialGradient(640, 330, 20, 640, 330, 600); g.addColorStop(0, 'rgba(40,90,40,.55)'); g.addColorStop(1, 'rgba(5,10,8,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, CS_W, CS_H);
    for (let k = 0; k < 40; k++){ const a = (u * 0.06 + csR(k + 14500)) % 1; ctx.globalAlpha = 0.45 * Math.sin(a * Math.PI); fillCircle(ctx, csR(k + 14550) * CS_W, 700 - a * 700, 2, '#BFFFA0'); } ctx.globalAlpha = 1;
    marsVial(ctx, 640, 340, 1.9 + 0.1 * csSm(0, 5, u), t, 0.7 + 0.3 * Math.sin(t * 2));
  } else if (t < T.C){
    const u = t - T.B, p = csSm(0, 6.5, u);
    ctx.fillStyle = '#02040C'; ctx.fillRect(0, 0, CS_W, CS_H); csStars(ctx, 1, t, -u * 30, 0);
    csEarth(ctx, csLerp(260, -30, p), csLerp(500, 700, p), csLerp(180, 70, p), t * 0.05, t, false);
    marsPlanet(ctx, csLerp(1090, 900, p), csLerp(200, 260, p), csLerp(34, 150, p));
    { const mx = csLerp(240, 120, p), my = csLerp(360, 470, p); fillCircle(ctx, mx, my, csLerp(46, 22, p), '#C8C8CC'); for (let k = 0; k < 5; k++) fillCircle(ctx, mx + (csR(27300 + k) - 0.5) * csLerp(50, 24, p), my + (csR(27350 + k) - 0.5) * csLerp(50, 24, p), csLerp(6, 3, p) * (0.5 + csR(27400 + k)), '#9A9AA2'); }   /* the Moon going by */
    hmPlane(ctx, { x: csLerp(380, 560, p), y: 380 + Math.sin(t * 1.4) * 8, s: 1.1, build: 4, t: t, rot: -0.02, flame: 80 + 20 * Math.sin(t * 9), core: 0.9, pilot: 1, bare: false });
  } else {
    const u = t - T.C, land = csSm(0, 3.8, u), gy = 560;
    marsLand(ctx, t, gy, u * 80, false);
    const py = csLerp(120, gy - 44 * 1.3 - 2, land), px = 640 - 20 * land;
    hmPlane(ctx, { x: px, y: py, s: 1.3, build: 4, t: t, rot: 0.12 * (1 - land), gear: land > 0.7, flame: land < 0.9 ? 40 + 80 * (1 - land) : 0, core: 0.7, pilot: 1, bare: false });
    if (u > 3.0){ const a = csSm(3.0, 6, u); for (let k = 0; k < 10; k++){ ctx.globalAlpha = 0.35 * (1 - a) * (1 - k / 12); ctx.fillStyle = '#D89A74'; ctx.beginPath(); ctx.arc(px - 200 + k * 40 + a * (k - 5) * 30, gy - 6 - a * 22, 14 + a * 26, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  }
}
MARS_FILMS.mars = {
  end: MARS_TRIP_T.END, starts: [0, MARS_TRIP_T.B, MARS_TRIP_T.C, 0, 0, 0, 0, 0],
  scene: marsTripScene,
  over(ctx, t){
    const v = ctx.createRadialGradient(640, 360, 300, 640, 360, 780); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.4)'); ctx.fillStyle = v; ctx.fillRect(0, 0, CS_W, CS_H);
    marsFilmCaps(ctx, MARS_TRIP_CAPS, t, '#FF9A6A');
    const f = marsFilmFade([MARS_TRIP_T.B, MARS_TRIP_T.C], MARS_TRIP_T.END, t); if (f > 0.005){ ctx.fillStyle = 'rgba(0,0,0,' + f + ')'; ctx.fillRect(0, 0, CS_W, CS_H); }
  },
  cues: filmCues([[1.0, () => SFX.click()], [6.0, () => SFX.zap()], [6.4, () => SFX.whoosh()], [10.0, () => SFX.whoosh()], [14.4, () => SFX.boom()], [16.0, () => SFX.click()]], [
    [1.4, () => filmSnd('hum', 0.6)], [4.0, () => filmSnd('hum', 0.9)], [5.6, () => filmSnd('rumble', 1)], [7.0, () => filmSnd('rumble', 0.5)],                  /* the vial, then the SP-1's engine */
    [12.2, () => filmSnd('rumble', 0.8)], [13.4, () => filmSnd('rumble', 0.6)], [15.4, () => filmSnd('wind', 0.6)], [16.9, () => filmSnd('wind', 0.5)]])        /* the landing burn, and the wind on the plain */
};
/* ---- film 2 (8 s): Marine ships come down on the plain, and the dust aliens look up ---- */
const MARS_SHIPS_END = 8;
const MARS_SHIPS_CAPS = [[0.6, 'MARINE SHIPS INBOUND', 'Earth has noticed the SP-1', 3.2], [4.0, 'THE DUST HAS NOTICED TOO', '', 3.0]];
function marsShip(ctx, x, y, s, rot, t){
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  csGlow(ctx, -70, 0, 60, '#FFB070', 0.8);
  ctx.fillStyle = '#FF9A4A'; ctx.beginPath(); ctx.moveTo(-60, -8); ctx.lineTo(-120 - 30 * Math.sin(t * 20), 0); ctx.lineTo(-60, 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7A8294'; ctx.beginPath(); ctx.moveTo(70, 0); ctx.lineTo(30, -22); ctx.lineTo(-56, -26); ctx.lineTo(-64, 0); ctx.lineTo(-56, 26); ctx.lineTo(30, 22); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#3A4458'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#3B5B92'; ctx.fillRect(-50, -4, 100, 8); ctx.fillStyle = '#DDE3EC'; ctx.fillRect(-20, -26, 12, 52);
  ctx.fillStyle = '#7FD8FF'; ctx.beginPath(); ctx.ellipse(40, 0, 16, 7, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#4A5468'; ctx.beginPath(); ctx.moveTo(-30, -24); ctx.lineTo(-62, -52); ctx.lineTo(-52, -24); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(-30, 24); ctx.lineTo(-62, 52); ctx.lineTo(-52, 24); ctx.closePath(); ctx.fill();
  fdSeams(ctx, [10, -22, 10, 22, -36, -25, -36, 25, 30, -14, -50, -14, 30, 14, -50, 14], 'rgba(40,48,64,.5)', 1.2); fdRivets(ctx, -48, -20, 24, -20, 9, 1); fdRivets(ctx, -48, 20, 24, 20, 9, 1);
  ctx.fillStyle = '#C8E8FF'; for (let k = 0; k < 4; k++) ctx.fillRect(-44 + k * 14, -12, 6, 4);              /* portholes */
  fdLamp(ctx, -60, -50, 2.4, '#FF4A3A', Math.sin(t * 5) > 0); fdLamp(ctx, -60, 50, 2.4, '#4AFF7A', Math.sin(t * 5) > 0); fdLamp(ctx, 66, 0, 2, '#FFFFFF', Math.sin(t * 3) > 0.3);
  ctx.restore();
}
function marsShipsScene(ctx, t){
  const gy = 560;
  marsLand(ctx, t, gy, 0, true);
  for (let k = 0; k < 4; k++){                                                        /* the ships come in from the top right, one after another */
    const t0 = 0.3 + k * 0.7, u = csC((t - t0) / 5.5, 0, 1); if (t < t0) continue;
    const x = csLerp(1450 - k * 60, 380 + k * 190, u), y = csLerp(-60 + k * 20, 330 + k * 24, Math.pow(u, 0.8));
    for (let j = 1; j < 9; j++){ ctx.globalAlpha = 0.22 * (1 - j / 9); ctx.fillStyle = '#E8B890'; ctx.beginPath(); ctx.arc(x + j * 26, y - j * 14, 9 + j * 3, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
    marsShip(ctx, x, y, 0.7 - k * 0.04, 0.4, t + k);
  }
  const rise = csSm(3.5, 5.0, t);                                                      /* dust aliens on the ridge turn toward the sky */
  for (let k = 0; k < 14; k++){
    const x = 120 + k * 84 + (k % 3) * 14, y = gy + 8 + (k % 4) * 18, s = 0.7 + (k % 3) * 0.2, h = 18 + rise * 16 * s;
    ctx.fillStyle = '#2A0E08'; ctx.beginPath(); ctx.ellipse(x, y - h * 0.5, 12 * s, h * 0.7, 0, 0, TAU); ctx.fill();
    for (const sd of [-1, 1]) lkLN(ctx, [x + sd * 8 * s, y - h * 0.4, x + sd * 16 * s, y], 2 * s, '#2A0E08');
    csGlow(ctx, x - 3, y - h * 0.7, 6, '#FFD0A0', 0.5 + 0.5 * rise); csGlow(ctx, x + 3, y - h * 0.7, 6, '#FFD0A0', 0.5 + 0.5 * rise);
    ctx.fillStyle = 'rgba(200,110,70,.35)'; for (let i = 0; i < 3; i++){ const a = (t * 0.8 + i / 3 + k * 0.13) % 1; ctx.globalAlpha = 0.5 * (1 - a); ctx.beginPath(); ctx.arc(x + Math.sin(k + i) * 10, y - a * h * 1.2, 2 + a * 3, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;   /* dust trickling off them as they stand */
  }
  fdMotes(ctx, { n: 30, seed: 27200, t: t, v: 0.03, r: 1.4, a: 0.4, col: '#E8A880', wob: 40 });                      /* fine dust in the red air */
}
MARS_FILMS.mships = {
  end: MARS_SHIPS_END, starts: [0, 2, 4, 6, 0, 0, 0, 0], scene: marsShipsScene,
  over(ctx, t){
    const v = ctx.createRadialGradient(640, 360, 300, 640, 360, 780); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(60,0,0,' + (0.35 + 0.1 * Math.sin(t * 5)) + ')'); ctx.fillStyle = v; ctx.fillRect(0, 0, CS_W, CS_H);
    marsFilmCaps(ctx, MARS_SHIPS_CAPS, t, '#7FD8FF');
    const f = marsFilmFade([], MARS_SHIPS_END, t); if (f > 0.005){ ctx.fillStyle = 'rgba(0,0,0,' + f + ')'; ctx.fillRect(0, 0, CS_W, CS_H); }
  },
  cues: [[0.3, () => SFX.whoosh()], [1.0, () => SFX.whoosh()], [1.7, () => SFX.boom()], [2.4, () => SFX.whoosh()], [4.2, () => SFX.boss()]]
};
/* ---- film 3 (15 s): the SP-1 lifts off the red plain and flies home ---- */
const MARS_HOME_T = { B: 5.5, C: 11, D: 16, E: 22, END: 29 };
const MARS_HOME_CAPS = [
  [0.8, 'LIFTOFF', 'The SP-1 leaves the red plain', 3.2],
  [6.0, 'THE LONG WAY HOME', 'Mars shrinks behind her', 3.6],
  [11.6, 'EARTH', 'Home is a blue light ahead', 3.4],
  [16.5, 'THE OLD AIRFIELD', 'The same strip, the same long grass', 3.4],
  [22.4, 'THE UNDERGROUND CITY', 'She has an idea', 3.0],
  [25.4, 'THE LAB', 'A place to open the vial', 3.0]
];
/* the new lab in the Underground Giraffe City: a frame, then walls, then glass, a lamp and a bench; p is how much of it has been built (0 to 1) */
function marsLab(ctx, x, y, p, t){
  const w = 380, h = 250;
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(x - w / 2 + 8, y - 6, w, 14);
  const a = csSm(0, 0.3, p), b = csSm(0.25, 0.6, p), c = csSm(0.55, 0.85, p), d = csSm(0.8, 1, p);
  ctx.strokeStyle = '#8A6A44'; ctx.lineWidth = 7; ctx.globalAlpha = a;                      /* the timber frame going up */
  ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2, y - h * a); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y - h * a); ctx.moveTo(x, y); ctx.lineTo(x, y - h * a); ctx.moveTo(x - w / 2, y - h * a); ctx.lineTo(x + w / 2, y - h * a); ctx.stroke(); ctx.globalAlpha = 1;
  if (b > 0.01){ ctx.fillStyle = '#6A5A4A'; ctx.fillRect(x - w / 2 + 4, y - h * b + 4, w - 8, h * b - 4); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 2; for (let k = 1; k < 5; k++){ ctx.beginPath(); ctx.moveTo(x - w / 2 + 4, y - h * b * k / 5); ctx.lineTo(x + w / 2 - 4, y - h * b * k / 5); ctx.stroke(); } }
  if (c > 0.01){ ctx.fillStyle = 'rgba(160,230,200,' + (0.22 * c) + ')'; ctx.fillRect(x - w / 2 + 28, y - 190, 120, 110 * c); ctx.fillRect(x + w / 2 - 148, y - 190, 120, 110 * c); ctx.strokeStyle = '#C8E8D8'; ctx.lineWidth = 3; ctx.globalAlpha = c; ctx.strokeRect(x - w / 2 + 28, y - 190, 120, 110); ctx.strokeRect(x + w / 2 - 148, y - 190, 120, 110); ctx.globalAlpha = 1;
    ctx.fillStyle = '#2A3A32'; ctx.fillRect(x - 40, y - 120 * c, 80, 120 * c); }
  if (c > 0.3){ ctx.globalAlpha = c; ctx.strokeStyle = '#5A4A3A'; ctx.lineWidth = 2; ctx.beginPath(); for (let k = 0; k < 5; k++){ ctx.moveTo(x - w / 2 + 4, y - 30 - k * 44); ctx.lineTo(x + w / 2 - 4, y - 30 - k * 44); } ctx.stroke(); ctx.globalAlpha = 1; }   /* plank seams */
  if (d > 0.01){
    ctx.globalAlpha = d;
    for (let k = 0; k < 3; k++){ const fx = x - w / 2 + 60 + k * 34; ctx.fillStyle = 'rgba(200,255,200,.35)'; ctx.fillRect(fx, y - 92, 14, 22); ctx.fillStyle = k === 1 ? '#9BE86A' : '#7AD8FF'; ctx.fillRect(fx + 2, y - 84, 10, 14); }   /* flasks on the bench */
    ctx.fillStyle = '#2E5A2A'; ctx.beginPath(); ctx.arc(x + w / 2 - 30, y - 18, 16, Math.PI, TAU); ctx.fill(); ctx.fillStyle = '#8A5A3A'; ctx.fillRect(x + w / 2 - 40, y - 18, 20, 18);   /* a potted plant */
    ctx.fillStyle = '#E8E0C8'; ctx.fillRect(x - w / 2 + 160, y - 160, 50, 34); ctx.strokeStyle = '#4A3A2A'; ctx.lineWidth = 1; ctx.beginPath(); for (let k = 0; k < 4; k++){ ctx.moveTo(x - w / 2 + 166, y - 152 + k * 7); ctx.lineTo(x - w / 2 + 200, y - 152 + k * 7); } ctx.stroke();   /* a chart pinned to the wall */
    ctx.fillStyle = '#4A3A2A'; ctx.fillRect(x - w / 2 + 40, y - 70, 150, 12); ctx.fillRect(x - w / 2 + 50, y - 58, 8, 58); ctx.fillRect(x - w / 2 + 172, y - 58, 8, 58);
    csGlow(ctx, x + w / 2 - 60, y - 200, 70, '#FFE0A0', 0.5); fillCircle(ctx, x + w / 2 - 60, y - 200, 9, '#FFF0C0');
    csText(ctx, 'LAB', x, y - h - 16, 26, '#E8F4E0', 'center', '800'); ctx.globalAlpha = 1;
  }
}
function marsHomeScene(ctx, t){
  const T = MARS_HOME_T;
  if (t < T.B){
    const u = t, gy = 560, lift = csSm(1.2, 5.2, u);
    marsLand(ctx, t, gy + lift * 420, u * 6, false);
    const py = gy - 44 * 1.3 - lift * 520, px = 640 + lift * 120;
    if (u < 4.8) for (let k = 0; k < 12; k++){ const a = (u * 0.9 + k / 12) % 1; ctx.globalAlpha = 0.4 * (1 - a) * (1 - lift); ctx.fillStyle = '#D89A74'; ctx.beginPath(); ctx.arc(px - 120 + (k - 6) * 36 * (0.5 + a), gy + lift * 420 - 6 - a * 24, 14 + a * 30, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
    hmPlane(ctx, { x: px, y: py, s: 1.3, build: 4, t: t, rot: -0.35 * lift, gear: lift < 0.15, flame: 60 + 100 * lift, core: 0.9, pilot: 1, bare: false });
  } else if (t < T.C){
    const u = t - T.B, p = csSm(0, 5.5, u);
    ctx.fillStyle = '#02040C'; ctx.fillRect(0, 0, CS_W, CS_H); csStars(ctx, 1, t, u * 30, 0);
    marsPlanet(ctx, csLerp(260, 40, p), csLerp(480, 650, p), csLerp(170, 60, p));
    csEarth(ctx, csLerp(1130, 940, p), csLerp(200, 240, p), csLerp(30, 120, p), t * 0.05, t, false);
    hmPlane(ctx, { x: 600, y: 360 + Math.sin(t * 1.4) * 8, s: 1.1, build: 4, t: t, rot: 0.02, flame: 80, core: 0.9, pilot: 1, bare: false });
  } else if (t < T.D){
    const u = t - T.C, p = csSm(0, 5, u);
    ctx.fillStyle = '#02040C'; ctx.fillRect(0, 0, CS_W, CS_H); csStars(ctx, 1 - 0.5 * p, t, u * 20, 0);
    csEarth(ctx, csLerp(900, 760, p), csLerp(260, 330, p), csLerp(120, 330, p), t * 0.05, t, false);
    hmPlane(ctx, { x: csLerp(520, 420, p), y: 380, s: csLerp(1.1, 0.8, p), build: 4, t: t, rot: 0.02, flame: 70, core: 0.9, pilot: 1, bare: false });
  } else if (t < T.E){                                                                  /* the SP-1 lands on the old airfield and she steps out, helmet off */
    const u = t - T.D, land = csSm(0, 3.0, u), gy = 566, PS = 1.5;
    afSavanna(ctx, t, gy, 0); ctx.fillStyle = '#4A4650'; ctx.fillRect(0, gy, CS_W, 24); ctx.fillStyle = '#6A6670'; ctx.fillRect(0, gy, CS_W, 5);
    ctx.fillStyle = '#F4C040'; for (let x = 20; x < CS_W; x += 120) ctx.fillRect(x, gy + 12, 60, 4); fdCracks(ctx, { n: 12, seed: 27500, y0: gy + 4, y1: gy + 20, col: 'rgba(20,16,20,.4)' });
    for (let x = 30; x < CS_W; x += 150) fdLamp(ctx, x, gy - 2, 2.4, '#FFD060', Math.sin(t * 2 + x) > -0.5);
    const py = csLerp(120, gy - 44 * PS, land);
    hmPlane(ctx, { x: 760, y: py, s: PS, build: 4, t: t, rot: 0.1 * (1 - land), gear: land > 0.7, flame: land < 0.9 ? 40 + 80 * (1 - land) : 0, core: 0.6, pilot: u > 4.2 ? 1 - csSm(4.2, 4.8, u) : 1, bare: u > 3.6, canopy: csBump(u, 3.4, 99, 0.7) });
    if (u > 4.4) csGiraffe(ctx, { x: csLerp(800, 1000, csSm(4.4, 5.5, u)), y: gy + 22, s: 0.66, face: 1, walk: u * 8, moving: u < 5.4, neck: 0.25, head: 0.1, bare: true, boots: false });
  } else {                                                                              /* the Underground Giraffe City, and the lab going up */
    const u = t - T.E, p = csSm(0.4, 4.4, u);
    hmCityBack(ctx, t);
    [[180, 0.6, 1, 1], [330, 0.56, 2, 1], [1130, 0.62, 3, -1], [1230, 0.5, 4, -1]].forEach((c, i) => csGiraffe(ctx, Object.assign({ x: c[0], y: 616, s: c[1], face: c[3], walk: t * 1.2 + i, moving: false, neck: 0.28 + 0.1 * Math.sin(t * 0.9 + i), head: 0.1, bare: true, boots: false }, HM_COATS[c[2]])));
    marsLab(ctx, 760, 616, p, t);
    const gx = csLerp(-100, 520, csSm(0, 3.0, u)), hold = csSm(4.6, 5.6, u);
    csGiraffe(ctx, { x: gx, y: 616, s: 0.9, face: 1, walk: u * 6, moving: u < 3.0, neck: 0.3 + 0.2 * hold, head: 0.1, bare: true, boots: false });
    if (p > 0.9){ const vx = csLerp(gx + 34, 700, hold), vy = csLerp(616 - 200, 616 - 90, hold); marsVial(ctx, vx, vy, 0.2, t, 0.5 + 0.4 * hold); }
  }
}
MARS_FILMS.marshome = {
  end: MARS_HOME_T.END, starts: [0, MARS_HOME_T.B, MARS_HOME_T.C, MARS_HOME_T.D, MARS_HOME_T.E, 0, 0, 0], scene: marsHomeScene,
  over(ctx, t){
    const v = ctx.createRadialGradient(640, 360, 300, 640, 360, 780); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.4)'); ctx.fillStyle = v; ctx.fillRect(0, 0, CS_W, CS_H);
    marsFilmCaps(ctx, MARS_HOME_CAPS, t, '#FF9A6A');
    const f = marsFilmFade([MARS_HOME_T.B, MARS_HOME_T.C, MARS_HOME_T.D, MARS_HOME_T.E], MARS_HOME_T.END, t); if (f > 0.005){ ctx.fillStyle = 'rgba(0,0,0,' + f + ')'; ctx.fillRect(0, 0, CS_W, CS_H); }
  },
  cues: filmCues([[1.2, () => SFX.zap()], [1.6, () => SFX.boom()], [2.6, () => SFX.whoosh()], [6.4, () => SFX.whoosh()], [17.0, () => SFX.whoosh()], [19.5, () => SFX.boom()], [23.4, () => SFX.click()], [24.6, () => SFX.click()], [25.4, () => SFX.click()], [26.4, () => SFX.click()]], [
    [1.0, () => filmSnd('rumble', 1)], [2.3, () => filmSnd('rumble', 0.7)], [11.4, () => filmSnd('rumble', 0.7)], [12.6, () => filmSnd('wind', 0.6)],          /* liftoff, and coming down through Earth's air */
    [16.6, () => filmSnd('wind', 0.6)], [18.1, () => filmSnd('wind', 0.4)], [22.6, () => filmSnd('slide', 0.7)], [25.6, () => filmSnd('clunk', 0.6)], [27.2, () => filmSnd('hum', 0.9)]])   /* the long grass, the city's door, the lab, the vial */
};

