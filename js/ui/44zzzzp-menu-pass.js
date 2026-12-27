'use strict';
/* The main menu, tidied: a top strip (gold and gems on the left; Guide, Add-ons and Settings on the right), the buttons in named groups with a small picture each,
   chapter dots that say what they are and can be pressed, a slide when the chapter changes, a locked chapter shown as a dark shape with a hint and a button to the chapter that opens it, a "latest chapter" button, friendlier lines on a new save, and the world behind the menu in the chosen
   chapter's ground and weather. Everything here works on the menu the earlier files have already built (showMenu is wrapped last), so a button another file adds
   still turns up: one this file does not know simply stays in the column it was put in. */
const MENU_ICONS = { shop: '@t-coin', venus: '@t-x-sulfur', mars: '@t-x-rover', lab: '@t-flask-2', 'fusion-menu': '@t-x-fusion', 'town-enter': '@t-x-cottage', 'co-open': '@t-x-herd',
  bestiary: '@t-x-book', forage: '@t-apple', 'mini-menu': '@t-x-crosshair', gallery: '@t-eye', wardrobe: '@t-x-skin', 'ach-open': '@t-x-medal', help: '@t-x-help', addons: '@t-x-box', settings: '@t-x-cog' };
/* the groups, in order: the menu shows one button for each, and pressing it opens the group (one open at a time). `side` is the column on a wide screen.
   A new page goes in the group it belongs to (add its data-a to `has`), so the menu does not grow with every feature. */
const MENU_GROUPS = [
  { id: 'shops', name: 'Shops and outposts', icon: '@t-coin', side: 'l', has: ['shop', 'venus', 'mars', 'lab', 'fusion-menu'] },
  { id: 'places', name: 'Places', icon: '@t-x-cottage', side: 'l', has: ['town-enter', 'co-open'] },
  { id: 'play', name: 'Things to do', icon: '@t-x-crosshair', side: 'r', has: ['forage', 'mini-menu'] },
  { id: 'books', name: 'Collections', icon: '@t-x-book', side: 'r', has: ['bestiary', 'gallery', 'wardrobe', 'ach-open'] }
];
const MenuUI = { open: '' };                                  /* the open group's id ('' = all closed); the last one open is kept in the save (menuGroup) and opens again next visit */
function menuGroupKeep(){ if (Save.data && Save.data.menuGroup !== MenuUI.open){ Save.data.menuGroup = MenuUI.open; Save.write(); } }
/* Back (Escape, or B on a pad) shuts an open group first, and leaves the focus on its button */
function menuGroupBack(){
  if (G.state !== 'menu' || !MenuUI.open || typeof OV === 'undefined' || !OV.querySelector('.menu2 .mgroup.open')) return false;
  const id = MenuUI.open; MenuUI.open = ''; menuGroupKeep(); SFX.click(); menuGroupSync(OV);
  const b = OV.querySelector('.menu2 [data-a="mg-' + id + '"]'); if (b) try { b.focus({ preventScroll: true }); } catch (e) {}
  return true;
}
function menuGroupHTML(id, name, icon, bs){
  const names = bs.map(function(b){ const t = b.childNodes; for (let k = 0; k < t.length; k++) if (t[k].nodeType === 3 && t[k].textContent.trim()) return t[k].textContent.trim(); return ''; }).filter(Boolean);
  return '<button class="btn ghost mgbtn hasic" data-a="mg-' + id + '" aria-expanded="false"><span class="mbi">' + ico(icon) + '</span>' + name +
    '<small>' + names.join(', ') + '</small><span class="mgcar" aria-hidden="true">\u203A</span></button><div class="mgbody"></div>';
}
function menuGroupSync(root){
  root.querySelectorAll('.menu2 .mgroup').forEach(function(box){
    const on = box.getAttribute('data-g') === MenuUI.open; box.classList.toggle('open', on);
    const b = box.querySelector('.mgbtn'); if (b) b.setAttribute('aria-expanded', on ? 'true' : 'false');
  });
}
const MENU_UTILS = ['help', 'addons', 'settings'];
/* what a button says while its count is still nothing (a new save is not a wall of zeros) */
const MENU_INVITES = { shop: 'Gold from your runs is spent here', lab: 'Mutations to discover', 'town-enter': 'Take a walk around town', bestiary: 'Fills in as you meet creatures and cards',
  'mini-menu': 'Hats and boots to win', wardrobe: 'New coats come with each chapter', 'ach-open': 'Trophies pay out gems' };

function menuLatestChapter(){ let n = 1; for (let i = 1; i <= TOTAL_CHAPTERS; i++) if (chapterUnlocked(i)) n = i; return n; }
function menuChapterDone(ch){ return !!(Save.data && Save.data['chapter' + ch + 'Complete']); }
function menuWalletHTML(){
  const d = Save.data || {};
  return '<div class="mwallet" title="Gold is banked from your runs; gems come from trophies, bosses and minigames">' +
    '<span class="mw gold">' + ico('@t-coin') + '<b>' + fmt(d.gold || 0) + '</b><small>gold</small></span>' +
    '<span class="mw gems">' + ico('@t-x-gem', '#8FE3FF') + '<b>' + fmt(d.gems || 0) + '</b><small>gems</small></span></div>';
}
/* the top strip, the groups and the pictures */
function menuTidy(root){
  const panel = root.querySelector('.panel.menu2'); if (!panel || panel.querySelector('.mtop')) return;
  const L = panel.querySelector('.mside.l'), R = panel.querySelector('.mside.r'), wrap = panel.querySelector('.chwrap'); if (!L || !R || !wrap) return;
  const btn = function(a){ return panel.querySelector('.mside [data-a="' + a + '"]'); };
  panel.querySelectorAll('.mside .btn[data-a]').forEach(function(b){
    const a = b.getAttribute('data-a'), ic = MENU_ICONS[a], sm = b.querySelector('small');
    if (sm && MENU_INVITES[a] && /^0 (of|gold)\b/.test(sm.textContent.trim())) sm.textContent = MENU_INVITES[a];
    if (ic && !b.querySelector('.mbi')){ b.classList.add('hasic'); b.insertAdjacentHTML('afterbegin', '<span class="mbi">' + ico(ic) + '</span>'); }
  });
  /* the strip */
  const top = document.createElement('div'); top.className = 'mtop'; top.innerHTML = menuWalletHTML() + '<div class="mutils"></div>';
  panel.insertBefore(top, panel.firstChild);
  MENU_UTILS.forEach(function(a){ const b = btn(a); if (b){ b.classList.add('mutil'); b.setAttribute('aria-label', b.firstChild && b.childNodes[1] ? b.childNodes[1].textContent : a); b.title = b.getAttribute('aria-label'); top.lastChild.appendChild(b); } });
  /* a saved run to pick up sits above the chapter picture */
  const cont = panel.querySelector(':scope > [data-a="continue"]'); if (cont){ cont.classList.add('mcont'); wrap.insertBefore(cont, wrap.firstChild); }
  /* the groups */
  MENU_GROUPS.forEach(function(g){
    const bs = g.has.map(btn).filter(Boolean); if (!bs.length) return;
    const box = document.createElement('div'); box.className = 'mgroup mg-' + g.id; box.setAttribute('data-g', g.id); box.innerHTML = menuGroupHTML(g.id, g.name, g.icon, bs);
    bs.forEach(function(b){ box.lastChild.appendChild(b); }); (g.side === 'l' ? L : R).appendChild(box);
  });
  /* anything left over (a button from a file this one does not know) goes in a group of its own, in the shorter column */
  const rest = [].slice.call(L.children).concat([].slice.call(R.children)).filter(function(c){ return !c.classList.contains('mgroup'); });
  if (rest.length){
    const box = document.createElement('div'); box.className = 'mgroup mg-more'; box.setAttribute('data-g', 'more'); box.innerHTML = menuGroupHTML('more', 'More', '@t-x-box', rest);
    rest.forEach(function(b){ box.lastChild.appendChild(b); }); (L.children.length <= R.children.length ? L : R).appendChild(box);
  }
  menuGroupSync(panel);
}
/* the dots under the chapter's name: cleared, open or locked, each with its name, and a press goes to that chapter */
function menuDots(root){
  const dots = root.querySelectorAll('.menu2 .chdots .chdot');
  for (let i = 0; i < dots.length; i++){
    const ch = i + 1, d = dots[i], info = CHAPTER_INFO[i], open = chapterUnlocked(ch), done = open && menuChapterDone(ch);
    if (done) d.classList.add('done');
    d.setAttribute('data-a', 'ch-go-' + ch);                                         /* a real <button> (js/ui/14-menu.js), so keys and a pad reach it */
    d.title = 'Chapter ' + chapterLabel(ch) + (info ? ' · ' + info.name : '') + (done ? ' (cleared)' : open ? '' : ' (locked)');
    d.setAttribute('aria-label', d.title);
  }
  const key = root.querySelector('.menu2 .chdots');
  if (key && !root.querySelector('.menu2 .chkey')){
    let nd = 0, no = 0; for (let c = 1; c <= TOTAL_CHAPTERS; c++){ if (chapterUnlocked(c)){ no++; if (menuChapterDone(c)) nd++; } }
    key.insertAdjacentHTML('afterend', '<p class="chkey">' + (nd ? nd + ' of ' + TOTAL_CHAPTERS + ' chapters cleared' : no > 1 ? no + ' of ' + TOTAL_CHAPTERS + ' chapters open' : TOTAL_CHAPTERS + ' chapters, one at a time') + '</p>');
  }
}
/* one press to the furthest chapter she has reached (only shown when the picture is on another one) */
function menuLatestButton(root){
  const go = root.querySelector('.menu2 .chgo'); if (!go || root.querySelector('[data-a="ch-latest"]')) return;
  const far = menuLatestChapter(); if (far <= 1 || far === menuChapter()) return;
  const info = CHAPTER_INFO[far - 1];
  go.insertAdjacentHTML('afterend', '<button class="btn ghost mlatest" data-a="ch-latest">' + ico('@t-run') + ' Latest chapter<small>Start Chapter ' + chapterLabel(far) + (info ? ' · ' + info.name : '') + ', the furthest you have reached</small></button>');
}
/* ---- a locked chapter: a dark shape of its picture, one line that hints at it, and a button to the chapter that opens the way ---- */
/* each chapter's hint is its `tease` in CHAPTER_INFO (js/ui/14-menu.js); a chapter added later without one gets the line here for its biome, if any */
const MENU_TEASE_BIOME = { sky: 'Whatever leaves the island leaves by air.' };
function menuTease(ch){ const info = CHAPTER_INFO[ch - 1]; return info ? info.tease || MENU_TEASE_BIOME[info.biome] || '' : ''; }
function menuNeedChapter(ch){ let n = 1; for (let i = 1; i < ch; i++) if (chapterUnlocked(i)) n = i; return n; }       /* the furthest open chapter before this one: clearing it is the next step */
function menuLocked(root){
  const ch = menuChapter(); if (chapterUnlocked(ch)) return;
  const pic = root.querySelector('.menu2 .chpic'), desc = root.querySelector('.menu2 .chdesc'), start = root.querySelector('.menu2 .chstart[disabled]'); if (!pic || !start) return;
  pic.classList.add('sil');
  const lk = pic.querySelector('.chlock small'); if (lk) lk.textContent = 'Locked';
  const tease = menuTease(ch); if (desc && tease){ desc.textContent = tease; desc.classList.add('chtease'); }
  const need = menuNeedChapter(ch), info = CHAPTER_INFO[need - 1], next = need === ch - 1, own = CHAPTER_INFO[ch - 1] && CHAPTER_INFO[ch - 1].lock;     /* `own`: the chapter's own unlock rule, in words */
  const why = own && next ? own + ' to open Chapter ' + chapterLabel(ch) : next ? 'Clear it to open Chapter ' + chapterLabel(ch) : 'The next one to clear on the way to Chapter ' + chapterLabel(ch);
  start.outerHTML = '<button class="btn chstart chneed" data-a="ch-need">Go to Chapter ' + chapterLabel(need) + (info ? ' \u00b7 ' + info.name : '') + '<small>' + why + '</small></button>';
}
/* ---- changing chapter slides the old picture out and the new one in, the way the arrow points ---- */
function menuGhost(){                                                              /* a copy of the picture as it is now, taken before the menu is drawn again */
  if (typeof OV === 'undefined' || G.state !== 'menu') return null;
  const old = OV.querySelector('.menu2 #chPreview'); if (!old || !old.width) return null;
  try { const g = document.createElement('canvas'); g.width = old.width; g.height = old.height; g.getContext('2d').drawImage(old, 0, 0); g.className = 'chghost' + (old.closest('.chpic.locked') ? ' sil' : ''); return g; } catch (e) { return null; }
}
function menuSlide(root, ghost){
  const now = menuChapter(), from = MenuUI.ch; MenuUI.ch = now;
  if (!from || from === now) return;
  const wrap = root.querySelector('.menu2 .chwrap'), pic = root.querySelector('.menu2 .chpic'), cv = root.querySelector('.menu2 #chPreview'); if (!wrap || !pic || !cv) return;
  wrap.style.setProperty('--d', now > from ? '1' : '-1');
  cv.classList.add('chin');
  if (ghost){ pic.insertBefore(ghost, cv.nextSibling); ghost.addEventListener('animationend', function(){ ghost.remove(); }); }
  wrap.querySelectorAll('.chname, .chdesc, .chmeta').forEach(function(el){ el.classList.add('chtxt'); });
}
/* ---- the world behind the menu: the chosen chapter's ground and weather, with her walking about in it ---- */
const MENU_WORLD_PLAIN = { savanna: 1, snow: 1, swamp: 1, ocean: 1, jungle: 1, city: 1, space: 1, moon: 1, venus: 1, area51: 1, mars: 1, dome: 1, tower: 1, siege: 1, fort: 1, isle: 1 };
function menuWorldBiome(){
  const ch = menuChapter(), info = CHAPTER_INFO[ch - 1];
  if (!info || !chapterUnlocked(ch)) return 'savanna';                    /* a locked chapter is not shown off behind the menu */
  return MENU_WORLD_PLAIN[info.biome] ? info.biome : info.biome === 'sky' ? 'ocean' : 'savanna';
}
function menuWorldSync(){
  if (!G.attract || G.state !== 'menu' || G.splash) return;
  const want = menuWorldBiome(); if (G.biome === want) return;
  G.biome = want; G.buildings = []; G.rocket = null;
  G.enemies.length = 0;
  try { buildDecor(); if (typeof SCEN !== 'undefined') SCEN.ch = 0; } catch (e) {}
}
(function(){
  const nb = Nav.back;
  Nav.back = function(){ return menuGroupBack() || nb.apply(this, arguments); };
  const sm = showMenu;
  showMenu = function(){
    if (!MenuUI.seen && Save.data){ MenuUI.seen = true; MenuUI.open = MENU_GROUPS.some(function(g){ return g.id === Save.data.menuGroup; }) || Save.data.menuGroup === 'more' ? Save.data.menuGroup : ''; }      /* the first menu of the visit: the group left open last time */
    const ghost = menuGhost();
    const r = sm.apply(this, arguments);
    if (G.state === 'menu' && typeof OV !== 'undefined' && OV.querySelector('.menu2')){
      try { menuTidy(OV); menuDots(OV); menuLatestButton(OV); menuLocked(OV); menuSlide(OV, ghost); } catch (e) { if (typeof console !== 'undefined') console.error(e); }
      try { menuWorldSync(); } catch (e2) {}
    }
    return r;
  };
  const ha = handleAction;
  handleAction = function(a){
    if (typeof a === 'string' && a.indexOf('ch-go-') === 0){
      const n = +a.slice(6); if (n >= 1 && n <= TOTAL_CHAPTERS && n !== menuChapter()){ SFX.click(); setMenuChapter(n); showMenu(); }
      return;
    }
    if (typeof a === 'string' && a.indexOf('mg-') === 0){                           /* open a group, or close the open one */
      const id = a.slice(3); MenuUI.open = MenuUI.open === id ? '' : id; menuGroupKeep(); SFX.click();
      if (typeof OV !== 'undefined') menuGroupSync(OV);
      return;
    }
    if (a === 'ch-need'){ const n = menuNeedChapter(menuChapter()); if (n !== menuChapter()){ SFX.click(); setMenuChapter(n); showMenu(); } return; }
    if (a === 'ch-latest'){ const far = menuLatestChapter(); setMenuChapter(far); return ha.call(this, far === 1 ? 'play' : 'play' + far); }
    return ha.apply(this, arguments);
  };
})();
