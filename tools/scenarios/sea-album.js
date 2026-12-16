/* sea-album: the eighth polish review, at sea and in the photo album. Leaving the sea: Esc, the Leave button under the compass (a fresh press, not a finger
   sliding onto it) and a controller's Start or B, but not the B that closes the fishing panel. The shark scene: Esc skips it (after two seconds) instead of
   leaving, she is towed in and billed, and keys reach the town afterwards; anything that docks her mid-scene finishes it the same way. Losing the window's
   focus zeroes the throttle. The fish, crab and corn shops count up to the real satchel size. The album book after deletes opens on a spread that has
   pages. The photo packing numbers show only with the testing panel loaded (on the website package there is none).
   Run: node tools/qa-cloud.mjs tools/scenarios/sea-album.js --wait 60000 [--touch --w 390 --h 844] */
(function(){
  var out = { errs: [] }; window.addEventListener('error', function(e){ out.errs.push(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno); });
  GR.handleAction('splash-go'); Ach.check = function(){ return []; };
  Save.data.chapter4Complete = true;                                                   /* the Harbor opens after Chapter 4: without it, docking there lands her in the Square */
  function steps(n, dt){ for (var i = 0; i < n; i++) GR.step(dt || 1 / 30); }
  function key(code){ window.dispatchEvent(new KeyboardEvent('keydown', { code: code, key: code, bubbles: true, cancelable: true })); window.dispatchEvent(new KeyboardEvent('keyup', { code: code, key: code, bubbles: true })); }
  var heard = 0; window.addEventListener('keydown', function(){ heard++; });          /* last in line: it hears a key only when nothing swallowed it */
  function sail(){ var sd = seaData(); sd.own.skiff = 1; sd.sel = 'skiff'; hideOverlay(); Town.panel = false; G.state = 'menu'; Input.mdown = false; seaStart('harbour'); GR.step(1 / 60); return Sea.on && G.state === 'sail'; }
  function sink(){ Sea.x = -300; Sea.y = SEA_W / 2; GR.step(1 / 30); return !!Sea.sunk; }      /* past the edge of the map is the same as a bite */
  function txt(sel){ var el = document.querySelector(sel); return el ? el.textContent : ''; }
  try {
    /* 1 the shark scene */
    Save.data.gold = 100000;
    out.sail = sail(); out.sink = sink();
    var fee = Sea.sunk ? Sea.sunk.fee : -1; out.fee = fee > 0;
    steps(10); key('Escape'); out.escEarly = Sea.on && G.state === 'sail' && !!Sea.sunk && Sea.sunk.t < 2;
    steps(60); key('Escape'); out.escSkips = Sea.on && G.state === 'sail' && !!Sea.sunk && Sea.sunk.t >= 8;
    steps(60); out.towed = !Sea.on && !Sea.sunk && G.state === 'town' && Town.d === 'harbour' && goldInt(Save.data.gold) === 100000 - fee;
    if (!out.towed) out.towedWhy = { on: Sea.on, sunkT: Sea.sunk && Sea.sunk.t, state: G.state, d: Town.d, gold: goldInt(Save.data.gold), fee: fee, paused: G.paused, sub: G.subScreen };   /* what was left when the tow did not happen */
    var h0 = heard; key('KeyD'); out.keysBack = heard === h0 + 1;
    Save.data.gold = 100000; out.sink2 = sail() && sink(); var fee2 = Sea.sunk ? Sea.sunk.fee : -1;
    seaArrive('isle'); out.arriveSettles = !Sea.on && !Sea.sunk && Town.d === 'harbour' && goldInt(Save.data.gold) === 100000 - fee2;
    h0 = heard; key('KeyD'); out.keysBack2 = heard === h0 + 1;

    /* 2 the Leave button */
    out.sail3 = sail(); GR.render();
    var b = Sea.leaveBtn, sc = Math.min(1.2, Math.max(0.8, Math.min(G.H / 600, G.W / 800))), chartTop = G.H - Math.min(150 * sc, G.W * 0.3) - 12 - 18 * sc;
    out.btn = !!b && b.x >= 0 && b.x + b.w <= G.W && b.y >= 88 * sc && b.y + b.h < chartTop;      /* under the compass, above the sea chart, on the screen */
    if (b){
      Input.sx = 5; Input.sy = G.H / 2; Input.mdown = true; GR.step(1 / 60);
      Input.sx = b.x + b.w / 2; Input.sy = b.y + b.h / 2; GR.step(1 / 60); out.slideStays = Sea.on && G.state === 'sail';
      Input.mdown = false; GR.step(1 / 60); Input.mdown = true; GR.step(1 / 60); Input.mdown = false;
      out.tapLeaves = !Sea.on && G.state === 'town' && Town.d === 'harbour';
    }
    /* the finger that tapped Leave is not a tap in town as well: arriving with it still down, over a door, she stays put (it used to walk her
       off, or through the door, depending on who stood nearby, which made tapLeaves fail now and then) */
    townEnter('harbour', 1100, 1); Input.mdown = false; GR.step(1 / 60);
    var hb = TOWN_DIST.harbour.b.filter(function(q){ return q.act || q.to; }).sort(function(p, q){ return Math.abs(p.x - 1100) - Math.abs(q.x - 1100); })[0];
    Input.mdown = true; townEnter('harbour', 1100, 1);
    if (hb){ Input.sx = (hb.x - Town.camX) * townView().sc; Input.sy = G.H / 2; }
    GR.step(1 / 60); out.heldNotTap = !!hb && Town.d === 'harbour' && Town.autoX === undefined && !Town.panel && G.state === 'town';
    Input.mdown = false; GR.step(1 / 60);
    sail(); sink(); GR.render(); out.noBtnInScene = Sea.leaveBtn === null; seaArrive('harbour');

    /* 3 a controller */
    var fake = { connected: true, id: 'fake', axes: [0, 0, 0, 0], buttons: [] }; for (var bi = 0; bi < 17; bi++) fake.buttons.push({ pressed: false, value: 0 });
    var realPads = navigator.getGamepads; navigator.getGamepads = function(){ return [fake]; }; Pad.prev = [];
    var pad = function(i, on){ fake.buttons[i].pressed = on; fake.buttons[i].value = on ? 1 : 0; Pad.poll(1 / 30); };
    try {
      sail(); Pad.poll(1 / 30); pad(9, true); pad(9, false); out.padStart = !Sea.on && G.state === 'town';
      sail(); Pad.poll(1 / 30); pad(1, true); pad(1, false); out.padB = !Sea.on && G.state === 'town';
      sail(); Sea.v = 0; out.fishOpen = fishSeaOpen() && G.state === 'fishing';
      pad(1, true); pad(1, false); out.padBFishing = Sea.on && G.state === 'sail';             /* B closed the panel, and she is still at sea */
      if (Sea.on) seaLeave();
    } finally { navigator.getGamepads = realPads; Input.padUsed = false; Input.padOn = false; Pad.prev = []; }

    /* 4 the window loses focus */
    sail(); Sea.thr = 0.8; steps(45); var v0 = Math.abs(Sea.v);
    window.dispatchEvent(new Event('blur')); out.blurThrottle = Sea.thr === 0;
    steps(120); out.blurDrifts = v0 > 20 && Math.abs(Sea.v) < 5 && Sea.thr === 0;
    if (Sea.sunk) seaArrive('harbour'); seaLeave();

    /* 5 the satchels */
    var sd = seaData(); sd.fishLv = 2; sd.crabLv = 1; sd.fish = 3; sd.crab = 0;
    townShowFishShop(); out.fishCap = seaCap('fish') === 20 && /3 of 20/.test(txt('#overlay .spec')) && !/of 10\b/.test(txt('#overlay .spec'));
    townShowCrabShop(); out.crabCap = /0 of 15/.test(txt('#overlay .spec'));
    sd.fishLv = 0; townShowFishShop(); out.fishCap10 = /3 of 10/.test(txt('#overlay .spec'));
    var fd = farmData(); fd.cornLv = 2; fd.corn = 4; townShowCornShop(); out.cornCap = cornCap() === 20 && /4 of 20/.test(txt('#overlay .spec'));
    fd.cornLv = 0; townClosePanel();

    /* 6 the album book after deletes */
    G.state = 'menu'; PHOTO.tab = 'scene'; GR.handleAction('ward-photo');
    var code = photoToCode(); Save.data.album = []; for (var q = 0; q < 20; q++) Save.data.album.push({ c: code, t: Date.now() });
    BOOK.open = true; BOOK.busy = false; BOOK.s = 2; showBook(); out.bookKeeps = BOOK.s === 2 && document.querySelectorAll('#bookhold .polaroid').length === 4;
    Save.data.album.length = 5; showBook();
    out.bookClamp = BOOK.s === 0 && document.querySelectorAll('#bookhold .polaroid').length === 5 && /Pages 1 and 2 of 2/.test(txt('#bookctl')) && !!document.querySelector('#bookctl [data-a="ward-book-next"][disabled]');
    BOOK.s = 7; Save.data.album.length = 0; showBook(); out.bookEmpty = BOOK.s === 0;
    BOOK.open = false; BOOK.s = 0;

    /* 7 the packing numbers are for whoever works on the game */
    var dev = typeof handleDebugAction === 'function';
    out.devStats = out.devAlbumStats = true;                                                 /* the website package has no testing panel: nothing to show there */
    if (dev){
      G.state = 'menu'; PHOTO.tab = 'scene'; GR.handleAction('ward-photo'); GR.handleAction('ward-photo-getcode');
      out.devStats = /Code length/.test(txt('#photoStats'));
      Save.data.album = [{ c: code, t: Date.now() }]; PHOTO.tab = 'album'; showPhoto(); out.devAlbumStats = /characters of data/.test(txt('#overlay'));
    }
    var hd = window.handleDebugAction; if (dev) window.handleDebugAction = undefined;
    try {
      G.state = 'menu'; PHOTO.tab = 'scene'; GR.handleAction('ward-photo'); GR.handleAction('ward-photo-getcode');
      var ta = document.getElementById('photoCode');
      out.playerNoStats = !document.getElementById('photoStats') && !/Code length|plain JSON/.test(txt('#overlay')) && !!ta && ta.value.length > 10;
      GR.handleAction('ward-photo-opencode'); out.playerOpenNoStats = !document.getElementById('photoStats') && !/Code length|plain JSON/.test(txt('#overlay'));
      Save.data.album = [{ c: code, t: Date.now() }]; PHOTO.tab = 'album'; showPhoto();
      out.playerAlbumNoStats = /1 of 48 photos saved/.test(txt('#overlay')) && !/characters of data|plain JSON/.test(txt('#overlay'));
    } finally { if (dev) window.handleDebugAction = hd; }
    out.panelBack = !dev || typeof handleDebugAction === 'function';
  } catch (e) { out.errs.push('threw: ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 3).join(' | ')); }
  var need = ['sail', 'sink', 'fee', 'escEarly', 'escSkips', 'towed', 'keysBack', 'sink2', 'arriveSettles', 'keysBack2', 'sail3', 'btn', 'slideStays', 'tapLeaves', 'heldNotTap', 'noBtnInScene',
    'padStart', 'padB', 'fishOpen', 'padBFishing', 'blurThrottle', 'blurDrifts', 'fishCap', 'crabCap', 'fishCap10', 'cornCap', 'bookKeeps', 'bookClamp', 'bookEmpty',
    'devStats', 'devAlbumStats', 'playerNoStats', 'playerOpenNoStats', 'playerAlbumNoStats', 'panelBack'];
  out.failed = need.filter(function(k){ return out[k] !== true; });
  out.pass = out.errs.length === 0 && out.failed.length === 0;
  QA.done(out);
})();
