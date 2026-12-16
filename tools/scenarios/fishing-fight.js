/* fishing-fight: the third part of the fishing (js/sea/44zzy-fishing-fight.js). The fight after the hook (hold to wind in, the line snaps when it is too tight, the fish comes in
   only while she winds), how each of the 35 kinds pulls, conditions (dawn, midday, rain, storm, fog) and the daily spots at sea, the catch card, the mounted fish at home,
   auto-recast, the Cast-again key, the way to the tackle shop, and the sounds. There are no real timers: fishTick is called by hand. */
(function(){
  var out = { errs: [] }; window.addEventListener('error', function(e){ out.errs.push(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno); });
  GR.handleAction('splash-go'); Ach.check = function(){ return []; };
  Town.fixHour = 21; Town.fixWeather = 'clear';                 /* the hour and the weather change the fight and the bites: pin them so a run at midday or in a storm does not change the numbers */
  function tick(n){ for (var i = 0; i < n; i++) fishTick(0.03); }
  function key(code){ window.dispatchEvent(new KeyboardEvent('keydown', { code: code, bubbles: true, cancelable: true })); }
  function pier(){ Town.d = 'harbour'; G.state = 'town'; Fg.sea = false; townShowFishing(); }
  function cast(id){ fishCast(); Fg.fish = FISH.filter(function(f){ return f.id === id; })[0]; tick(200); return Fg.phase === 'bite'; }
  function hook(){ Fg.pos = Fg.zone + Fg.w / 2; fishReel(); return Fg.phase === 'fight'; }
  try {
    /* 2 every kind has a way of fighting, and they differ */
    out.how = FISH.every(function(f){ return !!FISH_HOW[f.id] && !!FISH_BEHAVE[FISH_HOW[f.id]]; }) && Object.keys(FISH_BEHAVE).every(function(k){ return FISH.some(function(f){ return FISH_HOW[f.id] === k; }); });
    out.pulls = Object.keys(FISH_BEHAVE).every(function(k){ var lo = 9, hi = -9; for (var t = 0; t < 12; t += 0.05){ var v = fishPullAt(k, t); lo = Math.min(lo, v); hi = Math.max(hi, v); } return lo >= 0 && hi <= 1 && (k === 'limp' || hi - lo > 0.2); });
    out.boot = fishBehave(FISH.filter(function(f){ return f.id === 'boot'; })[0]).str < 0.5;

    /* 1 the hook, then the fight */
    Save.data = JSON.parse(JSON.stringify(DEFAULT_SAVE)); Save.data.town = { n: {}, fish: {}, fishBook: {} }; townData().n.fights = 99; pier();
    out.fightHtml = !!document.getElementById('fightUi') && document.getElementById('fightUi').style.display === 'none';
    out.bite = cast('sardine'); out.hooked = hook() && document.getElementById('fightUi').style.display === 'block' && document.getElementById('fishBar').style.display === 'none' && /Hooked/.test(document.getElementById('fishMsg').textContent);
    /* holding all the time snaps the line */
    Fg.hold = true; var n = 0; while (Fg.phase === 'fight' && n++ < 400) fishTick(0.03); out.snaps = Fg.phase === 'idle' && /snapped/.test(document.getElementById('fishMsg').textContent) && fishLog().sardine === undefined;
    /* never winding loses the fish */
    out.bite2 = cast('sardine'); hook(); Fg.hold = false; n = 0; while (Fg.phase === 'fight' && n++ < 800) fishTick(0.03); out.shakes = Fg.phase === 'idle' && /shook the hook|got away/.test(document.getElementById('fishMsg').textContent) && !fishLog().sardine;
    /* winding with care wins, and the tension never goes past safe for long */
    out.bite3 = cast('sardine'); hook(); n = 0; var topTen = 0; while (Fg.phase === 'fight' && n++ < 4000){ Fg.hold = Fg.ten < 0.55 || (Fg.pull < 0.3 && Fg.ten < 0.8); fishTick(0.03); topTen = Math.max(topTen, Fg.ten); }
    out.wins = fishLog().sardine === 1 && /You caught/.test(document.getElementById('fishMsg').textContent) && !!Fg.last;
    /* the line: a better one takes more strain */
    function tenAfter(lineI){ fishTackle().k.line = lineI; cast('sardine'); hook(); Fg.str = 1; Fg.hold = true; for (var i = 0; i < 12; i++) fishTick(0.03); var t = Fg.ten; Fg.hold = false; fishResult(false); return t; }
    var kk = []; FISH.slice(0, 22).forEach(function(f){ fishLog()[f.id] = 1; }); var t1 = tenAfter(0), t3 = tenAfter(2);
    out.betterLine = t3 < t1 && fishTackle().k.line === 2; fishTackle().k.line = 0;

    /* 9 the catch card */
    delete fishLog().minnow; fishBook().minnow = 0; pier(); cast('minnow'); hook(); n = 0; while (Fg.phase === 'fight' && n++ < 4000){ Fg.hold = Fg.ten < 0.55 || (Fg.pull < 0.3 && Fg.ten < 0.8); fishTick(0.03); }
    var card = OV.querySelector('.fcatch'); out.card = !!card && /Minnow/i.test(card.textContent) && /new kind/.test(card.textContent) && /gold/.test(card.textContent) && /scale/.test(card.textContent) && !!OV.querySelector('canvas[data-fc]');
    var cv = OV.querySelector('canvas[data-fc]'), px = cv ? cv.getContext('2d').getImageData(0, 0, 84, 48).data : [], ink = 0; for (var q = 3; q < px.length; q += 4) if (px[q] > 0) ink++; out.cardPaints = ink > 200;
    out.cardGoes = (cast('minnow'), !OV.querySelector('.fcatch'));

    /* the numbers of the fight, played by four kinds of player (a fixed seed): holding all the time never wins, mashing wins easy fish only, a careful player wins, a better kit helps and is quicker */
    FISH.forEach(function(f){ fishLog()[f.id] = 1; }); townData().n.fights = 99; pier();
    var seed = 777; function rnd(){ seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
    var POL = {
      greedy: function(){ return true; },
      mash: function(st){ if (st.t <= 0){ st.hold = rnd() < 0.5; st.t = 0.12 + rnd() * 0.15; } st.t -= 0.03; return st.hold; },
      expert: function(st){ st.h.push(Fg.ten); var o = st.h.length > 4 ? st.h[st.h.length - 5] : 0.3; return o < 0.64; }
    };
    function bout(id, pol, kit){
      var f = FISH.filter(function(x){ return x.id === id; })[0], k = fishTackle(); k.k.rod = kit; k.k.line = kit; Fg.fish = f; Fg.k = fishTackle(); Fg.phase = 'bite'; fightStart();
      var st = { t: 0, hold: false, h: [] }, i = 0, res = null, rf = fishResult; fishResult = function(w){ res = w; Fg.phase = 'idle'; };
      while (Fg.phase === 'fight' && i < 3000){ Fg.hold = POL[pol](st); fightTick(0.03); i++; } fishResult = rf; return { win: res === true, secs: i * 0.03 };
    }
    function rate(id, pol, kit){ var w = 0, tt = 0, N = 10; for (var j = 0; j < N; j++){ var r = bout(id, pol, kit); w += r.win ? 1 : 0; tt += r.secs; } return { win: w / N, secs: tt / N }; }
    var bal = {}; ['sardine', 'eel', 'coelacanth'].forEach(function(id){ bal[id] = { greedy: rate(id, 'greedy', 0), mash: rate(id, 'mash', 0), expert: rate(id, 'expert', 0), top: rate(id, 'expert', 2) }; });
    out.balance = JSON.stringify(Object.keys(bal).map(function(id){ return id + ' ' + ['greedy', 'mash', 'expert', 'top'].map(function(k){ return k + '=' + Math.round(bal[id][k].win * 100) + '%@' + bal[id][k].secs.toFixed(1); }).join(' '); }));
    out.greedyLoses = ['sardine', 'eel', 'coelacanth'].every(function(id){ return bal[id].greedy.win === 0 && bal[id].greedy.secs < 2.5; });
    out.mashEasyOnly = bal.sardine.mash.win >= 0.4 && bal.eel.mash.win <= 0.5 && bal.coelacanth.mash.win <= 0.1;
    out.carefulWins = bal.sardine.expert.win >= 0.95 && bal.eel.expert.win >= 0.9 && bal.coelacanth.expert.win >= 0.8;
    out.lengths = bal.sardine.expert.secs >= 2.5 && bal.sardine.expert.secs <= 8 && bal.coelacanth.expert.secs >= 8 && bal.coelacanth.expert.secs <= 25;
    out.kitHelps = bal.coelacanth.top.secs < bal.coelacanth.expert.secs && bal.eel.top.secs < bal.eel.expert.secs && bal.eel.mash.win <= 0.6;
    /* the first fights teach: a calm start, a hint that follows what she does, and a clean fight pays more */
    townData().n.fights = 0; pier(); cast('sardine'); hook();
    out.teachOn = Fg.teach === true && Fg.grace > 1 && townData().n.fights === 1 && /Hold the Reel/.test(document.getElementById('fgHint').textContent);
    Fg.hold = true; for (var ti = 0; ti < 20; ti++) fishTick(0.03); out.teachHint = /Winding|Careful|LET GO/.test(document.getElementById('fgHint').textContent);
    Fg.ten = 0.95; fightDraw(); out.teachHot = /LET GO/.test(document.getElementById('fgHint').textContent) && document.getElementById('fgHint').className.indexOf('hot') >= 0;
    Fg.hold = false; Fg.phase = 'idle'; clearInterval(Fg.iv); Fg.iv = 0;
    townData().n.fights = 99; pier(); cast('sardine'); hook(); out.teachOff = Fg.teach === false;
    var coin = townCoin(), gold1, gold2; Fg.phase = 'idle'; clearInterval(Fg.iv); Fg.iv = 0;
    function goldFor(peak){ pier(); cast('sardine'); hook(); Fg.str = 0.5; Fg.peak = peak; Fg.prog = 1; Fg.ten = 0.3; Fg.hold = true; fightTick(0.03); return Fg.last; }
    var cleanL = goldFor(0.5), dirtyL = goldFor(0.95);
    out.cleanPays = !!cleanL && cleanL.clean === true && !!dirtyL && dirtyL.clean === false && cleanL.scl - (cleanL.rec ? 1 : 0) === dirtyL.scl - (dirtyL.rec ? 1 : 0) + 1 &&        /* a new length record adds a scale of its own, whichever catch it falls on */
       /clean fight/.test(fishCatchHTML(cleanL));

    /* 5 conditions */
    var keepH = Town.fixHour, keepW = Town.fixWeather;
    Town.fixWeather = 'clear'; Town.fixHour = 6; var dawn = fishCond('pier'); Town.fixHour = 12.5; var noon = fishCond('pier'); Town.fixHour = 22; var night = fishCond('pier');
    out.dawn = dawn.wait < 1 && dawn.rare > 1 && /Dawn/.test(dawn.msg); out.noon = noon.wait > 1 && /midday/.test(noon.msg); out.night = night.rare > 1 && /Night/.test(night.msg);
    Town.fixHour = 12.5; Town.fixWeather = 'storm'; var sto = fishCond('pier'); Town.fixWeather = 'rain'; var rn = fishCond('pier'); Town.fixWeather = 'fog'; var fg = fishCond('pier');
    out.weather = sto.size > 1 && sto.pull > 1 && rn.wait < 1 && fg.rare > 1;
    Town.fixWeather = 'storm'; Fg.sea = false; fishPanel(); out.condLine = /Storm/.test(OV.innerHTML);
    Town.fixWeather = 'clear'; Town.fixHour = 12.5; cast('sardine'); out.waitScaled = Fg.wait >= 1 * 1.3 - 1e-9 && Fg.wait <= 3.2 * 1.3 + 1e-9; Fg.phase = 'idle'; clearInterval(Fg.iv); Fg.iv = 0;
    var szRoll = function(){ var s = 0; for (var i = 0; i < 400; i++) s += fishRollLen(FISH[0], 1); return s / 400; };
    Town.fixWeather = 'clear'; var base = szRoll(); Town.fixWeather = 'storm'; var big = szRoll(); out.stormBigger = big > base; Town.fixHour = keepH; Town.fixWeather = keepW;

    /* 6 spots */
    Fg.fixDay = 20000; var sp = fishSpots(), kinds = {}; sp.forEach(function(s){ kinds[s.k] = (kinds[s.k] | 0) + 1; });
    out.spots = sp.length >= 6 && kinds.hot === 1 && kinds.shoal >= 1 && kinds.wreck >= 1 && kinds.edge >= 1;
    out.wet = sp.every(function(s){ var t = seaTypeAt(s.x, s.y); return t === SEA_DEEP || t === SEA_WATER || t === SEA_SHALLOW || t === SEA_REEF; });
    out.same = JSON.stringify(fishSpots()) === JSON.stringify(sp); Fg.fixDay = 20001; out.newDay = JSON.stringify(fishSpots()) !== JSON.stringify(sp); Fg.fixDay = 20000;
    var hot = sp.filter(function(s){ return s.k === 'hot'; })[0];
    var sd = seaData(); sd.own.skiff = 1; sd.sel = 'skiff'; G.state = 'menu'; seaStart('harbour'); GR.step(1 / 60);
    Sea.x = hot.x; Sea.y = hot.y; Sea.v = 0; Sea.thr = 0; Sea.nearDock = ''; GR.step(1 / 60); GR.step(1 / 60);
    Town.fixHour = 22; Town.fixWeather = 'clear'; var inHot = fishSpotAt(Sea.x, Sea.y); out.inSpot = !!inHot && inHot.k === 'hot'; Fg.sea = true; var c = fishCond('deep'); out.hotCond = c.rare >= 2.5 && c.wait < 0.5 && c.scales === 2 && /HOT SPOT/.test(c.msg) && c.spot === inHot;
    Sea.x = hot.x + SPOT_R + 80; out.outSpot = !fishSpotAt(Sea.x, Sea.y) && fishCond('deep').scales === 1; Sea.x = hot.x; out.pierNoSpot = fishCond('pier').spot === null;
    GR.render(); G.state = 'sail'; GR.render(); out.drawsSea = true; Fg.sea = false;
    /* only charted spots show on the sea chart */
    var hc = Math.floor(hot.x / SEA_MAP_C) + Math.floor(hot.y / SEA_MAP_C) * SEA_MAP_N, arcs = 0, arc0 = CTX.arc;
    CTX.arc = function(){ arcs++; return arc0.apply(this, arguments); };
    Sea.seen.fill(0); seaDrawMap(CTX, G.W, G.H, 1); var a0 = arcs; arcs = 0; Sea.seen[hc] = 1; seaDrawMap(CTX, G.W, G.H, 1); var a1 = arcs; CTX.arc = arc0;
    out.chartSeen = a1 === a0 + 1;
    /* the town coin grows faster than it did: 80 at the start, 3 times the old value after all 13 chapters */
    var keepCh = {}; for (var cc = 1; cc <= 13; cc++){ keepCh[cc] = Save.data['chapter' + cc + 'Complete']; Save.data['chapter' + cc + 'Complete'] = false; }
    var c0 = townCoin(); for (cc = 1; cc <= 3; cc++) Save.data['chapter' + cc + 'Complete'] = true; var c3 = townCoin(); for (cc = 1; cc <= 13; cc++) Save.data['chapter' + cc + 'Complete'] = true; var c13 = townCoin();
    for (cc = 1; cc <= 13; cc++) Save.data['chapter' + cc + 'Complete'] = keepCh[cc];
    out.coinGrows = c0 === 80 && c3 === 468 && c13 === 3360;
    key('KeyM'); out.mapOk = true;
    var btn = document.getElementById('castBtn'); if (btn){ btn.style.display = 'flex'; btn._on = true; GR.step(1 / 60); out.btnLabel = /Cast a line/.test(btn.textContent) && /\(F\)|\(/.test(btn.textContent) && /HOT SPOT/.test(btn.textContent); } else out.btnLabel = false;
    G.state = 'menu'; Sea.on = false;

    /* 8 mounted at home */
    var T = townData(); T.fishBook = { sardine: 20, carp: 60, oarfish: 300, trout: 40, minnow: 5, coelacanth: 150 };
    var m = fishMounts(); out.mounts = m.length === 4 && m[0].f.id === 'oarfish' && m[1].f.id === 'coelacanth' && m.every(function(x, i){ return i === 0 || m[i - 1].score >= x.score; });
    out.mountSig = /fmoarfish300,coelacanth150/.test(TOWN_DIST.in_myhome.sig()); townGo('in_myhome', 400, 1); GR.step(1 / 60); GR.render(); out.homePaints = Town.d === 'in_myhome';
    T.fishBook = {}; out.noMounts = fishMounts().length === 0;

    /* 10 auto-recast, Cast again, the way to the tackle shop */
    Save.data.town.fishAuto = false; pier(); out.autoBtn = /Auto-recast: off/.test(OV.innerHTML); GR.handleAction('fish-auto'); out.autoOn = fishAutoOn() === true && /Auto-recast: on/.test(OV.innerHTML) && Save.data.town.fishAuto === true;
    cast('sardine'); hook(); n = 0; while (Fg.phase === 'fight' && n++ < 4000){ Fg.hold = Fg.ten < 0.55 || (Fg.pull < 0.3 && Fg.ten < 0.8); fishTick(0.03); }
    out.recastSet = Fg.recastAt > Fg.clock && /Cast again/.test(OV.innerHTML);
    for (var i = 0; i < 200 && Fg.phase === 'idle'; i++) GR.step(0.05); out.recasts = Fg.phase === 'wait';
    Fg.phase = 'idle'; clearInterval(Fg.iv); Fg.iv = 0; GR.handleAction('fish-auto'); out.autoOff = !fishAutoOn();
    /* a key still held from the fight does not cast again: repeats are ignored and a fresh press waits a moment after the catch */
    pier(); cast('sardine'); hook(); n = 0; while (Fg.phase === 'fight' && n++ < 4000){ Fg.hold = Fg.ten < 0.55 || (Fg.pull < 0.3 && Fg.ten < 0.8); fishTick(0.03); }
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', repeat: true, bubbles: true, cancelable: true })); out.repeatIgnored = Fg.phase === 'idle';
    key('Space'); out.lockHolds = Fg.phase === 'idle'; for (var li = 0; li < 40; li++) GR.step(0.05); key('Space'); out.lockEnds = Fg.phase === 'wait'; Fg.phase = 'idle'; clearInterval(Fg.iv); Fg.iv = 0;
    pier(); key('Space'); out.spaceCasts = Fg.phase === 'wait'; Fg.phase = 'idle'; clearInterval(Fg.iv); Fg.iv = 0;
    pier(); key('KeyF'); out.fCasts = Fg.phase === 'wait'; Fg.phase = 'idle'; clearInterval(Fg.iv); Fg.iv = 0;
    pier(); showFishBook(); out.shopBtn = /fish-shop/.test(OV.innerHTML); GR.handleAction('fish-shop'); out.shopGo = Town.d === 'in_tackle' && Town.back && Town.back.d === 'harbour';

    /* the tackle shop has a keeper, two things to find and two errands that follow fishing */
    var tn = townData().n; tn.fishCaught = 4; tn.fishClean = 1; var e1 = TOWN_ERR_BY_ID.cl1, e2 = TOWN_ERR_BY_ID.cl2;
    out.shopKeeper = TOWN_DIST.in_tackle.npcs[0] === 'cleat' && TOWN_NPCS.cleat.d === 'in_tackle' && TOWN_NPC_LIST.indexOf('cleat') >= 0 && townInItems('in_tackle').length === 2 && townInItems('in_tackle').every(function(it){ return it.d === 'harbour' && !!TOWN_ITEM_BY_ID[it.id]; });
    var n1 = townNeed(e1), n2 = townNeed(e2); out.errandsCount = n1.cur === 4 && n1.max === 10 && n2.cur === 1 && n2.max === 3; tn.fishCaught = 10; tn.fishClean = 3; out.errandsDone = townNeed(e1).cur === 10 && townNeed(e2).cur === 3;
    pier(); cast('sardine'); hook(); Fg.str = 0.5; Fg.peak = 0.4; Fg.prog = 1; Fg.hold = true; var kc = tn.fishCaught | 0, kk2 = tn.fishClean | 0; fightTick(0.03); out.countersGrow = (tn.fishCaught | 0) === kc + 1 && (tn.fishClean | 0) === kk2 + 1;

    /* a controller: A casts, hooks and (held) winds in, B closes; at sea A casts when the boat is still */
    var fake = { connected: true, id: 'fake', axes: [0, 0, 0, 0], buttons: [] }; for (var bi = 0; bi < 17; bi++) fake.buttons.push({ pressed: false, value: 0 });
    var realPads = navigator.getGamepads; navigator.getGamepads = function(){ return [fake]; };
    function press(i, on){ fake.buttons[i].pressed = on; fake.buttons[i].value = on ? 1 : 0; Pad.poll(0.03); }
    townData().n.fights = 99; pier(); Fg.castLock = 0;
    press(0, true); out.padCasts = Fg.phase === 'wait'; press(0, false);
    Fg.fish = FISH.filter(function(f){ return f.id === 'sardine'; })[0]; tick(200); out.padBite = Fg.phase === 'bite';
    Fg.pos = Fg.zone + Fg.w / 2; press(0, true); press(0, false); out.padHooks = Fg.phase === 'fight';
    press(0, true); out.padHolds = Fg.hold === true; press(0, false); out.padReleases = Fg.hold === false;
    /* a pad that is only plugged in leaves Space (and the Reel button) in charge, and the hint says Space */
    Input.padUsed = false; key('Space'); Pad.poll(0.03); Pad.poll(0.03); out.padIdleSpaceHolds = Fg.hold === true && !Input.padUsed;
    var tch = Fg.teach; Fg.teach = true; Fg.ft = 0; Fg.prog = 0.1; Fg.ten = 0.3; Fg.hold = false; fightDraw(); out.padIdleHint = /Space/.test(document.getElementById('fgHint').textContent); Fg.teach = tch; Fg.hold = true;
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', bubbles: true })); Pad.poll(0.03); out.padIdleSpaceLets = Fg.hold === false;
    Fg.phase = 'idle'; clearInterval(Fg.iv); Fg.iv = 0; pier(); press(1, true); press(1, false); out.padBackPier = !Town.panel;
    var hs = fishSpots().filter(function(s){ return s.k === 'hot'; })[0]; sd.own.skiff = 1; sd.sel = 'skiff'; G.state = 'menu'; seaStart('harbour'); GR.step(1 / 60);
    Sea.x = hs.x; Sea.y = hs.y; Sea.v = 0; Sea.thr = 0; Sea.nearDock = ''; GR.step(1 / 60); GR.step(1 / 60);
    press(0, true); press(0, false); out.padSeaOpens = G.state === 'fishing' && Fg.sea === true;
    press(1, true); press(1, false); out.padSeaCloses = G.state === 'sail' && !Fg.sea; Sea.on = false; G.state = 'menu';
    navigator.getGamepads = realPads; Input.padUsed = false; Input.padOn = false;
    /* no casting at sea with a shark close (the panel stops the sea, so it would bite the moment she closed it); one swimming off does not count */
    sd.own.skiff = 1; sd.sel = 'skiff'; G.state = 'menu'; seaStart('harbour'); GR.step(1 / 60); Sea.v = 0; Sea.thr = 0; Sea.sharks = [];
    var okNone = fishSeaOk(); Sea.sharks = [{ x: Sea.x + 150, y: Sea.y, a: Math.PI, st: 'lunge', t: 0, ph: 0, tail: 0 }];
    var okNear = fishSeaOk(), opensNear = fishSeaOpen(); Sea.sharks[0].st = 'flee'; var okFlee = fishSeaOk(); Sea.sharks[0].st = 'stalk'; Sea.sharks[0].x = Sea.x + 600; var okFar = fishSeaOk();
    out.sharkBlocksCast = okNone && !okNear && opensNear === false && G.state === 'sail' && okFlee && okFar; Sea.sharks = []; Sea.on = false; G.state = 'menu';
    /* the tackle shop says what the line does in the fight now, not the old seconds */
    out.lineSays = TK_STATIONS.line.says.every(function(t){ return !/seconds/.test(t); }) && /strain/.test(TK_STATIONS.line.blurb);
    /* every chapter played in the waves has its far-off calls (the moon, chapter 8, is silent on purpose), and each plays without throwing */
    out.farCalls = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18].every(function(ch){ if (!MIX_FAR[ch]) return false; try { Mix.far(MIX_FAR[ch]); return true; } catch (e) { return false; } });

    /* the Guide has topics for fishing (once she has been to the Harbor), Trophies and Play together */
    var keepFish = townData().fish; townData().fish = {}; delete townData().vis.harbour; var g0 = guideTopicsHTML(); townData().vis.harbour = 1; townData().fish = keepFish; var g1 = guideTopicsHTML();
    out.guideTopics = g0.indexOf('data-topic="fishing"') < 0 && g1.indexOf('data-topic="fishing"') >= 0 && g1.indexOf('data-topic="trophies"') >= 0 && g1.indexOf('data-topic="together"') >= 0 && /hot spot/.test(g1) && /gear bench/.test(g1) && /snaps/.test(g1);
    Input.padUsed = true; var gp = guideTopicsHTML(); Input.padUsed = false; out.guidePad = /hold<\/b> <b>A<\/b>/.test(gp);

    /* 3 sound never throws */
    out.sounds = ['cast', 'splash', 'bite', 'hook', 'reel', 'warn', 'snap', 'lost', 'catch'].every(function(k){ try { fishSound(k, FISH[3]); return true; } catch (e) { return false; } });
  } catch (e) { out.errs.push('threw: ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 3).join(' | ')); }
  var need = ['padIdleSpaceHolds', 'padIdleHint', 'padIdleSpaceLets', 'sharkBlocksCast', 'lineSays', 'farCalls', 'greedyLoses', 'mashEasyOnly', 'carefulWins', 'lengths', 'kitHelps', 'teachOn', 'teachHint', 'teachHot', 'teachOff', 'cleanPays', 'how', 'pulls', 'boot', 'fightHtml', 'bite', 'hooked', 'snaps', 'bite2', 'shakes', 'bite3', 'wins', 'betterLine', 'card', 'cardPaints', 'cardGoes', 'dawn', 'noon', 'night', 'weather', 'condLine', 'waitScaled', 'stormBigger', 'spots', 'wet', 'same', 'newDay', 'inSpot', 'hotCond', 'outSpot', 'pierNoSpot', 'drawsSea', 'chartSeen', 'coinGrows', 'btnLabel', 'mounts', 'mountSig', 'homePaints', 'noMounts', 'autoBtn', 'autoOn', 'recastSet', 'recasts', 'autoOff', 'repeatIgnored', 'lockHolds', 'lockEnds', 'spaceCasts', 'fCasts', 'shopBtn', 'shopGo', 'sounds', 'guideTopics', 'guidePad', 'shopKeeper', 'errandsCount', 'errandsDone', 'countersGrow', 'padCasts', 'padBite', 'padHooks', 'padHolds', 'padReleases', 'padBackPier', 'padSeaOpens', 'padSeaCloses'];
  out.failed = need.filter(function(k){ return out[k] !== true; });
  out.pass = out.errs.length === 0 && out.failed.length === 0;
  QA.done(out);
})();
