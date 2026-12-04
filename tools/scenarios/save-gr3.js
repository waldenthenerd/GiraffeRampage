/* GR3 save packing (js/core/01b-savepack.js): a known-answer test that pins the format, round trips, the fast-then-repack write path, damage handling and the old formats.
   Run: node tools/qa-cloud.mjs tools/scenarios/save-gr3.js --wait 90000 */
GR.handleAction('splash-go');
var out = { errs: [] }; window.addEventListener('error', function(e){ out.errs.push(e.message); });
try {
  var KEY = GRSave.key;
  /* 1. the golden code: this exact object has always packed to exactly this text. If this fails the model changed, and every GR3 save in the wild would stop loading. */
  var gold = { gold: 123456, best: 98765, gear: { 'herdhide:cape': 1, 'sunforged:weapon': 1 }, ach: { first_kill: 1761400000000 }, name: 'Glimmer ’ é 😀', list: [1, 2.5, -3, null, true, false] };
  var GOLDEN = 'GR3:MV{sY#nq++&5#=KLK$Z#4OE7(ILkW@_F^H(:{[c2a|8=T)2_[sLy\'aQK@i%.Hvr`8Do)0V;l|dr@{l|:B25>`-=c6R*L,';
  out.golden = GRSave.encode(gold) === GOLDEN;
  out.goldenReads = JSON.stringify(GRSave.decode(GOLDEN)) === JSON.stringify(gold);
  out.alphabet = /^GR3:[#-\[\]-~]+$/.test(GOLDEN);                                                       /* printable ASCII, no quote and no backslash: safe inside a JSON string */
  /* 2. a big save made from the game's own tables round trips and is much smaller than GR2 */
  var d = JSON.parse(JSON.stringify(Save.data)), r = 7;
  function rnd(){ r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff; }
  META.forEach(function(m){ d.meta[m.id] = 1 + Math.floor(rnd() * 9); });
  GEAR_SETS.forEach(function(s){ ['cape', 'weapon', 'armor'].forEach(function(p){ d.gear[s.id + ':' + p] = 1; d.gearLv[s.id + ':' + p] = 1 + Math.floor(rnd() * 9); }); });
  ACH.forEach(function(a){ d.ach[a.id] = 1650000000000 + Math.floor(rnd() * 1e11); });
  d.gold = 48213977; d.best = 912345; d.name = 'x\u0000\n\t"\\';
  var big = GRSave.encode(d), fast = GRPack.encodeFast(d);
  out.sizes = { json: JSON.stringify(d).length, gr2: fast.length, gr3: big.length };
  out.bigGr3 = big.indexOf('GR3:') === 0;
  out.bigRound = JSON.stringify(GRSave.decode(big)) === JSON.stringify(d);
  out.smaller = big.length < fast.length * 0.7;
  /* 3. the write path: Save.write stores GR2 at once, flush() repacks the same text as GR3, load reads it back */
  Save.data = Object.assign(Save.data, JSON.parse(JSON.stringify(d))); Save.write();
  out.writeIsFast = /^"GR2:/.test(localStorage.getItem(KEY));
  var before = JSON.stringify(Save.data);
  out.flushed = GRSave.flush() === true;
  var raw = localStorage.getItem(KEY);
  out.nowGr3 = /^"GR3:/.test(raw) && raw.length < before.length * 0.5;
  Save.load(); out.loadGr3 = GRSave.read().gold === 48213977;
  out.loadedSame = out.loadGr3 && Save.data.gold === 48213977 && Save.data.meta[META[0].id] === d.meta[META[0].id] && Save.data.ach[ACH[3].id] === d.ach[ACH[3].id];
  /* a flush with nothing new, or after another writer, leaves storage alone */
  out.flushIdle = GRSave.flush() === false;
  Save.write(); localStorage.setItem(KEY, '{"gold":5}'); out.flushStale = GRSave.flush() === false && localStorage.getItem(KEY) === '{"gold":5}';
  /* 3b. every save comes to rest as GR3: an old GR2 save and an old plain JSON save, once loaded, are repacked as GR3 exactly as they were; a GR3 save is left alone */
  out.autoOn = GRPack.auto === true;
  localStorage.setItem(KEY, JSON.stringify(fast)); Save.load();
  out.gr2Pending = GRPack.pending() === true;
  var t1 = performance.now(); out.gr2Flushed = GRSave.flush() === true; out.repackMs = Math.round(performance.now() - t1);
  out.gr2NowGr3 = /^"GR3:/.test(localStorage.getItem(KEY)) && JSON.stringify(GRSave.read()) === JSON.stringify(GRSave.decode(fast)) && Save.data.gold === 48213977;
  var plain = JSON.stringify({ gold: 4242, best: 12, meta: {}, chapter3Complete: true }); localStorage.setItem(KEY, plain); Save.load();
  out.plainNowGr3 = GRSave.flush() === true && /^"GR3:/.test(localStorage.getItem(KEY)) && JSON.stringify(GRSave.read()) === plain && Save.data.gold === 4242 && Save.data.chapter3Complete === true;
  Save.load(); out.gr3Left = GRPack.pending() === false && GRSave.flush() === false;
  /* 4. old formats still read */
  out.readsGr2 = GRSave.decode(fast).gold === 48213977 && GRSave.decode(JSON.stringify(fast)).gold === 48213977;
  out.readsPlain = GRSave.decode('{"gold":777}').gold === 777;
  /* 5. damage: a changed character, a cut-off code and a lying length all give null, quickly, and a damaged stored save is kept aside, not lost */
  var t0 = performance.now();
  var flip = big.slice(0, 40) + (big.charAt(40) === 'A' ? 'B' : 'A') + big.slice(41);
  out.flipNull = GRSave.decode(flip) === null;
  out.cutNull = GRSave.decode(big.slice(0, big.length - 30)) === null;
  out.lieNull = GRSave.decode('GR3:~~~~~~~~~~') === null && GRSave.decode('GR3:') === null && GRSave.decode('GR3:é') === null;
  out.fast = performance.now() - t0 < 6000;
  localStorage.removeItem(KEY + '_unreadable'); localStorage.setItem(KEY, JSON.stringify(flip)); Save.load();
  out.keptAside = Save.rescued === true && localStorage.getItem(KEY + '_unreadable') === JSON.stringify(flip);
  localStorage.removeItem(KEY + '_unreadable');
  /* 6. the model's tables are not kept after a call (memory): repeated encodes give the same text */
  out.stable = GRSave.encode(gold) === GOLDEN && GRSave.encode(gold) === GOLDEN;
  /* 7. WebAssembly packer (js/core/01c-savepack-wasm.js): same bits as the JavaScript model, so a save packed by either is read by either. The wasm path is optional: if it never compiled, only the JavaScript path is checked and wasmReady says so. */
  out.wasmReady = !!(window.GRWasm && window.GRWasm.ready);
  if (out.wasmReady){
    var WR = window.GRWasm, d2 = JSON.parse(JSON.stringify(d)); d2.gold = 5551234;
    var viaWasm = GRSave.encode(d2), gw2 = GRSave.encode(gold);
    WR.ready = false; var viaJs = GRSave.encode(Object.assign({}, d2, { gold: 5551234, pad: 0 })); viaJs = GRSave.encode(d2);
    var jsGold = GRSave.encode({ gold: 123456, best: 98765, gear: { 'herdhide:cape': 1, 'sunforged:weapon': 1 }, ach: { first_kill: 1761400000000 }, name: 'Glimmer ’ é 😀', list: [1, 2.5, -3, null, true, false] });
    var decJs = JSON.stringify(GRSave.decode(viaWasm)); WR.ready = true;
    var decWasm = JSON.stringify(GRSave.decode(viaJs));
    out.wasmSame = viaWasm === viaJs && gw2 === GOLDEN && jsGold === GOLDEN;
    out.wasmReads = decJs === JSON.stringify(d2) && decWasm === JSON.stringify(d2);
    out.wasmFlip = GRSave.decode(flip) === null && GRSave.decode(big.slice(0, big.length - 30)) === null;
  } else { out.wasmSame = out.wasmReads = out.wasmFlip = true; }
  /* 8. GR4 (read now, written once WRITE4 is turned on): a golden code pins the format, a big save round trips and comes out much smaller than GR3, wasm and JavaScript give the same text, odd numbers survive, damage gives null, and Save.load reads a stored GR4 save */
  var gold4 = { gold: 123456, best: 98765, gear: { 'herdhide:cape': 1, 'sunforged:weapon': 1 }, ach: { first_kill: 1761400000000 }, name: 'Glimmer ’ é 😀', list: [1, 2.5, -3, null, true, false], big: 4294967296123 };
  var GOLDEN4 = 'GR4:P$Y4=&5+\'a%zyByC`\'1IOQ#M0%n7)(.]/~{@*e9R0BI{_CYqi6^lJXRP6dG$BjJ[ab-5xO-VBEd%8i|H_,Hn74Rvd^Syg`p=gh/v2w(U(THbjc#Y>';
  var w4 = window.GRWasm, usedWasm = !!(w4 && w4.ready), e4 = GRSave.encode4(gold4);
  out.golden4 = e4 === GOLDEN4 && JSON.stringify(GRSave.decode(GOLDEN4)) === JSON.stringify(gold4);
  var big4 = GRSave.encode4(d);
  out.gr4Round = big4.indexOf('GR4:') === 0 && JSON.stringify(GRSave.decode(big4)) === JSON.stringify(d);
  out.gr4Smaller = big4.length < big.length * 0.8;
  out.sizes4 = { gr3: big.length, gr4: big4.length, fresh: GRSave.encode4(JSON.parse(JSON.stringify(Save.data))).length };
  if (usedWasm){
    w4.ready = false; GRSave.encode4({ z: 1 }); var js4 = GRSave.encode4(d), jsGold4 = GRSave.encode4({ gold: 123456, best: 98765, gear: { 'herdhide:cape': 1, 'sunforged:weapon': 1 }, ach: { first_kill: 1761400000000 }, name: 'Glimmer ’ é 😀', list: [1, 2.5, -3, null, true, false], big: 4294967296123 });
    var jsRead = JSON.stringify(GRSave.decode(big4)) === JSON.stringify(d); w4.ready = true;
    out.gr4Same = js4 === big4 && jsGold4 === GOLDEN4 && jsRead;
  } else out.gr4Same = true;
  var odd = { a: 0, b: 65535, c: 65536, d: 4294967295, e: 4294967296, f: 1e15, g: 999999999999999, h: 1e16, i: -70000, j: 1.5, k: 0.00012345678, m: '12345678901 "x" \\ é 長', n: [100000, 1700000000000, null, true], o: 1e21, q: { '999999': 8888888888888 } };
  out.gr4Odd = JSON.stringify(GRSave.decode(GRSave.encode4(odd))) === JSON.stringify(odd);
  out.gr4Damage = GRSave.decode(big4.slice(0, 40) + (big4.charAt(40) === 'A' ? 'B' : 'A') + big4.slice(41)) === null && GRSave.decode(big4.slice(0, big4.length - 30)) === null && GRSave.decode('GR4:~~~~~~~~~~') === null && GRSave.decode('GR4:') === null;
  localStorage.setItem(KEY, JSON.stringify(big4)); Save.load();
  out.gr4Loads = Save.data.gold === 48213977 && Save.data.meta[META[0].id] === d.meta[META[0].id] && GRPack.pending() === false && GRSave.flush() === false;
} catch (e) { out.errs.push('threw: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
out.pass = !!(out.golden && out.goldenReads && out.alphabet && out.bigGr3 && out.bigRound && out.smaller && out.writeIsFast && out.flushed && out.nowGr3 && out.loadedSame && out.flushIdle && out.flushStale && out.autoOn && out.gr2Pending && out.gr2Flushed && out.gr2NowGr3 && out.plainNowGr3 && out.gr3Left &&
  out.readsGr2 && out.readsPlain && out.flipNull && out.cutNull && out.lieNull && out.fast && out.keptAside && out.stable && out.golden4 && out.gr4Round && out.gr4Smaller && out.gr4Same && out.gr4Odd && out.gr4Damage && out.gr4Loads && out.wasmReady && out.wasmSame && out.wasmReads && out.wasmFlip && !out.errs.length);
QA.done(out);
