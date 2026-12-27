/* local-addons: your own add-ons from the top-level addons/ folder (js/core/49-local-addons.js): where it looks, the listing and addons.txt readers,
   loading files in order, the example add-on and addonWrap (off is the original game, on is the add-on), a file that throws, one that registers nothing,
   a missing one, a repeated id, the "Local" tag and the note on the Add-ons page, markup in an add-on's name, description, lock or file name shown as text, and that nothing is looked for away from this computer.
   Run: node tools/qa-cloud.mjs tools/scenarios/local-addons.js --wait 60000 [--shot x.png --params "view=page|file"] */
GR.handleAction('splash-go'); Ach.check = function(){ return []; };
var ON_PURPOSE = /oops|fixtures|registered twice/;                    /* the errors this check makes on purpose (a file that throws, a repeated id) */
var out = { errs: [], expectedErrors: ON_PURPOSE.source }; window.addEventListener('error', function(e){ if (!ON_PURPOSE.test(e.message + e.filename)) out.errs.push(e.message); });
function finish(){
  out.pass = out.errs.length === 0 && ['here', 'listing', 'listTxt', 'loaded', 'tagged', 'offIsOriginal', 'onCheers', 'thrown', 'noReg', 'missing', 'dupe', 'gameGoesOn', 'row', 'note', 'fileNote', 'offNote', 'wrapBad', 'wrapThrows', 'escaped'].every(function(k){ return out[k] === true; });
  var v = QA.params.view;
  if (v === 'page'){ showAddons(); }
  else if (v === 'file'){ LOCAL_ADDONS.state = 'file'; showAddons(); }
  QA.done(out);
}
try {
  out.here = localAddonsHere() === 'local';                                        /* the test server is 127.0.0.1 */
  /* python's http.server listing: only plain .js files directly in the folder, in name order */
  var listing = '<ul><li><a href="examples/">examples/</a></li><li><a href="zeta.js">zeta.js</a></li><li><a href="README.md">README.md</a></li><li><a href="my%20idea.js">my idea.js</a></li><li><a href="/addons/alpha.js">alpha.js</a></li><li><a href="zeta.js">zeta.js</a></li><li><a href="../js/x.js">x</a></li></ul>';
  out.listing = JSON.stringify(localAddonsFromListing(listing)) === JSON.stringify(['alpha.js', 'my idea.js', 'zeta.js']);
  out.listTxt = JSON.stringify(localAddonsFromList('# mine\nb.js\n\n  a.js  # first\nsub/c.js\nnotes.txt\n')) === JSON.stringify(['b.js', 'a.js']);
  out.wrapBad = (function(){ try { addonWrap('x', 'noSuchFunctionHere', function(){}); return false; } catch (e) { return /no game function/.test(e.message); } })();
  var base0 = startWave;
  localAddonsLoad(['addons/examples/wave-cheer.js', 'tools/scenarios/fixtures/addon-throws.js', 'tools/scenarios/fixtures/addon-noreg.js', 'tools/scenarios/fixtures/missing.js', 'addons/examples/wave-cheer.js'], '/').then(function(L){
    try {
      var a = addonById('wavecheer');
      out.loaded = L.state === 'done' && !!a && L.files.length === 5 && L.files[0].ok === true && L.files[0].ids[0] === 'wavecheer';
      out.tagged = !!a && a.local === 'addons/examples/wave-cheer.js' && a.tag === 'silly';
      var errOf = function(f){ return L.errors.filter(function(e){ return e.file.indexOf(f) >= 0; }).map(function(e){ return e.why; }).join(' | '); };
      out.thrown = /oops/.test(errOf('addon-throws')) && !!addonById('brokenone');                /* it registered before it threw: it is listed, and the error is shown */
      out.noReg = window.__noRegLoaded === true && /did not call addonRegister/.test(errOf('addon-noreg'));
      out.missing = /could not be loaded/.test(errOf('missing.js'));
      out.dupe = /registered twice/.test(L.errors.map(function(e){ return e.why; }).join(' '));      /* the same file again: its id is taken */
      out.wrapped = startWave !== base0;
      /* off: the original game, no cheer; on: a cheer over her head */
      addonSet('wavecheer', false); GR.startRun(1); G.enemies.length = 0; G.texts.length = 0; startWave(2);
      out.offIsOriginal = !G.texts.some(function(t){ return /Bring it on|Next!|Is that all|Here we go|Ready!/.test(t.txt || t.text || ''); }) && G.wave === 2;
      addonSet('wavecheer', true); G.texts.length = 0; startWave(3);
      out.onCheers = G.wave === 3 && G.texts.some(function(t){ return /Here we go again/.test(t.txt || t.text || ''); });
      addonSet('wavecheer', false); addonSet('brokenone', false);
      out.gameGoesOn = G.state === 'playing' || G.state === 'levelup';
      /* a wrapper that throws: the original runs instead (once, even when the wrapper had already called it), the add-on is switched off and the error is listed */
      window.__wrapMe = function(x){ return x + 1; }; window.__wrapN = 0; window.__wrapAfter = function(){ window.__wrapN++; return 'ran'; };
      addonRegister({ id: 'wrapthrows', name: 'Wrap throws', tag: 'silly', def: true }); addonRegister({ id: 'wrapafter', name: 'Wrap after', tag: 'silly', def: true });
      addonWrap('wrapthrows', '__wrapMe', function(base, x){ throw new Error('oops in a wrapper'); });
      addonWrap('wrapafter', '__wrapAfter', function(base){ base(); throw new Error('oops after base'); });
      var wasOn = addonOn('wrapthrows') && addonOn('wrapafter'), r1 = window.__wrapMe(1), r2 = window.__wrapAfter(), whys = LOCAL_ADDONS.errors.map(function(e){ return e.why; }).join(' ');
      out.wrapThrows = wasOn && r1 === 2 && r2 === 'ran' && window.__wrapN === 1 && !addonOn('wrapthrows') && !addonOn('wrapafter') && Save.data.addons.wrapthrows === 0 &&
        /oops in a wrapper/.test(whys) && /oops after base/.test(whys) && window.__wrapMe(5) === 6;
      hideOverlay(); G.state = 'menu';
      /* an add-on whose name, description, lock and file name hold markup: shown as text, never as tags */
      var mk = addonRegister({ id: 'markupname', name: '<b id="mkName">Bold</b> & co', desc: 'A <i id="mkDesc">desc</i> "quoted"', tag: 'silly', needs: function(){ return false; }, lock: '<u id="mkLock">never</u>' });
      mk.local = 'addons/<s id="mkFile">odd</s>.js';
      showAddons();
      var mkRow = document.querySelector('[data-a="addon-t-markupname"]'), mkTxt = mkRow ? mkRow.parentNode.textContent : '';
      out.escaped = !!mkRow && !document.querySelector('#mkName,#mkDesc,#mkLock,#mkFile') && mkTxt.indexOf('<b id="mkName">Bold</b> & co') >= 0 && mkTxt.indexOf('<i id="mkDesc">desc</i> "quoted"') >= 0 &&
        mkTxt.indexOf('<u id="mkLock">never</u>') >= 0 && mkTxt.indexOf('<s id="mkFile">odd</s>') >= 0 && !!document.querySelector('[data-a="addon-t-wavecheer"]');
      var row = document.querySelector('[data-a="addon-t-wavecheer"]');
      out.row = !!row && /Local/.test(row.parentNode.textContent);
      var note = document.querySelector('.addonlocal');
      out.note = !!note && /wave-cheer\.js/.test(note.textContent) && /oops/.test(note.textContent) && /could not be loaded/.test(note.textContent);
      hideOverlay(); G.state = 'menu';
      var st = LOCAL_ADDONS.state; LOCAL_ADDONS.state = 'file'; out.fileNote = /python3 -m http\.server/.test(localAddonsNoteHTML());
      LOCAL_ADDONS.state = 'off'; out.offNote = localAddonsNoteHTML() === ''; LOCAL_ADDONS.state = st;
    } catch (e) { out.errs.push('threw: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
    finish();
  });
} catch (e) { out.errs.push('threw: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); finish(); }
