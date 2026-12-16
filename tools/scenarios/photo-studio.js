/* photo-studio: the Dec 15 polish review of the photo studio (js/photo/44n-photo-studio.js, 44p-photo-share.js). Remove all asks first and Keep them
   keeps everything; doing anything else drops the question. A photo opened from the album in her current outfit stays her own look, one saved in another
   outfit says it is the outfit she wore then (only a pasted code is "from the shared photo"). Bikes and boards are under Vehicles, not Things. Tilt and
   Remove on her say why not, and Tilt back undoes Tilt. Saving the same photo twice keeps one copy. Select next and the arrow buttons pick and move
   things with the keys and a controller.
   Run: node tools/qa-cloud.mjs tools/scenarios/photo-studio.js --wait 60000 [--touch --w 390 --h 844] [--shot out.png] */
(function(){
  var out = { errs: [] }; window.addEventListener('error', function(e){ out.errs.push(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno); });
  GR.handleAction('splash-go'); Ach.check = function(){ return []; };
  function txt(sel){ var el = document.querySelector(sel); return el ? el.textContent : ''; }
  function act(k){ GR.handleAction('ward-photo-act-' + k); }
  function btn(a){ return document.querySelector('[data-a="' + a + '"]'); }
  function key(code){ window.dispatchEvent(new KeyboardEvent('keydown', { code: code, key: code === 'Space' ? ' ' : code, bubbles: true, cancelable: true })); window.dispatchEvent(new KeyboardEvent('keyup', { code: code, key: code, bubbles: true })); }
  try {
    Save.data.album = []; G.state = 'menu'; PHOTO.items = []; PHOTO.sel = -2; PHOTO.look = null; PHOTO.tab = 'scene';
    GR.handleAction('ward-photo');
    out.opened = !!document.getElementById('photoCv') && !!btn('ward-photo-act-tiltback') && !!btn('ward-photo-act-next');

    /* 1 Remove all asks first */
    act('clear'); out.clearEmptySays = /nothing in the picture/.test(txt('#photoMsg')) && !PHOTO.clearAsk;
    GR.handleAction('ward-photo-fx-sparkles'); GR.handleAction('ward-photo-fx-hearts'); GR.handleAction('ward-photo-fx-pow');
    act('clear'); out.clearAsks = PHOTO.items.length === 3 && PHOTO.clearAsk && /Remove all 3 things/.test(txt('#photoAct')) && !!btn('ward-photo-act-clearyes') && !btn('ward-photo-act-smaller');
    out.clearFocusKeep = document.activeElement === btn('ward-photo-act-clearkeep');
    act('clearkeep'); out.clearKeep = PHOTO.items.length === 3 && !PHOTO.clearAsk && !!btn('ward-photo-act-clear');
    act('clear'); PHOTO.sel = 0; act('bigger'); out.clearDropped = PHOTO.items.length === 3 && !PHOTO.clearAsk && !!btn('ward-photo-act-smaller');
    act('clear'); act('clearyes'); out.clearYes = PHOTO.items.length === 0 && PHOTO.sel === -2 && !PHOTO.clearAsk && !!btn('ward-photo-act-clear');

    /* 4 Tilt and Remove on her; Tilt back */
    PHOTO.sel = -1; photoDraw(); act('rotate'); out.herTiltSays = /cannot be tilted/.test(txt('#photoMsg'));
    act('delete'); out.herRemoveSays = /cannot be removed/.test(txt('#photoMsg'));
    out.herSelText = /pose tilts her/.test(txt('#photoSel'));
    GR.handleAction('ward-photo-fx-stars'); var it = PHOTO.items[0];
    act('rotate'); act('rotate'); act('tiltback'); act('tiltback'); out.tiltBackStraight = it.r === 0;
    act('tiltback'); out.tiltBackOtherWay = Math.abs(it.r - (Math.PI * 2 - 0.26)) < 1e-6;
    act('rotate'); out.tiltBackRound = it.r === 0;

    /* 6 keys and a controller: Select next and the arrows */
    PHOTO.items = []; PHOTO.sel = -2; showPhoto(); GR.handleAction('ward-photo-fx-sparkles'); PHOTO.sel = -2; photoDraw();
    btn('ward-photo-act-next').focus(); key('Space'); out.keyNextHer = PHOTO.sel === -1;
    key('Space'); out.keyNextItem = PHOTO.sel === 0;
    key('Space'); out.keyNextWraps = PHOTO.sel === -1;
    var gx = PHOTO.gx; btn('ward-photo-act-right').focus(); key('Space'); out.keyMovesHer = PHOTO.gx === gx + 24 && PHOTO.moved;
    PHOTO.sel = 0; var y0 = PHOTO.items[0].y, x0 = PHOTO.items[0].x;
    var gp = navigator.getGamepads, pressed = false;
    navigator.getGamepads = function(){ return [{ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, function(_, i){ return { pressed: i === 0 && pressed, value: i === 0 && pressed ? 1 : 0 }; }) }]; };
    try {
      btn('ward-photo-act-down').focus(); Pad.prev = []; pressed = true; Pad.poll(1 / 60); pressed = false; Pad.poll(1 / 60);
      out.padMovesItem = PHOTO.items[0].y === y0 + 24 && PHOTO.items[0].x === x0;
    } finally { navigator.getGamepads = gp; }
    PHOTO.sel = -2; act('left'); out.moveNeedsSel = /Select next/.test(txt('#photoMsg'));

    /* 3 bikes and boards under Vehicles */
    PHOTO.tab = 'fx'; showPhoto();
    var html = document.querySelector('.photobody').innerHTML, vi = html.indexOf('>Vehicles<'), ti = html.indexOf('>Things<');
    var vehPart = vi >= 0 ? html.slice(vi, ti > vi ? ti : undefined) : '', thingPart = ti >= 0 ? html.slice(ti, html.indexOf('>Stickers<') > ti ? html.indexOf('>Stickers<') : undefined) : '';
    out.wheelsInVehicles = /ward-photo-fx-wheels_skate/.test(vehPart) && /ward-photo-fx-wheels_bike/.test(vehPart) && !/wheels_/.test(thingPart);

    /* 5 no duplicates in the album */
    PHOTO.tab = 'scene'; showPhoto();
    GR.handleAction('ward-photo-albsave'); var n1 = Save.data.album.length;
    GR.handleAction('ward-photo-albsave'); out.albumNoDup = n1 === 1 && Save.data.album.length === 1 && /already in the album/.test(txt('#photoMsg'));
    GR.handleAction('ward-photo-fx-hearts'); GR.handleAction('ward-photo-albsave'); out.albumChanged = Save.data.album.length === 2;

    /* 2 her own photo is not "shared" */
    GR.handleAction('ward-photo-albopen-0');
    out.ownNotShared = PHOTO.look === null && !/shared photo/.test(txt('#overlay')) && !btn('ward-photo-ownlook');
    var other = photoLookNow(), diff = { s: (other.s + 1) % 4, p: other.p, t: other.t, g: other.g, hat: other.hat, boot: other.boot, hc: other.hc, bc: other.bc };
    PHOTO.look = diff; var oldCode = photoToCode(); PHOTO.look = null;
    Save.data.album.push({ c: oldCode, t: Date.now() });
    GR.handleAction('ward-photo-albopen-' + (Save.data.album.length - 1));
    out.oldOutfitSaid = !!PHOTO.look && PHOTO.lookFrom === 'album' && /when this photo was saved/.test(txt('#overlay')) && !/shared photo/.test(txt('#overlay')) && /Use her outfit from now/.test(txt('#overlay'));
    GR.handleAction('ward-photo-ownlook'); out.ownLookBack = PHOTO.look === null && PHOTO.lookFrom === '';
    document.getElementById('photoCode').value = oldCode; GR.handleAction('ward-photo-opencode');
    out.friendShared = !!PHOTO.look && PHOTO.lookFrom === 'code' && /from the shared photo/.test(txt('#overlay'));
    PHOTO.look = null; PHOTO.lookFrom = ''; Save.data.album = [];
    PHOTO.tab = 'scene'; showPhoto(); GR.handleAction('ward-photo-fx-sparkles'); GR.handleAction('ward-photo-fx-pow'); act('clear');      /* the asking row, for a screenshot */
  } catch (e) { out.errs.push('threw: ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 3).join(' | ')); }
  var need = ['opened', 'clearEmptySays', 'clearAsks', 'clearFocusKeep', 'clearKeep', 'clearDropped', 'clearYes', 'herTiltSays', 'herRemoveSays', 'herSelText', 'tiltBackStraight',
    'tiltBackOtherWay', 'tiltBackRound', 'keyNextHer', 'keyNextItem', 'keyNextWraps', 'keyMovesHer', 'padMovesItem', 'moveNeedsSel', 'wheelsInVehicles', 'albumNoDup', 'albumChanged',
    'ownNotShared', 'oldOutfitSaid', 'ownLookBack', 'friendShared'];
  out.failed = need.filter(function(k){ return out[k] !== true; });
  out.pass = out.errs.length === 0 && out.failed.length === 0;
  QA.done(out);
})();
