/* minigame-fixes: the six things from the Dec 13 minigame review (js/minigames/44f, 44g, 44h, 44j; the pad's Start in js/ui/41-qol.js).
   Echo Crystals runs to 11 notes so its third star can be earned; a stick, d-pad or the arrows pick a crystal and Space or A plays it; the stick moves the Hack the Grid
   highlight and hops sideways in Lily-Pad Hop; Esc, Start or the window losing focus pauses (the clock stops) and a second Esc or B stops the run; Low-Gravity Bounce
   gives a big bounce only for a press just before landing, not for a held key; the Hack the Grid result says whether the power reached the reactor; and a lily pad
   she has left floats back up.
   Run: node tools/qa-cloud.mjs tools/scenarios/minigame-fixes.js --wait 60000 [--shot x.png --params "view=pause|echo"] */
(function(){
  var out = { errs: [] }; window.addEventListener('error', function(e){ out.errs.push(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno); });
  GR.handleAction('splash-go');
  var P = new URLSearchParams(location.search), DT = 1 / 30;
  function steps(n){ for (var i = 0; i < n; i++) updateMini(DT); }              /* the minigame's own loop, so the pad values set here are not reset by the pad poll */
  function tap(code){ Input.keys[code] = true; steps(1); Input.keys[code] = false; steps(1); }
  function pad(x, y, btn){ Input.padOn = true; Input.padX = x; Input.padY = y; Input.padBtn = !!btn; steps(1); Input.padX = 0; Input.padY = 0; Input.padBtn = false; steps(1); }
  function begin(ch){ Save.data.mini.last = 0; Save.data['chapter' + ch + 'Complete'] = true; startMini(ch, null, 'menu'); G.mini.phase = 'play'; return G.mini; }
  function untilInput(m){ for (var k = 0; k < 600 && m.mode !== 'input' && !m.over; k++) steps(1); }
  try {
    Save.reset(); Settings.autoPause = true;
    /* 1. Echo Crystals: a perfect song runs to 11 notes and earns three stars */
    var e = begin(11), guard = 0;
    while (e.phase === 'play' && guard++ < 6000){ if (e.mode === 'input') tap('Digit' + (e.seq[e.idx] + 1)); else steps(1); }
    out.echoEleven = e.score === 11 && MINI_STAR[11].t[1] === 11 && e.stars === 3;
    /* 2. a controller (or the arrows and Space) plays Echo Crystals, moves the grid's highlight and hops sideways */
    e = begin(11); untilInput(e); e.seq[0] = 3;
    pad(1, 0); out.echoPick = e.sel === 3 && e.selOn === true;
    pad(0, 0, true); out.echoPlay = e.idx === 1 && e.lives === 3;
    tap('ArrowLeft'); out.echoArrow = e.sel === 2;
    var gr = begin(12); gr.cur = { c: 0, r: 0 };
    pad(1, 0); pad(0, 1); var before = gr.tiles[1][1]; pad(0, 0, true);
    out.gridPad = gr.cur.c === 1 && gr.cur.r === 1 && gr.tiles[1][1] === hgRot(before);
    var li = begin(3); steps(2); pad(-1, 0); out.lilyPadLeft = li.to.c === 1 && li.to.r === 0;
    Input.padOn = false;
    /* 3. pausing: Esc pauses and the clock stops, Space carries on, losing focus and Start pause too, a second Esc (or B) stops the run */
    var b = begin(8); steps(10); var t0 = b.time;
    miniEscape(); steps(30); out.escPauses = b.paused === true && b.phase === 'play' && b.time === t0 && G.state === 'mini';
    tap('Space'); steps(3); out.spaceResumes = b.paused === false && b.time > t0;
    window.dispatchEvent(new Event('blur')); out.blurPauses = b.paused === true;
    miniPauseToggle(); out.startToggles = b.paused === false; miniPauseToggle(); out.startPauses = b.paused === true;
    renderMini(CTX); out.pauseDraws = true;
    if (P.get('view') === 'pause'){ renderMini(CTX); QA.done(out); return; }
    miniEscape(); out.secondEscStops = b.phase !== 'play' && b.abandon === true;
    /* 4. Low-Gravity Bounce: holding Space never gives a big bounce; a press just before landing does */
    var m = begin(8), g = miniGeom(), gy = g.H * 0.82, bigs = 0, lands = 0, wasBig = 0;
    m.nm = 999; Input.keys.Space = true; steps(1);
    for (var k = 0; k < 150; k++){ m.nm = 999; var vy = m.p.vy; steps(1); if (vy > 0 && m.p.vy < 0){ lands++; if (m.big > 0) bigs++; } }
    Input.keys.Space = false; steps(1);
    out.holdNoBig = lands >= 2 && bigs === 0;
    for (k = 0; k < 200 && !wasBig; k++){
      m.nm = 999;
      if (m.p.vy > 0 && m.p.y > gy - 40 * g.s && !Input.keys.Space){ Input.keys.Space = true; }
      vy = m.p.vy; steps(1);
      if (vy > 0 && m.p.vy < 0){ wasBig = m.big > 0 ? 1 : -1; }
    }
    Input.keys.Space = false; steps(1);
    out.pressBig = wasBig === 1;
    /* 5. the Hack the Grid result says the power did not reach the reactor, not a tile count against a goal */
    gr = begin(12); steps(2); endMini(false); showMiniResult();
    var txt = (typeof OV !== 'undefined' && OV ? OV : document.body).textContent;
    out.gridResult = /did not reach the reactor/.test(txt) && !/\(goal \d+\)/.test(txt) && !/tiles powered \(goal/.test(txt);
    hideOverlay();
    /* 6. a lily pad she has left floats back up */
    li = begin(3); steps(2); li.rows[0][1].stand = 1.0; li.rows[0][1].on = true; steps(15);
    out.lilyRecover = li.rows[0][1].stand < 0.8 && li.rows[0][2].stand > 0.3;
    if (P.get('view') === 'echo'){ e = begin(11); untilInput(e); pad(1, 0); renderMini(CTX); QA.done(out); return; }
    G.mini = null; G.state = 'menu';
  } catch (err) { out.errs.push('threw: ' + err.message + ' ' + (err.stack || '').split('\n')[1]); }
  var need = ['echoEleven', 'echoPick', 'echoPlay', 'echoArrow', 'gridPad', 'lilyPadLeft', 'escPauses', 'spaceResumes', 'blurPauses', 'startToggles', 'startPauses', 'pauseDraws', 'secondEscStops', 'holdNoBig', 'pressBig', 'gridResult', 'lilyRecover'];
  out.missing = need.filter(function(k){ return out[k] !== true; });
  out.pass = out.errs.length === 0 && out.missing.length === 0;
  QA.done(out);
})();
