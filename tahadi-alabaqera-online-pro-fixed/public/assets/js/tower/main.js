/* لعبة العباقرة 33.19.0 — «برج التحديات».
   A hundred levels on your own (no waiting), and races for 2 to 8 in public or private rooms:
   سباق (first to the top), إقصاء (rounds until one is left) and فرق (two teams add up their places).
   Stars and gems unlock characters and outfits; progress is kept on this device. */
import { LEVELS, WORLDS, CHALLENGES, levelInfo, levelCourse, roundCourse, buildCourse, worldOf, worldById, starsFor, STAR_MAX, dailyLevel, dailyCourse, dayKey, nextDayAt, seasonOf, seasonLevel, seasonCourse, sectionName, sectionTip } from './course.js?v=33.34.0&summit=2';
import { playRing } from './ring-play.js?v=8';
import { cupMenu } from './league-menu.js';
import { COURTS } from './league.js';
import { TowerAudio } from './audio.js?v=33.21.3&summit=2&fight=4';
import { normalizeRoomCode } from '../online/connection-utils.js';
import { renderLoop } from '../runtime/render-loop.js';
import { SEASONS } from './course.js?v=33.34.0&summit=2';
const SEASON_NAMES = Object.freeze(Object.fromEntries(SEASONS.map((x) => [x.id, x.name])));
import { Runner } from './physics.js?v=33.21.3&summit=2';
import {portrait} from './runner-kit.js?v=33.53.0';
import { TowerScene, CHARACTERS, OUTFITS } from './scene.js?v=33.59.18-ring1-speed1';

const doc = document, $ = (id) => doc.getElementById(id), body = doc.body;
const el = (tag, cls, text) => { const n = doc.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
// 33.21.2: counted in tenths, so 41.3 no longer shows as 41.2
const fmt = (s) => { const d = Math.round(Math.max(0, s) * 10), m = Math.floor(d / 600), r = Math.floor(d / 10) - m * 60; return (m ? m + ':' + String(r).padStart(2, '0') : r) + '.' + (d % 10); };

/* ------------------------------------------------------------------ saved progress */
const SAVE = 'bs-tower-v1';
const fresh = () => ({ v: 1, best: {}, gems: {}, wallet: 0, owned: ['none', 'noface'], look: { char: 'zafran', hat: 'none', face: 'noface' }, last: 1, mode: 'race', sound: true, music: true, ghost: true, gfx: 'auto', daily: {}, season: {} });
let save = (() => { try { const s = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (s?.v === 1) return { ...fresh(), ...s, look: { ...fresh().look, ...s.look } }; } catch { /* private mode */ } return fresh(); })();
const persist = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch { /* full or private */ } };
const totalStars = () => Object.values(save.best).reduce((a, b) => a + (b.s || 0), 0);
const unlocked = (n) => n === 1 || Boolean(save.best[n - 1]);
const nextLevel = () => { for (const L of LEVELS) if (!save.best[L.n]) return L.n; return LEVELS.length; };
// 33.18.1: the owner's account has every character and outfit open
const isOwner = () => { try { return globalThis.BS_SOCIAL?.profile?.()?.role === 'owner'; } catch { return false; } };
const charOpen = (c) => isOwner() || totalStars() >= c.stars;
const hasOutfit = (id) => isOwner() || save.owned.includes(id);

/* ------------------------------------------------------------------ sound (33.19.0: music per world, layered effects) */
const audio = new TowerAudio(); audio.music = save.music !== false; audio.sfx = save.sound !== false;
const SFX = new Proxy({}, { get: (_, name) => () => audio.fx(name) });
let heard = false; addEventListener('pointerdown', () => { if (heard) return; heard = true; audio.ensure(); if (!game) audio.play(worldOf(save.last || 1).id); }, { capture: true });
doc.addEventListener('visibilitychange', () => { if (doc.hidden) audio.stop(); else if (heard) audio.play(game?.course.world || worldOf(save.last || 1).id); });
const buzz = (ms) => { try { navigator.vibrate?.(ms); } catch { /* not allowed */ } };

/* ------------------------------------------------------------------ screens */
const screens = ['twLobby', 'twLeague', 'twPick', 'twMap', 'twWardrobe', 'twOnline', 'twBoard', 'twHud', 'twDaily', 'twSeason'];
let current = null;
function show(id) { if (current === id && (id === 'twHud') === (game !== null)) return; current = id; for (const s of screens) $(s).hidden = s !== id; body.classList.toggle('tw-playing', id === 'twHud'); if(id==='twLobby'){showcase=null;game=null;scene?.resize();ring?.invalidate();}
  else if(id==='twWardrobe')stage();
  else if(id==='twHud')ring?.releasePreview();
  reconcilePaint(); }
function toast(text, ms = 1800) { const t = $('twToast'); t.textContent = text; t.classList.add('on'); clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.remove('on'), ms); }

/* ------------------------------------------------------------------ the 3D view */
let scene = null, game = null, last = performance.now(), showcase = null;
let paintLoop=null, contextLost=false;
function reconcilePaint(){if(paintLoop){last=performance.now();paintLoop.reconcile();}}
try { scene = new TowerScene($('twCanvas')); } catch { body.classList.add('tw-no3d'); }
const ring=playRing(scene?.renderer,audio,(net,again)=>{
  if(net){leaveOnline();if(again)enterRoom(client=>client.quick('ring'));}
  else{show('twLobby');lobby();}
},()=>save.gfx==='auto');
function openRing(cup=false){
  if((!scene||contextLost)&&!cup){toast('الحلبة تحتاج تشغيل الرسومات ثلاثية الأبعاد',3500);return false;}
  show('twRing');body.classList.add('tw-playing');scene?.resize();
  window.dispatchEvent(new CustomEvent('bs-game-playing'));return true;
}
$('ringSolo').onclick=()=>{
 if(!scene){openRing();return;}
 show('twPick');ring.pick();
};
cupMenu(ring,()=>{
 ring.releasePreview();show('twLeague');
},prefs=>{
 if(openRing(true)){ring.leagueSolo(prefs);reconcilePaint();}
},prefs=>{
 save.mode='ring';persist();show('twOnline');onlineView();
 enterRoom(client=>{client.leaguePrefs=prefs;return client.create('ring',prefs.size*2,null);});
});
$('slimeStart').onclick=()=>{if(openRing()){ring.solo();reconcilePaint();}};
$('slimeNet').onclick=()=>{ring.releasePreview();$('ringOnline').click();};
$('slimeBack').onclick=()=>{ring.releasePreview();show('twLobby');};
$('ringOnline').onclick=()=>{save.mode='ring';persist();show('twOnline');onlineView();};
queueMicrotask(() => applyQuality());
document.fonts?.ready.then(()=>ring?.invalidate());
document.addEventListener('visibilitychange',()=>ring?.invalidate());
function fitPreview(){
  if(!scene)return;
  const c=scene.camera,w=innerWidth,h=innerHeight;
  if(current==='twWardrobe'&&w>h&&h<=560)c.setViewOffset(w,h,-w*.25,-h*.06,w,h);
  else c.clearViewOffset();
}
addEventListener('resize', () => {scene?.resize();fitPreview();ring?.invalidate();});
let wardrobeTurn=0;
function stage(look=save.look) {
  if (!scene) return;
  const n = save.last || 1, W = worldOf(n);
  const view = current === 'twWardrobe' ? 'ward' : 'lobby';
  const key = W.id + ':' + view;
  const course = showcase?.key === key && scene.course ? scene.course
    : buildCourse({ challenges: view === 'ward' ? [] : ['steps','spinners'], world: W.id, seed: 9 });
  if (scene.course !== course) scene.setCourse(course);
  fitPreview();
  if(view==='ward'){scene.group.visible=false;scene.sun.position.set(4,5,-4);scene.sun.target.position.set(0,1,2.2);}
  const r = scene.addRunner('me', look, '', true); r.x = 0; r.y = 0; r.z = 2.2; r.ry = Math.PI;
  showcase = {r, a: 0, view, key}; game = null;
}
// Render only an active 3D activity. Background tabs and the static lobby
// never own an endless RAF. A renderer fault gets one bounded recovery; the
// same run/room remains intact if the player has to retry the display.
function paintWanted(){
  return !doc.hidden&&!contextLost&&(current==='twPick'&&!!scene||ring?.active||
    !!scene&&(game?!(game.paused&&game.solo):current==='twWardrobe'&&!!showcase));
}
function frame(now) {
  const elapsed=Math.max(0,(now-last)/1000),dt=Math.min(.1,elapsed);last=now;
  if(current==='twPick'&&ring){ring.model(dt);return;}
  if(ring?.active){ring.draw(Math.min(.25,elapsed));return;}
  if (!scene) return;
  if (game) game.tick(dt);
  else if (showcase) { showcase.a += dt * 0.35; const t = now / 1000; scene.update(t, dt, null); const c = scene.camera; if (showcase.view === 'ward') { const wide=innerWidth>innerHeight&&innerHeight<=560;
    c.position.set(0,1.2,wide?-1.35:c.aspect>.79?-3.7:-2.45);c.lookAt(0,wide?.91:-.68,2.2); } else { c.position.set(3.65 + Math.sin(showcase.a) * 0.45, 4.3, -5.8); c.lookAt(0.25, 1.75, 5.5); } showcase.r.ry = Math.PI + (showcase.view==='ward'?wardrobeTurn:0) + (scene.reduced?0:Math.sin(showcase.a * 1.7) * 0.38); showcase.r.anim = 'idle'; }
  scene.render();
}
const renderSheet=el('div','tw-modal');renderSheet.id='twRenderRecovery';renderSheet.hidden=true;renderSheet.setAttribute('role','dialog');renderSheet.setAttribute('aria-modal','true');renderSheet.setAttribute('aria-labelledby','twRenderTitle');
const renderCard=el('div','tw-modal-card'),renderTitle=el('h2','','تعذّر عرض اللعبة'),renderNote=el('p','','يمكنك إعادة تجهيز الرسومات دون بدء مباراة جديدة.'),renderRetry=el('button','tw-cta','إعادة العرض'),renderBack=el('button','tw-btn tw-ghost','الرجوع للقائمة');
renderTitle.id='twRenderTitle';renderRetry.id='twRenderRetry';renderRetry.type=renderBack.type='button';renderCard.append(renderTitle,renderNote,renderRetry,renderBack);renderSheet.append(renderCard);body.append(renderSheet);
function releaseRenderInput(){input.x=input.z=0;input.keys.clear();input.jump=input.dash=false;try{ring?.releaseInput?.();}catch{}}
function reportPaintFault(error,lost=false){
  releaseRenderInput();renderSheet.hidden=false;renderTitle.textContent=lost?'تعطّلت الرسومات مؤقتًا':'تعذّر عرض اللعبة';
  renderNote.textContent=lost?'بانتظار استعادة جهازك للرسومات. لا نبدأ جولة جديدة ولا نغادر الغرفة.':'أعد تجهيز العرض لنفس الجولة، أو ارجع للقائمة.';
  renderRetry.disabled=lost;renderRetry.focus({preventScroll:true});if(error)console.warn('Tower render recovery',error);
}
function restorePaint(){
  if(contextLost)return;
  last=performance.now();
  try{scene?.resize();fitPreview();ring?.invalidate();}catch(error){reportPaintFault(error);return;}
  renderSheet.hidden=true;paintLoop.restart();
}
paintLoop=renderLoop({wanted:paintWanted,draw:frame,
  recover(error){console.warn('Tower render retry',error);releaseRenderInput();last=performance.now();ring?.invalidate();},
  failed:error=>reportPaintFault(error)});
renderRetry.onclick=restorePaint;
renderBack.onclick=()=>{
  renderSheet.hidden=true;
  if(online){leaveOnline();}else{ring?.stop();ring?.releasePreview();game?.end();show('twLobby');lobby();}
  paintLoop.restart();
};
$('twCanvas').addEventListener('webglcontextlost',event=>{
  event.preventDefault();contextLost=true;paintLoop.suspend();reportPaintFault(null,true);
});
$('twCanvas').addEventListener('webglcontextrestored',()=>{
  contextLost=false;
  // PMREM is a GPU-generated render target; textures need regeneration after restore.
  if(scene){scene.reflections?.dispose();scene.reflections=scene.envMap=scene.scene.environment=null;}
  restorePaint();
});
doc.addEventListener('visibilitychange',reconcilePaint);
addEventListener('pageshow',reconcilePaint);

/* ------------------------------------------------------------------ input */
const input = { x: 0, z: 0, jump: false, dash: false, keys: new Set() };
(function controls() {
  const pad = $('twStick'), knob = $('twKnob'), zone = $('twStickZone');
  let id = null, ox = 0, oy = 0; const R = 56;
  const move = (x, y) => { let dx = x - ox, dy = y - oy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } knob.style.transform = `translate(${dx}px,${dy}px)`; input.x = -dx / R; input.z = -dy / R; };
  zone.addEventListener('pointerdown', (e) => { if (id !== null) return; body.classList.add('tw-moved'); id = e.pointerId; ox = e.clientX; oy = e.clientY; pad.style.left = ox - 70 + 'px'; pad.style.top = oy - 70 + 'px'; pad.classList.add('on'); move(ox, oy); zone.setPointerCapture?.(id); e.preventDefault(); });
  zone.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e.clientX, e.clientY); });
  const end = (e) => { if (e.pointerId !== id) return; id = null; input.x = 0; input.z = 0; knob.style.transform = ''; pad.classList.remove('on'); };
  zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end); zone.addEventListener('lostpointercapture', end);
  const reset = () => { end({pointerId:id}); input.keys.clear(); input.x = input.z = 0; input.jump = input.dash = false; };
  addEventListener('blur', reset);
  doc.addEventListener('visibilitychange', () => { if (doc.hidden) reset(); });
  $('twJump').addEventListener('pointerdown', (e) => { e.preventDefault(); input.jump = true; $('twJump').classList.add('down'); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('twJump').addEventListener(ev, () => $('twJump').classList.remove('down'));
  $('twDash').addEventListener('pointerdown', (e) => { e.preventDefault(); input.dash = true; $('twDash').classList.add('down'); setTimeout(() => $('twDash').classList.remove('down'), 160); });
  const keyAxis = () => { const k = input.keys; input.x = (k.has('ArrowLeft') || k.has('KeyA') ? 1 : 0) - (k.has('ArrowRight') || k.has('KeyD') ? 1 : 0); input.z = (k.has('ArrowUp') || k.has('KeyW') ? 1 : 0) - (k.has('ArrowDown') || k.has('KeyS') ? 1 : 0); };
  addEventListener('keydown', (e) => { if (!game) return; if (e.code === 'Space') { input.jump = true; e.preventDefault(); } else if (e.code === 'KeyE' || e.code === 'ShiftLeft') { input.dash = true; } else if (/^(Arrow|Key[WASD])/.test(e.code)) { input.keys.add(e.code); keyAxis(); e.preventDefault(); } else if (e.code === 'Escape' && game?.solo) pause(); });
  addEventListener('keyup', (e) => { if (input.keys.delete(e.code)) keyAxis(); });
})();

/* ------------------------------------------------------------------ a run (solo or online) */
/* ------------------------------------------------------------------ 33.19.0: the ghost of your best run */
// ten samples a second: x, y, z, facing, pose; kept per level as Int16 in base64 (a few KB each)
const POSES = ['idle', 'run', 'jump', 'fall', 'stun', 'dash'];
const GHOSTS = 'bs-tower-ghost-v1:';
function packGhost(rows) { const a = new Int16Array(rows.length * 5); rows.forEach((r, i) => { a[i * 5] = Math.round(r[0] * 100); a[i * 5 + 1] = Math.round(r[1] * 100); a[i * 5 + 2] = Math.round(r[2] * 50); a[i * 5 + 3] = Math.round(Math.atan2(Math.sin(r[3]), Math.cos(r[3])) * 1000); a[i * 5 + 4] = r[4]; }); let bin = ''; const u = new Uint8Array(a.buffer); for (let i = 0; i < u.length; i++) bin += String.fromCharCode(u[i]); return btoa(bin); }
function unpackGhost(text) { try { const bin = atob(text), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); const a = new Int16Array(u.buffer), rows = []; for (let i = 0; i + 4 < a.length; i += 5) rows.push([a[i] / 100, a[i + 1] / 100, a[i + 2] / 50, a[i + 3] / 1000, a[i + 4]]); return rows; } catch { return null; } }
function loadGhost(key) { try { const g = JSON.parse(localStorage.getItem(GHOSTS + key) || 'null'); return g ? { t: g.t, rows: unpackGhost(g.d) } : null; } catch { return null; } }
function keepGhost(key, t, rows) {
  try {
    localStorage.setItem(GHOSTS + key, JSON.stringify({ t, d: packGhost(rows), at: Date.now() }));
    const keys = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k?.startsWith(GHOSTS)) keys.push(k); }
    if (keys.length > 120) keys.map((k) => [k, JSON.parse(localStorage.getItem(k) || '{}').at || 0]).sort((x, y) => x[1] - y[1]).slice(0, keys.length - 120).forEach(([k]) => localStorage.removeItem(k));
  } catch { /* storage full: the run still counts */ }
}
function ghostAt(rows, t) { if (!rows?.length || t < 0) return rows?.[0] ? { x: rows[0][0], y: rows[0][1], z: rows[0][2], ry: rows[0][3], a: 'idle' } : null; const f = t * 10, i = Math.min(rows.length - 1, Math.floor(f)), j = Math.min(rows.length - 1, i + 1), k = f - i, A = rows[i], B = rows[j]; return { x: A[0] + (B[0] - A[0]) * k, y: A[1] + (B[1] - A[1]) * k, z: A[2] + (B[2] - A[2]) * k, ry: A[3], a: POSES[A[4]] || 'run', done: i >= rows.length - 1 }; }

/* ------------------------------------------------------------------ a run (a level, today's level, a season level, or online) */
class Run {
  constructor({ course, kind = 'level', solo = true, level = null, online = null, slot = -1, key = null, title = '' }) {
    this.course = course; this.kind = online ? 'online' : kind; this.solo = solo && !online; this.level = level; this.online = online; this.key = key; this.title = title;
    const resume = online?.resumeData;
    const sameRound = resume && resume.match === online.state?.match && resume.round === online.state?.round;
    this.runner = new Runner(course, { slot, cp: sameRound ? resume.cp : 0 });
    if (sameRound && resume.pos?.length >= 4) {
      const [x,y,z,ry] = resume.pos;
      Object.assign(this.runner, {x,y,z,ry});
    }
    if (online) online.resumeData = null; this.t = -3.2; this.done = Boolean(sameRound && resume.fin != null); this.paused = false; this.sent = 0; this.tickShown = 4; this.rec = []; this.bossCp = course.challenges.findIndex((c) => c.startsWith('boss'));
    showcase = null; fitPreview();scene?.setCourse(course); this.me = scene?.addRunner('me', save.look, '', true, online?.myTeam ?? null);
    scene?.snapCamera(this.runner.x, this.runner.y, this.runner.z);
    this.ghost = this.solo && key && save.ghost !== false ? loadGhost(key) : null;
    if (this.ghost?.rows?.length) scene?.addGhost(save.look, 'أفضل وقت لك · ' + fmt(this.ghost.t));
    audio.intensity(0); audio.play(course.world);
    body.classList.toggle('tw-has-dash', Boolean(online)); this.hud();
    const track = $('twProgCheckpoints'); track.replaceChildren();
    for (const [index,point] of course.checkpoints.entries()) {
      if (!index) continue;
      const mark = el('b','tw-cp-mark'); mark.style.insetInlineStart = Math.min(100,point.z/course.finish.z*100)+'%'; track.append(mark);
    }
    if (online) online.attach(this);
  }
  clock() { return this.online ? this.online.raceTime() : this.t; }
  tick(dt) {
    if (this.paused) return;
    if (!this.online) this.t += dt;
    const t = this.clock(), r = this.runner;
    if (this.online?.reconnecting) { input.jump = input.dash = false; return; }
    if (t < 0) { const n = Math.ceil(-t); if (n !== this.tickShown && n <= 3) { this.tickShown = n; count(String(n)); SFX.tick(); } }
    else if (this.tickShown) { this.tickShown = 0; count('انطلق!', true); SFX.go(); }
    if (this.online) r.others = this.online.others();
    if (t >= 0 && !this.done && !this.out) r.update(dt, t, input);
    input.jump = false; input.dash = false;
    for (const e of r.events.splice(0)) this.event(e, t);
    if (this.solo && t >= 0 && !this.done && t >= this.rec.length * 0.1) this.rec.push([r.x, r.y, r.z, r.ry, Math.max(0, POSES.indexOf(r.anim))]);
    // 33.21.2: once at the top (or knocked out) the runner stands there instead of running in place
    if (this.me) { Object.assign(this.me, { x: r.x, y: r.y, z: r.z, ry: r.ry, anim: this.pose() }); this.me.phase = r.run; }
    scene.update(Math.max(0, t), dt, r);
    if (this.ghost?.rows) scene.moveGhost(ghostAt(this.ghost.rows, t), dt, t);
    if (this.spectate && this.online) { const o = this.online.leader(); if (o) scene.follow(o.x, o.y, o.z, dt); } else scene.follow(r.x, r.y, r.z, dt, t < 0 ? Math.min(1, -t / 3.2) : 0);
    this.online?.frame(this, t);
    if (this.online && t >= 0) $('twDash').style.setProperty('--dash-ready', String(Math.max(0,1-this.runner.dashCool/1.6)));
    if (!this.done) { const clock=fmt(Math.max(0,t)); if($('twTime').textContent!==clock)$('twTime').textContent=clock; }
    const prog = Math.max(0, Math.min(1, r.z / this.course.finish.z)); $('twProgMe').style.insetInlineStart = prog * 100 + '%';
    $('twProgMe').parentElement.style.setProperty('--distance', (prog*100).toFixed(2)+'%');
    watchFps(dt);
  }
  event(e, t) {
    const r = this.runner;
    switch (e.type) {
      case 'jump': SFX.jump(); scene.kickDust(r.x, r.y, r.z, 8); scene.squash(.16, 'jump'); break;
      case 'land': scene.kickDust(r.x, r.y, r.z, e.hard ? 16 : 7); scene.squash(e.hard ? .3 : .15); if (e.hard) { SFX.land(); buzz(12); scene.landRing(r.x, r.y, r.z); scene.jolt(.16); } break;
      case 'pad': SFX.pad(); scene.padKick(r.x, r.z); break;
      case 'bounce': SFX.bounce(); break;
      case 'gem': SFX.gem(); scene.burst(r.x, r.y + 1, r.z, '#4fe3ff', 34); scene.burst(r.x, r.y + 1, r.z, '#ffffff', 12, { spread: 3, up: 4, life: .6, size: .3 }); this.hud(); $('twGemSlots')?.classList.remove('is-pop'); void $('twGemSlots')?.offsetWidth; $('twGemSlots')?.classList.add('is-pop'); break;
      case 'hit': SFX.hit(); buzz(30); break;
      case 'crack': SFX.crack(); break;
      case 'door': SFX.door(); break;
      case 'dash': SFX.dash(); break;
      case 'bump': SFX.bump(); break;
      case 'shoved': SFX.shoved(); buzz(40); break;
      case 'push': this.online?.send({ type: 'push', id: e.id, nx: +e.nx.toFixed(2), nz: +e.nz.toFixed(2) }); break;
      case 'fall': SFX.fall(); buzz(60); this.hud(); toast(e.by === 'rise' ? (this.course.world === 'lava' ? 'لحقتك الحمم! رجعت لآخر نقطة حفظ' : 'لحقك الرمل! رجعت لآخر نقطة حفظ') : 'رجعت لآخر نقطة حفظ'); if (e.by === 'rise') audio.intensity(0); break;
      case 'checkpoint': {
        SFX.cp(); this.hud(); scene?.burst(r.x,r.y+.35,r.z,'#fbe4a4',16); const next = this.course.challenges[e.i];
        if (e.i === this.bossCp) { audio.intensity(1); audio.fx('boss'); toast('👑 الزعيم: ' + sectionName(next, this.course.world) + ' — ' + sectionTip(next, this.course.world), 3800); }
        else toast(next ? '✓ نقطة حفظ — الجاي: ' + sectionName(next, this.course.world) : '✓ نقطة حفظ');
        break;
      }
      case 'finish': this.finish(t); break;
    }
  }
  pose() { return this.done || this.out ? 'idle' : this.runner.anim; }
  hud() {
    const L = this.level, r = this.runner;
    $('twTitle').textContent = this.kind === 'level' && L ? 'المرحلة ' + L.n + ' · ' + L.title : this.title || this.online?.title() || 'سباق';
    const gems = $('twGemSlots'); gems.replaceChildren(); gems.hidden = !this.solo;
    for (let i = 0; i < 3; i++) gems.append(el('i', r.gems.has(i) ? 'got' : '', '💎'));
    $('twFalls').textContent = r.falls ? '↓' + r.falls : '';
    const next = this.course.challenges[r.cp];
    const count=this.course.challenges.length;
    $('twCheckpoint').textContent = next ? '\u2066'+(r.cp+1)+' / '+count+'\u2069 · '+sectionName(next,this.course.world) : 'القمة أمامك';
    $('twHud').dataset.world=this.course.world;
  }
  finish(t) {
    if (this.done) return; this.done = true; audio.intensity(0); const r0 = this.runner; r0.vx = r0.vz = 0;
    // 33.21.2: online, reaching the top is not winning — the fanfare waits for the room to say who was first
    if (this.online) { SFX.cp(); buzz(20); scene.burst(r0.x, r0.y + 2, r0.z, '#ffd45a', 30); this.online.finished(); return; }
    SFX.win(); buzz([20, 40, 20]); scene.burst(r0.x, r0.y + 2, r0.z, '#ffd45a', 60);
    const c = this.course, gemsNow = this.runner.gems, stars = starsFor(c, t, gemsNow.size);
    const prior = this.ghost?.t, beat = prior ? prior - t : null;
    if (this.key && (!prior || t < prior)) keepGhost(this.key, t, this.rec);
    if (this.kind === 'daily') return finishDaily(this, t, stars, beat);
    if (this.kind === 'season') return finishSeason(this, t, stars, beat);
    const L = this.level, before = save.best[L.n];
    let earned = 0; const mask = save.gems[L.n] || 0; let newMask = mask; gemsNow.forEach((i) => { if (!(mask & (1 << i))) { earned += 10; newMask |= 1 << i; } });
    if (!before) earned += 15 + Math.floor(L.n / 4);
    if (stars === 3 && (before?.s || 0) < 3) earned += 10;
    const best = { s: Math.max(stars, before?.s || 0), route:2, t: before?.route===2 ? Math.min(t,before.t) : t };
    const charsBefore = CHARACTERS.filter(charOpen).length;
    save.best[L.n] = best; save.gems[L.n] = newMask; save.wallet += earned; save.last = Math.min(LEVELS.length, L.n + 1); persist();
    const newChars = CHARACTERS.filter(charOpen).slice(charsBefore);
    setTimeout(() => result({ stars, time: t, earned, best, level: L, gems: gemsNow.size, newChars, record: before?.route!==2 || t < before.t, beat }), 900);
  }
  end() { this.online?.detach(); body.classList.remove('tw-has-dash'); game = null; }
}
function count(text, go = false) { const c = $('twCount'); c.textContent = text; c.className = 'tw-count on' + (go ? ' go' : ''); clearTimeout(count.timer); count.timer = setTimeout(() => { c.className = 'tw-count'; }, go ? 700 : 850); }

function startRun(opts, firstTip) {
  if (!scene || contextLost) { toast('الرسومات ثلاثية الأبعاد غير متاحة. انتظر استعادتها أو افتح اللعبة من متصفح آخر.',6000); return; }
  $('twResult').hidden = true; show('twHud'); body.dataset.world = opts.course.world;
  game = new Run(opts);reconcilePaint();
  const first = opts.course.challenges[0]; toast(firstTip || sectionName(first, opts.course.world) + ': ' + sectionTip(first, opts.course.world), 3200);
}
function play(n) {
  const L = levelInfo(n); if (!unlocked(L.n)) { toast('خلّص المرحلة اللي قبلها أول'); return; }
  save.last = L.n; persist();
  startRun({ course: levelCourse(L.n), level: L, kind: 'level', key: 'summit2:' + L.n });
}
function pause() { if (!game?.solo || game.done) return; game.paused = true; settingsView(true); $('twPause').hidden = false; reconcilePaint(); }
function resume() { if (game) game.paused = false; $('twPause').hidden = true; reconcilePaint(); }

function result({ stars, time, earned, best, level, gems, newChars, record, beat = null, title = '', extra = '', next = null, again = null, back = null }) {
  const box = $('twResult'); box.hidden = false;
  $('twResTitle').textContent = title || (stars === 3 ? 'أداء ذهبي!' : stars === 2 ? 'ممتاز!' : 'وصلت القمة!');
  const st = $('twResStars'); st.replaceChildren(); for (let i = 0; i < 3; i++) { const s = el('i', i < stars ? 'on' : '', '★'); s.style.animationDelay = i * 0.18 + 's'; st.append(s); }
  $('twResTime').textContent = fmt(time) + (record ? ' — رقمك الجديد' : '');
  $('twResGems').textContent = gems + ' من 3';
  $('twResEarned').textContent = earned ? '+' + earned + ' 💎' : 'ما فيه جواهر جديدة';
  $('twResGoal').textContent = (beat != null ? (beat > 0 ? 'سبقت شبحك بـ ' + beat.toFixed(1) + ' ثانية. ' : 'شبحك أسرع منك بـ ' + (-beat).toFixed(1) + ' ثانية. ') : '') + (extra || (stars < 3 ? (stars < 2 ? 'النجمتين: خلّصها بأقل من ' + fmt(game.course.par) : 'الثلاث نجوم: أقل من ' + fmt(game.course.gold) + ' مع الجواهر الثلاث') : 'خذت كل نجوم المرحلة'));
  $('twResUnlock').textContent = newChars?.length ? 'شخصية جديدة انفتحت: ' + newChars.map((c) => c.name).join('، ') : '';
  const isLevel = level && !next;
  $('twResNext').hidden = isLevel ? level.n >= LEVELS.length : !next;
  $('twResNext').onclick = () => { game?.end(); (next || (() => play(level.n + 1)))(); };
  $('twResAgain').onclick = () => { game?.end(); (again || (() => play(level.n)))(); };
  $('twResMap').onclick = () => { game?.end(); box.hidden = true; (back || (() => openMap(worldOf(level.n).id)))(); };
  $('twResMap').textContent = back ? 'رجوع' : 'المراحل';
  lobby();
}

/* ------------------------------------------------------------------ 33.19.0: today's level */
const account = () => { try { return localStorage.getItem('bs_social_session') || ''; } catch { return ''; } };
function playDaily() { const L = dailyLevel(); startRun({ course: dailyCourse(L.day), kind: 'daily', key: L.key, title: 'مرحلة اليوم · ' + worldById(L.world).name }); }
async function finishDaily(run, t, stars, beat) {
  const day = dayKey(), first = !save.daily[day]; save.daily[day] = Math.min(t, save.daily[day] ?? Infinity);
  for (const k of Object.keys(save.daily)) if (k < dayKey(Date.now() - 7 * 86_400_000)) delete save.daily[k];
  const earned = first ? 20 : 0; save.wallet += earned; persist();
  let extra = account() ? 'نرسل وقتك لترتيب اليوم…' : 'سجّل دخول عشان يدخل وقتك ترتيب اليوم';
  setTimeout(() => result({ stars, time: t, earned, gems: run.runner.gems.size, record: t <= save.daily[day], beat, title: 'خلّصت مرحلة اليوم!', extra, next: null, again: playDaily, back: openDaily }), 900);
  if (!account()) return;
  try {
    const res = await fetch('/api/tower/daily', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + account() }, body: JSON.stringify({ day, time: +t.toFixed(2), path: run.rec.map((r) => [+r[0].toFixed(2), +r[1].toFixed(2), +r[2].toFixed(2)]) }) });
    const d = await res.json().catch(() => ({}));
    const msg = res.ok && d.ok ? 'ترتيبك اليوم: ' + d.rank + (d.best ? ' · أفضل وقت لك ' + fmt(d.best) : '') : 'ما انحسب الوقت: ' + (d.error || res.status);
    if (!$('twResult').hidden) $('twResGoal').textContent = msg; else toast(msg, 4000);
  } catch { toast('ما قدرنا نرسل وقتك، تأكد من النت', 4000); }
}
async function openDaily() {
  show('twDaily'); const L = dailyLevel(), W = worldById(L.world), mine = save.daily[L.day];
  $('twDailyWorld').textContent = W.name; $('twDailyMix').textContent = L.challenges.map((c) => sectionName(c, L.world)).join(' · ');
  $('twDailyMine').textContent = mine ? 'أفضل وقت لك اليوم: ' + fmt(mine) : 'ما لعبتها اليوم للحين — أول مرة تخلّصها لك 20 💎';
  const left = () => { const ms = nextDayAt() - Date.now(), h = Math.floor(ms / 3_600_000), m = Math.floor(ms / 60000) % 60; return 'تتغير بعد ' + h + ' ساعة و ' + m + ' دقيقة'; };
  $('twDailyLeft').textContent = left();
  const list = $('twDailyBoard'); list.replaceChildren(el('li', 'tw-empty', 'نحمّل ترتيب اليوم…'));
  try {
    const d = await (await fetch('/api/tower/board?period=day', { headers: account() ? { authorization: 'Bearer ' + account() } : {} })).json(); list.replaceChildren();
    if (!d.rows?.length) list.append(el('li', 'tw-empty', 'ما أحد خلّصها اليوم للحين. كن الأول!'));
    d.rows?.slice(0, 20).forEach((r, i) => { const li = el('li', r.me ? 'me' : ''); const who = el('span', 'tw-who'); who.append(face(r.user, null, r.name), el('bdi', '', r.name)); li.append(el('b', '', i < 3 ? ['🥇', '🥈', '🥉'][i] : String(i + 1)), who, el('small', ''), el('em', '', fmt(r.time))); list.append(li); });
  } catch { list.replaceChildren(el('li', 'tw-empty', 'ما قدرنا نحمّل الترتيب. تأكد من النت.')); }
}

/* ------------------------------------------------------------------ 33.19.0: the season */
function seasonSave(S) { save.season ??= {}; return (save.season[S.key] ??= { done: {}, won: false }); }
function playSeason(i) { const S = seasonOf(), L = seasonLevel(S, i), mine = seasonSave(S); if (i > 0 && !mine.done[i - 1] && !isOwner()) { toast('خلّص المرحلة اللي قبلها أول'); return; } startRun({ course: seasonCourse(S, i), kind: 'season', key: L.key, title: L.title, level: { i } }); }
function finishSeason(run, t, stars, beat) {
  const S = seasonOf(), mine = seasonSave(S), i = run.level.i, first = !mine.done[i];
  mine.done[i] = Math.max(stars, mine.done[i] || 0); let earned = first ? 15 : 0, extra = '';
  if (Object.keys(mine.done).length >= 10 && !mine.won) { mine.won = true; if (!save.owned.includes(S.reward)) save.owned.push(S.reward); earned += 50; extra = 'خلّصت الموسم! صار لك الزي الحصري: ' + (OUTFITS.find((o) => o.id === S.reward)?.name || ''); }
  save.wallet += earned; persist();
  setTimeout(() => result({ stars, time: t, earned, gems: run.runner.gems.size, record: false, beat, title: S.name + ' · ' + (i + 1), extra: extra || (i < 9 ? 'باقي ' + (10 - Object.keys(mine.done).length) + ' مراحل على الزي الحصري' : ''), next: i < 9 ? () => playSeason(i + 1) : null, again: () => playSeason(i), back: openSeason }), 900);
}
function openSeason() {
  show('twSeason'); const S = seasonOf(), mine = seasonSave(S), reward = OUTFITS.find((o) => o.id === S.reward), days = Math.max(0, Math.ceil((S.endsAt - Date.now()) / 86_400_000));
  $('twSeasonName').textContent = S.name; $('twSeasonAbout').textContent = S.about; $('twSeasonLeft').textContent = 'باقي ' + days + ' يوم على نهاية الموسم';
  $('twSeasonReward').replaceChildren(el('i', 'tw-swatch tw-icon-' + S.reward), el('b', '', reward?.name || ''), el('small', '', mine.won || save.owned.includes(S.reward) ? 'صار لك ✓' : 'حصري: خلّص المراحل العشر هالشهر'));
  const grid = $('twSeasonLevels'); grid.replaceChildren(); grid.dataset.world = S.world;
  for (let i = 0; i < 10; i++) {
    const L = seasonLevel(S, i), open = i === 0 || mine.done[i - 1] || isOwner(), got = mine.done[i] || 0, b = el('button', 'tw-level' + (open ? '' : ' locked') + (got ? ' done' : '') + (i === 9 ? ' finale' : '')); b.type = 'button';
    b.append(el('b', '', open ? String(i + 1) : '🔒'), el('span', 'tw-lv-name', L.challenges.map((c) => sectionName(c, L.world)).slice(0, 2).join(' · ')), el('span', 'tw-lv-stars', got ? '★'.repeat(got) + '☆'.repeat(3 - got) : '☆☆☆'));
    b.onclick = () => playSeason(i); grid.append(b);
  }
}

/* ------------------------------------------------------------------ 33.19.0: settings, sound and the light mode */
function applyQuality() { fpsSum = fpsN = fpsSlow = 0; if(scene)scene.autoQuality = (save.gfx || 'auto') === 'auto'; const cores = navigator.hardwareConcurrency || 8, weak = (navigator.deviceMemory || 8) <= 2 || cores <= 2 || (/Android/i.test(navigator.userAgent) && cores <= 4); scene?.setQuality(save.gfx === 'low' || (save.gfx !== 'high' && weak) ? 'low' : 'high'); }
let fpsSum = 0, fpsN = 0, fpsSlow = 0;
// Two sustained slow windows first lower pixel cost. Only switch off the
// expensive lighting if the smaller draw buffer is still too slow.
function watchFps(dt) {
  if (!scene || !scene.autoQuality || scene.low || dt <= 0 || dt > .25) return;
  fpsSum += dt; fpsN++;
  if (fpsSum < 1.5 || fpsN < 12) return;
  fpsSlow = fpsN / fpsSum < 29 ? fpsSlow + 1 : 0;
  fpsSum = fpsN = 0;
  if (fpsSlow < 2) return;
  fpsSlow = 0;
  if (scene.renderer.getPixelRatio() > 1.15) {
    scene.quality = 1.1; scene.resize(); return;
  }
  scene.setQuality('low');
  toast('خففنا الرسومات عشان يكون اللعب أنعم — تقدر تغيرها من الإعدادات', 3500);
}
function settingsView(inGame) {
  const label = { auto: 'تلقائي', high: 'عالية', low: 'خفيفة' };
  $('twMusic').textContent = (save.music !== false ? '🎵 الموسيقى: شغالة' : '🎵 الموسيقى: مطفية');
  $('twSound').textContent = (save.sound !== false ? '🔊 الأصوات: شغالة' : '🔇 الأصوات: مطفية');
  $('twGfx').textContent = '🖥️ الرسومات: ' + label[save.gfx || 'auto'];
  $('twGhostToggle').textContent = save.ghost !== false ? '👻 الشبح: يطلع' : '👻 الشبح: مخفي';
  for (const id of ['twResume', 'twRestart', 'twQuit']) $(id).hidden = !inGame;
  $('twPauseTitle').textContent = inGame ? 'وقفة' : 'الإعدادات'; $('twSettingsClose').hidden = inGame;
}

/* ------------------------------------------------------------------ lobby, map, wardrobe */
function lobby() {
  $('twStars').textContent = totalStars(); $('twGems').textContent = save.wallet; $('twStarMax').textContent = '/' + STAR_MAX;
  const n = nextLevel(), L = levelInfo(n);
  $('twContinue').querySelector('b').textContent = save.best[n] ? 'عيد المرحلة ' + n : 'المرحلة ' + n;
  $('twContinue').querySelector('small').textContent = worldOf(n).name + ' · ' + L.title + ' · '+L.challenges.length+' تحديات';
  $('twWorldName').textContent = worldOf(n).name;
  const S = seasonOf(); $('twSeasonBtn').querySelector('small').textContent = S.name; $('twDailyBtn').querySelector('small').textContent = save.daily[dayKey()] ? '✓ ' + fmt(save.daily[dayKey()]) : 'جديدة';
}
let mapWorld = null;
function openMap(world) {
  show('twMap'); mapWorld = world || worldOf(nextLevel()).id;
  const tabs = $('twWorldTabs'); tabs.replaceChildren();
  for (const W of WORLDS) {
    const b = el('button', 'tw-world' + (W.id === mapWorld ? ' on' : '')); b.type = 'button'; b.dataset.world = W.id;
    const got = LEVELS.filter((L) => L.world === W.id).reduce((a, L) => a + (save.best[L.n]?.s || 0), 0), max = (W.to - W.from + 1) * 3;
    b.append(el('b', '', W.name), el('small', '', unlocked(W.from) ? got + '/' + max + ' ★' : '🔒'));
    b.onclick = () => openMap(W.id); tabs.append(b);
  }
  const W = WORLDS.find((w) => w.id === mapWorld), grid = $('twLevels'); grid.replaceChildren(); grid.dataset.world = W.id;
  for (const L of LEVELS.filter((l) => l.world === W.id)) {
    const open = unlocked(L.n), best = save.best[L.n], b = el('button', 'tw-level' + (open ? '' : ' locked') + (best ? ' done' : '') + (L.finale ? ' finale' : '') + (L.n === nextLevel() ? ' next' : '')); b.type = 'button';
    b.append(el('b', '', String(L.n)), el('span', 'tw-lv-name', L.title), el('small','tw-trials', L.challenges.length+' تحديات'), el('span', 'tw-lv-stars', best ? '★'.repeat(best.s) + '☆'.repeat(3 - best.s) : '☆☆☆'));
    b.setAttribute('aria-label', 'المرحلة ' + L.n + ' ' + L.title + (open ? '' : ' مقفلة'));
    b.onclick = () => (open ? play(L.n) : toast('خلّص المرحلة ' + (L.n - 1) + ' أول'));
    grid.append(b);
  }
  $('twMapInfo').textContent = 'عند كل بوابة تنحفظ نقطة رجوعك. اجمع الجواهر الثلاث واهزم الوقت الذهبي لتحصل على ٣ نجوم.';
}
function openWardrobe(tab = 'char') {
  if(current==='twWardrobe' && showcase?.preview)stage();
  wardrobeTurn=0;
  show('twWardrobe'); $('twWardStars').textContent = totalStars() + ' ★'; $('twWardGems').textContent = isOwner() ? 'حساب المدير: كلها مفتوحة' : save.wallet + ' 💎';
  doc.querySelectorAll('#twWardrobe [data-ward-tab]').forEach((b) => b.classList.toggle('on', b.dataset.wardTab === tab));
  const grid = $('twWardGrid'); grid.replaceChildren();
  const refresh = () => { stage(); openWardrobe(tab); };
  if (tab === 'char') for (const c of CHARACTERS) {
    const open = charOpen(c), on = save.look.char === c.id, b = el('button', 'tw-item' + (on ? ' on' : '') + (open ? '' : ' locked')); b.type = 'button';
    b.append(portrait(c), el('b', '', c.name), el('span', 'tw-about', c.about || ''), el('small', '', on ? 'لابسها' : open ? 'البسها' : '🔒 ' + c.stars + ' ★'));
    b.onclick = () => { if (!open) {
      stage({...save.look,char:c.id});if(showcase)showcase.preview=true;
      grid.querySelectorAll('.preview').forEach(item=>item.classList.remove('preview'));b.classList.add('preview');
      toast('معاينة '+c.name+' · باقي '+(c.stars-totalStars())+' نجمة'); return;
    } save.look.char = c.id; persist(); refresh(); };
    grid.append(b);
  } else for (const o of OUTFITS.filter((x) => x.slot === tab)) {
    const owned = hasOutfit(o.id), on = save.look[tab] === o.id, b = el('button', 'tw-item' + (on ? ' on' : '') + (owned ? '' : o.season ? ' locked' : ' shop')); b.type = 'button';
    const seasonName = o.season ? (SEASON_NAMES[o.season] || 'الموسم') : '';
    b.append(el('i', 'tw-swatch tw-icon-' + o.id), el('b', '', o.name), el('small', '', on ? 'لابسه' : owned ? 'البسه' : o.season ? 'حصري: ' + seasonName : o.price + ' 💎'));
    b.onclick = () => {
      if (!owned && o.season) { toast('هذا الزي حصري لـ«' + seasonName + '»: خلّص مراحله العشر في شهره', 3500); return; }
      if (!owned) { if (save.wallet < o.price) { toast('تحتاج ' + (o.price - save.wallet) + ' 💎 زيادة. خلّص مراحل واجمع الجواهر'); return; } save.wallet -= o.price; save.owned.push(o.id); toast('صار لك: ' + o.name); SFX.gem(); }
      save.look[tab] = o.id; persist(); refresh();
    };
    grid.append(b);
  }
}

/* ------------------------------------------------------------------ pictures */
// 33.18.1: players with an account show their profile picture (a ready one or an uploaded photo);
// a guest, or an account without a picture, shows the colours of the runner they picked.
function swatch(look) { const c = CHARACTERS.find((x) => x.id === look?.char) || CHARACTERS[0], sw = el('i', 'tw-swatch'); sw.style.background = c.pattern === 'sadu' ? 'repeating-linear-gradient(135deg,#b3262c 0 8px,#1d1414 8px 12px,#f4e9d4 12px 16px)' : `radial-gradient(circle at 35% 30%,#fff8,${c.body} 45%,${c.trim})`;sw.append(portrait(c));return sw; }
function face(user, look, name = '') {
  const sw = swatch(look); if (!user || !/^[a-zA-Z0-9_]{3,20}$/.test(user)) return sw;
  const img = el('img'); img.alt = name ? 'صورة ' + name : ''; img.decoding = 'async'; img.loading = 'lazy';
  img.onload = () => sw.classList.add('has-photo'); img.onerror = () => img.remove(); img.src = '/api/social/photo/' + encodeURIComponent(user);
  sw.append(img); return sw;
}

/* ------------------------------------------------------------------ online */
const guestName = () => { try { return localStorage.getItem('bs-player-name-v33') || ''; } catch { return ''; } };
const MODES = { ring:'صراع السلايم', race: 'سباق', sprint: 'اندفاع القمة', elim: 'إقصاء', teams: 'فرق' };
class TowerOnline {
  constructor() { this.ws = null; this.state = null; this.offset = 0; this.code = ''; this.hostKey = ''; this.token = ''; this.run = null; this.snaps = new Map(); this.terminal=false; this.epoch=0; }
  // 33.18.1: every failure says what failed and its code, and the room's socket is tried twice
  async api(path, body, what) {
    let res; try { res = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store' }); }
    catch { throw Error('ما وصلنا للسيرفر. تأكد من النت وجرّب مرة ثانية'); }
    const d = await res.json().catch(() => ({}));
    if (!res.ok || !d.code) throw Error((typeof d.error === 'string' && d.error.length < 90 && !/_/.test(d.error) ? d.error : 'ما قدرنا ' + what) + ' (' + res.status + ')');
    return d;
  }
  async join(code) { try { return await this.connect(code); } catch (first) { if (this.closed) throw first; await new Promise((r) => setTimeout(r, 900)); if(this.closed)throw first; return this.connect(code); } }
  async quick(mode) { const d = await this.api('/api/tower/quick', { mode }, 'نلقى سباق الحين'); if(this.closed)return; return this.join(d.code); }
  async create(mode, capacity, world) {
    const d = await this.api('/api/tower/rooms', { mode, capacity, world }, 'نفتح الغرفة');
    if(this.closed)return;
    this.hostKey = d.hostKey;
    try { sessionStorage.setItem('bs_tower_host:' + d.code, d.hostKey); } catch { /* private */ }
    return this.join(d.code);
  }
  connect(code) {
    if(this.closed||this.terminal)return Promise.reject(Error('الغرفة مغلقة'));this.detachSocket(); this.code = normalizeRoomCode(code); this.ready=false;
    if (!/^04\d{4}$/.test(this.code)) return Promise.reject(Error('هذا الرمز لا يخص برج التحديات'));
    try { this.hostKey ||= sessionStorage.getItem('bs_tower_host:' + this.code) || ''; } catch { /* private */ }
    try { this.token = sessionStorage.getItem('bs_tower_room:' + this.code) || ''; } catch { this.token = ''; }
    const protocols = ['bs-tower-v1', ...(this.hostKey ? ['hk.' + this.hostKey] : []), ...(this.token ? ['rt.' + this.token] : []), ...(account() ? ['st.' + account()] : [])];
    const name = ($('twName').value || guestName() || 'لاعب').trim().slice(0, 20);
    return new Promise((resolve, reject) => {
      let ok = false, ws;
      try { ws = this.ws = new WebSocket((location.protocol === 'https:' ? 'wss:' : 'ws:') + '//' + location.host + '/api/tower/rooms/' + this.code + '/ws?course=2&name=' + encodeURIComponent(name) + '&look=' + encodeURIComponent(JSON.stringify(save.look)) + '&slime=' + (ring?.skin??0) + '&brawl=1&gel=1&tide=1&gelPhysics=2&event='+(ring?.event??-1)+'&arena=' + (ring?.opening??-1)+'&cup=1'+(this.leaguePrefs?'&first='+this.leaguePrefs.first+'&split='+Number(this.leaguePrefs.split):''), protocols); }
      catch { reject(Error('المتصفح ما قبل الاتصال بالغرفة (ws)')); return; }
      const timer = setTimeout(() => { if (!ok) { if(this.ws===ws)this.detachSocket(); reject(Error('الغرفة ما ردت، جرّب مرة ثانية (مهلة)')); } }, 12000);
      ws.onmessage = (ev) => { if(this.ws!==ws)return; let m; try { m = JSON.parse(ev.data); } catch { return; } this.lastPacket = Date.now(); if (m.type === 'hello') { ok = true; this.ready=true; clearTimeout(timer); this.me = m.id; this.offset = m.now - Date.now(); this.reconnecting = false; this.resumeData = m.resume; this.token=m.token||this.token;
        clearInterval(this.heartbeat);
        this.heartbeat = setInterval(() => {
          if (this.ws !== ws || doc.hidden) return;
          if (Date.now() - this.lastPacket > 8500) { this.lost(); return; }
          this.send({ type: 'ping' });
        }, 2500);
        if (!LINK?.embedded) { const roomUrl = new URL(location.href); roomUrl.searchParams.set('room',this.code); history.replaceState(null,'',roomUrl); }
        $('twConnection').hidden = true; try { sessionStorage.setItem('bs_tower_room:' + this.code, m.token); } catch { /* private */ } resolve(this); } this.message(m); };
      ws.onclose = (ev) => { clearTimeout(timer); if(this.ws===ws&&[4000,4001,4002,4003,1008].includes(ev.code)){this.terminal=true;this.reconnecting=false;this.ready=false;$('twConnection').hidden=true;toast(ev.code===4001?'تم فتح الغرفة في تبويب آخر':'انتهت جلسة الغرفة؛ ارجع للقائمة لفتح غرفة جديدة',6000);}if (!ok) reject(Error((ev.reason || 'الغرفة ما فتحت') + ' (' + (ev.code || 0) + ')')); else if (!this.closed && this.ws === ws) { if(!this.terminal)this.lost(); } };
      ws.onerror = () => {};
    });
  }
  async lost() {
    if (this.closed || this.terminal || this.reconnecting || this.suspended) return;
    this.reconnecting = true; const epoch=++this.epoch; this.detachSocket();
    $('twConnection').hidden = false;
    this.snaps.clear();
    for (let attempt=0;!this.closed&&!this.terminal&&online===this&&epoch===this.epoch;attempt++) {
      await new Promise(resolve => setTimeout(resolve,Math.min(8000,600*2**Math.min(attempt,4))));
      if (this.closed||this.terminal||this.suspended||online!==this||epoch!==this.epoch) return;
      try { await this.connect(this.code); return; } catch { if(this.terminal)return;const r=await fetch('/api/tower/rooms/'+this.code+'/status',{cache:'no-store',signal:AbortSignal.timeout(5000)}).catch(()=>null);if(r&&(r.status===404||r.status===410)){this.terminal=true;this.reconnecting=false;$('twConnection').hidden=true;toast('انتهت الغرفة؛ ارجع للقائمة',6000);return;} }
    }
  }
  send(m) { try { if (this.ready&&this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); } catch { /* closed */ } }
  detachSocket() { this.ready=false; clearInterval(this.heartbeat); const ws = this.ws; this.ws = null; try { ws?.close(1000,'bye'); } catch { /* gone */ } }
  suspend(){this.suspended=true;this.epoch++;this.reconnecting=false;this.detachSocket();}
  wake(){if(this.closed||this.terminal||!this.code||this.suspended||this.reconnecting||this.ws?.readyState===0)return;if(!this.ready||this.ws?.readyState!==1||Date.now()-this.lastPacket>8500)this.lost();else this.send({type:'ping'});}
  close() { this.closed = true; this.epoch++; this.reconnecting = false; this.detachSocket(); $('twConnection').hidden = true; }
  now() { return Date.now() + this.offset; }
  raceTime() { return this.state?.startAt ? (this.now() - this.state.startAt) / 1000 : -3; }
  get myTeam() { const p = this.state?.players?.find((x) => x.id === this.me); return this.state?.mode === 'teams' ? p?.team ?? null : null; }
  title() { const s = this.state; return s ? MODES[s.mode] + (s.mode === 'elim' ? ' · الجولة ' + (s.round + 1) : '') : 'سباق'; }
  /** the runners near you, with the speed they are moving at (for bumping into them) */
  others() { const out = []; for (const o of this.snaps.values()) out.push(o); return out; }
  emote(kind) { const now = performance.now(); if (now - (this.lastEmote || 0) < 1200) return; this.lastEmote = now; this.send({ type: 'gesture', e: kind }); scene?.emote('me', kind); audio.fx(kind); }
  leader() { let best = null; for (const [id, p] of this.snaps) if (id !== this.me && (!best || p.z > best.z)) best = p; return best; }
  message(m) {
    if(m.type==='ring'){ring?.packet(m);return;}
    if (m.type === 'state') { const prev = this.state; this.state = m.state; this.paint(prev); }
    if (m.type === 'snap' && this.run) {
      for (const row of m.p) {
      const [id, x, y, z, ry, a] = row; if (id === this.me) continue;
      const prev = this.snaps.get(id), now = performance.now(), dt = prev ? Math.max(0.05, (now - prev.at) / 1000) : 1;
      this.snaps.set(id, { id, x, y, z, at: now, vx: prev ? (x - prev.x) / dt : 0, vz: prev ? (z - prev.z) / dt : 0 });
      scene?.target(id, x, y, z, ry, POSES[a] || 'run');
      }
      this.placeHud();
    }
    if (m.type === 'gesture' && m.id !== this.me) { scene?.emote(m.id, m.e); audio.fx(m.e); }
    if (m.type === 'pushed' && game?.online === this && !game.done) game.runner.shove(m.nx, m.nz);
    if (m.type === 'toast') toast(m.text, 2600);
  }
  paint(prev) {
    const s = this.state; if (!s) return;
    if(s.mode==='ring'&&s.ring&&s.status!=='lobby'){
      if(s.ended==='abandoned'){leaveOnline();return;}
      if(ring?.active||openRing(s.ring.league)){ring.sync(this,s);paintLoop.wake();}
      return;
    }
    const restored = this.resumeData?.match === s.match && this.resumeData.round === s.round && !this.run?.finishPending;
    const started = s.status === 'playing' && (!prev || prev.status !== 'playing' || prev.match !== s.match || prev.round !== s.round || restored);
    if (started) this.begin();
    if (s.status === 'lobby') lobbyView(s, this);
    if (this.run) {
      const own = s.players.find(p => p.id === this.me);
      const before = prev?.players?.find(p => p.id === this.me);
      if (own?.fin != null && before && before.fin == null && s.status === 'playing') {
        // 33.21.2: the room confirmed the time; say the real place (and only the first is told they lead)
        const place = s.players.filter(p => p.fin != null && p.fin <= own.fin).length, left = s.players.filter(p => p.fin == null && !p.out).length;
        toast(s.mode === 'elim' && s.final === false ? (place <= s.qualify ? 'تأهلت! مركزك ' + place : 'وصلت متأخر · مركزك ' + place) : place === 1 ? '🥇 أنت الأول! ' + (left ? 'ننتظر الباقين…' : '') : 'وصلت في المركز ' + place + (left ? ' · ننتظر الباقين…' : ''), 3200);
      }
      if (own?.fin != null) this.run.finishPending = false;
      else if(this.resumeData && this.run.done && this.run.runner.finished)this.run.finishPending = true;
      this.resumeData = null;
      this.placeHud();
    }
    if (s.status === 'between' || s.status === 'finished') roundView(s, this);
  }
  begin() {
    const s = this.state, seats = s.seats || s.players.length, course = roundCourse(s.seed, s.round, seats, s), slot = Math.max(0, s.players.findIndex((p) => p.id === this.me)) % Math.max(1, seats);
    $('twResult').hidden = true; $('twRound').hidden = true; show('twHud'); body.dataset.world = course.world; body.classList.add('tw-online');
    game?.end?.(); this.paid = false; game = new Run({ course, solo: false, online: this, slot }); reconcilePaint();this.snaps.clear();
    const me = s.players.find((p) => p.id === this.me);
    if (me?.out) { game.out = true; game.spectate = true; }
    for (const p of s.players) if (p.id !== this.me && !p.out) scene?.addRunner(p.id, p.look || {}, p.name, false, s.mode === 'teams' ? p.team : null);
    toast(MODES[s.mode] + (s.mode === 'elim' ? ': يتأهل أول ' + s.qualify : s.mode === 'teams' ? ': مراكزكم تنجمع للفريق' : ': أول واحد يوصل القمة'), 3000);
  }
  attach(run) { this.run = run; $('twProgOthers').replaceChildren(); this.progressMarkers = new Map(); }
  detach() { this.run = null; }
  frame(run, t) {
    if (t <= -.5 || this.state?.status !== 'playing' || (run.done && !run.finishPending)) return;
    const now = performance.now();
    if (now-run.sent < (run.finishPending ? 350 : 95)) return;
    run.sent = now;
    const r = run.runner;
    this.send({type:'pos', x:+r.x.toFixed(2), y:+r.y.toFixed(2), z:+r.z.toFixed(2), ry:+r.ry.toFixed(2), a:Math.max(0,POSES.indexOf(run.pose())), cp:r.cp});
    if (run.finishPending) this.send({type:'fin'});
  }
  finished() { if(this.run)this.run.finishPending = true; toast('وصلت القمة! نتأكد من مركزك…', 2600); }
  placeHud() {
    const s = this.state, done = s.players.filter((p) => p.fin != null).length;
    const summary = s.mode === 'elim' ? done + '/' + s.qualify + ' تأهلوا' : done + '/' + s.players.length + ' وصلوا';
    if ($('twFalls').textContent !== summary) $('twFalls').textContent = summary;
    const prog = $('twProgOthers'), markers = this.progressMarkers ||= new Map();
    for (const [id, mark] of markers) if (!this.snaps.has(id)) {mark.remove(); markers.delete(id);}
    for (const [id, p] of this.snaps) {
      let mark = markers.get(id);
      if (!mark) {mark=el('i');markers.set(id,mark);prog.append(mark);}
      mark.style.insetInlineStart = Math.max(0, Math.min(1, p.z / (this.run?.course.finish.z || 1))) * 100 + '%';
    }
  }
}
let online = null;
function leaveOnline(explicit = true) {
  clearTimeout(lobbyView.timer);
  if(ring?.active){ring.stop();scene?.resize();}
  if (online?.code) $('twCode').value = online.code;
  if (explicit !== false) online?.send({ type: 'leave' });
  if (!LINK?.embedded) { const url = new URL(location.href); url.searchParams.delete('room'); history.replaceState(null,'',url); } online?.close(); online = null; game?.end?.(); body.classList.remove('tw-online'); $('twRound').hidden = true; show('twOnline'); onlineView(); }
function roomBrand(cup){
  $('twOnline').classList.toggle('cup-room',!!cup);
  $('twOnlineTitle').textContent=cup?'كأس السلايم':'غرف برج التحديات';
  $('twOnlineTitle').nextElementSibling.textContent=cup?'البداية في '+COURTS[cup.first]:'من 2 إلى 8 لاعبين';
}
function onlineView() {
  roomBrand(null);
  $('twOnlineHome').hidden = false; $('twRoomBox').hidden = true;
  doc.querySelectorAll('#twOnline [data-tw-mode]').forEach(b => {
    const active = b.dataset.twMode === save.mode;
    b.classList.toggle('on', active);
    b.setAttribute('aria-pressed', String(active));
  });
  $('twWorldChoice').closest('label').hidden=save.mode==='ring';
  const seats = $('twCapacity');
  for (const option of seats.options) {
    option.disabled = option.hidden = save.mode === 'teams' && Number(option.value) % 2 !== 0;
  }
  if (seats.selectedOptions[0]?.disabled) seats.value = String(Number(seats.value) + 1);
  $('twQuickHint').textContent = MODES[save.mode] + ' · مطابقة عامة';
  $('twName').value = $('twName').value || guestName(); $('twNameRow').hidden = Boolean(account());
}
function lobbyView(s, o) {
  if (online !== o || o?.closed) { clearTimeout(lobbyView.timer); return; }
  show('twOnline'); $('twOnlineHome').hidden = true; $('twRoomBox').hidden = false;
  $('twRoomCode').textContent = s.party ? 'غرفة الأصدقاء' : s.quick ? (s.mode==='ring'?'حلبة عامة':'سباق عام') : s.code; $('twRoomMode').textContent = MODES[s.mode] + ' · ' + s.players.length + '/' + s.capacity + (s.world ? ' · ' + worldById(s.world).name : '');
  if(s.mode==='ring'&&ring&&s.playlist!=null)$('twRoomMode').textContent+=' · '+ring.mode(s.playlist);
  if(s.mode==='ring'&&ring?.title(s.opening))$('twRoomMode').textContent+=' · '+ring.title(s.opening);
  roomBrand(s.cup);
  $('twRoomStart').querySelector('b').textContent=s.cup?'ابدأ الكأس':s.mode==='ring'?'ابدأ الصراع':'ابدأ السباق';
  if(s.cup)$('twRoomMode').textContent=s.cup.size+' ضد '+s.cup.size+' · '+(s.cup.split?'بالتناوب':'مع بعض')+' · '+s.players.length+'/'+s.capacity;
  const list = $('twRoomPlayers'); list.replaceChildren();
  for (const p of s.players) { const li = el('li', p.id === o.me ? 'me' : ''); li.append(face(p.user, p.look, p.name), el('b', '', p.name), el('small', '', !p.connected ? 'يعيد الاتصال' : p.host ? 'صاحب الغرفة' : p.ready ? 'جاهز' : 'يستعد')); if(s.cup){
    const i=s.players.indexOf(p),pink=s.cup.split?i%2:i>=s.cup.size;
    li.append(el('small','',pink?'الورد':'المدّ'));li.dataset.team=pink?'1':'0';
  } if (s.mode === 'teams') li.dataset.team = p.team; list.append(li); }
  const me = s.players.find((p) => p.id === o.me);
  const present = s.players.filter(p=>p.connected).length;
  const ready = $('twRoomReady');
  ready.hidden = !me || Boolean(me.host || s.quick || s.party);
  ready.setAttribute('aria-pressed', String(Boolean(me?.ready)));
  ready.textContent = me?.ready ? '✓ جاهز' : 'أنا جاهز';
  $('twRoomStart').hidden = !me?.host || s.quick || Boolean(s.party); $('twRoomStart').disabled = present < 2 || (s.mode === 'teams' && present % 2 !== 0);
  $('twRoomShare').hidden = s.quick || Boolean(s.party); $('twRoomFriend').hidden = s.quick || Boolean(s.party);
  $('twRoomNote').textContent = me?.host && s.mode==='teams' && present>1 && present%2 ? 'طور الفرق يحتاج عددًا زوجيًا. ادعُ لاعبًا آخر.' : s.party ? 'تبدأ الجولة عند اكتمال أصحابك أو انتهاء الانتظار' : s.quick ? (s.startsIn ? 'السباق يبدأ بعد ' + Math.max(1, Math.ceil((s.startsIn - o.now()) / 1000)) + ' ثانية' : 'ندوّر لك على لاعبين…') : me?.host ? (s.players.length < 2 ? 'ادعُ صديق من قائمة أصحابك أو شارك الرابط. تقدر تبدأ أول ما يدخل واحد.' : 'اضغط ابدأ لما يكتمل أصحابك') : 'انتظر صاحب الغرفة يبدأ';
  if(s.cup){
    const note=me?.host?(present<2?'شارك الرابط مع صديق':'تقدر تبدأ الكأس الآن'):'بانتظار المضيف';
    $('twRoomNote').textContent=note+(present<s.capacity?' · نكمّل العدد بلاعبين آليين':'');
  }
  // 33.26.1: the countdown only redraws the room you are still in; after «اطلع» it stops for good
  clearTimeout(lobbyView.timer); if (s.quick && s.startsIn) lobbyView.timer = setTimeout(() => { if (online === o && !o.closed && o.state?.status === 'lobby') lobbyView(o.state, o); }, 500);
}
// 33.21.2: the result, laid out: who won on a podium, your own place and time, then everyone else
function roundView(s, o) {
  const box = $('twRound'), card = box.querySelector('.tw-modal-card'), wasHidden = box.hidden; box.hidden = false;
  const me = s.players.find((p) => p.id === o.me), final = s.status === 'finished';
  const rows = s.players.slice().sort((a, b) => (a.place || 99) - (b.place || 99) || (a.out - b.out));
  const anyFin = s.players.some((p) => p.fin != null), ended = s.ended || (anyFin ? 'done' : 'time');
  const iWon = final && me && (s.mode === 'teams' ? s.winnerTeam != null && s.winnerTeam === me.team : me.place === 1 && (me.fin != null || s.mode === 'elim')) && ended !== 'abandoned';
  const champ = rows[0], champWon = champ && (champ.fin != null || s.mode === 'elim');
  let title, sub = '';
  if (!final) { title = me?.out ? 'طلعت من السباق' : 'تأهلت للجولة الجاية!'; sub = 'تأهل أول ' + s.qualify + ' للجولة الجاية'; }
  else if (ended === 'abandoned') { title = 'انتهى السباق'; sub = 'الكل طلع قبل لا يخلص السباق، فما انحسبت نقاط'; }
  else if (s.mode === 'teams') { title = iWon ? 'فاز فريقك! 🏆' : 'فاز الفريق ' + (s.winnerTeam === 1 ? 'الأحمر' : 'الأزرق'); sub = 'مراكز الفريق تنجمع، والأعلى يفوز'; }
  else if (iWon) title = 'أنت البطل! 🏆';
  else if (ended === 'time' && s.mode !== 'elim') { title = 'خلص الوقت'; sub = 'محد وصل القمة، والترتيب حسب أبعد واحد'; }
  else if (me?.fin != null) title = 'وصلت في المركز ' + me.place;
  else title = 'انتهى السباق';
  if (final && !sub && champ && champWon && !iWon) sub = 'الفائز: ' + champ.name + (champ.fin != null ? ' · ' + fmt(champ.fin) : '');
  card.classList.toggle('tw-won', Boolean(iWon)); card.classList.toggle('tw-final', final);
  $('twRoundTitle').textContent = title; $('twRoundSub').textContent = sub; $('twRoundSub').hidden = !sub;
  // the podium: the first three of a finished race (a time-out race has no podium)
  const podium = $('twRoundPodium'); podium.replaceChildren();
  const top = final && ended !== 'abandoned' && s.mode !== 'teams' ? rows.filter((p) => p.place && p.place <= 3 && (p.fin != null || s.mode === 'elim')) : [];
  podium.hidden = !top.length;
  for (const p of [top[1], top[0], top[2]]) {
    if (!p) continue;
    const step = el('div', 'tw-step tw-step-' + p.place + (p.id === o.me ? ' me' : ''));
    step.append(el('span', 'tw-medal', ['🥇', '🥈', '🥉'][p.place - 1]), face(p.user, p.look, p.name), el('bdi', '', p.name), el('small', '', p.fin != null ? fmt(p.fin) : ''), el('b', 'tw-plinth', String(p.place)));
    podium.append(step);
  }
  // your own line, always in sight
  const mine = $('twRoundMine'); mine.replaceChildren(); mine.hidden = !final || !me;
  if (final && me) {
    const cell = (k, v) => { const d = el('div'); d.append(el('small', '', k), el('b', '', v)); return d; };
    mine.append(cell('مركزك', me.place ? me.place + ' من ' + s.players.length : '—'), cell('وقتك', me.fin != null ? fmt(me.fin) : me.out ? 'طلعت' : 'ما وصلت'), cell('نقاط', me.points ? '+' + me.points : '0'), cell('جواهر', me.gems ? '+' + me.gems + ' 💎' : '0'));
  }
  const list = $('twRoundList'); list.replaceChildren();
  rows.forEach((p) => {
    if (top.includes(p)) return;
    const li = el('li', (p.id === o.me ? 'me ' : '') + (p.out ? 'out' : '')); if (s.mode === 'teams') li.dataset.team = p.team;
    li.append(el('b', '', p.place ? String(p.place) : '—'), el('span', 'tw-who'), el('small', '', p.fin != null ? fmt(p.fin) : p.out ? 'طلع' : !p.connected ? 'انقطع' : 'ما وصل'), el('em', '', p.points ? '+' + p.points : ''));
    li.querySelector('.tw-who').append(face(p.user, p.look, p.name), el('bdi', '', p.name + (p.id === o.me ? ' (أنت)' : '')));
    list.append(li);
  });
  list.hidden = !list.children.length;
  $('twRoundNote').textContent = final ? (account() ? '' : 'سجّل دخول عشان تنحسب نقاطك في المتصدرين') : 'الجولة الجاية تبدأ بعد شوي';
  const host = me?.host; $('twRoundAgain').hidden = !final || Boolean(s.party) || (!s.quick && !host); $('twRoundParty').hidden = !final || !PARTY || Boolean(LINK?.embedded); $('twRoundAgain').querySelector('b').textContent = s.quick ? 'سباق ثاني' : 'جولة ثانية بنفس الغرفة'; $('twRoundLeave').hidden = false;
  if (final && wasHidden && iWon) { SFX.win(); buzz([20, 40, 20]); }
  if (final && !o.paid) {
    o.paid = true;
    const receipt = s.code + ':' + s.seed + ':' + (s.match ?? '');
    const recent = Array.isArray(save.paidOnline) ? save.paidOnline : [];
    if (!recent.includes(receipt) && me?.gems) {
      save.paidOnline = [...recent.slice(-79),receipt];save.wallet += me.gems;persist();
    }
    lobby();
  }
}
let joining = null;
async function enterRoom(action) {
  if (joining || online?.state?.status === 'lobby') return;
  const client = joining = online = new TowerOnline();
  const buttons=['twQuick','twCreate','twJoin'].map($);
  buttons.forEach(b=>{b.disabled=true;});
  try {await action(client);}
  catch(error) {if (online === client) {toast(error.message,6000);client.close();online=null;}}
  finally {if (joining===client) {joining=null;buttons.forEach(b=>{b.disabled=false;});}}
}
function goQuick(){return enterRoom(client=>client.quick(save.mode));}

/* ------------------------------------------------------------------ leaderboard */
async function openBoard(period = 'week') {
  show('twBoard'); doc.querySelectorAll('#twBoard [data-tw-board]').forEach((b) => b.classList.toggle('on', b.dataset.twBoard === period));
  const list = $('twBoardList'); list.replaceChildren(el('li', 'tw-empty', 'نحمّل الترتيب…'));
  try {
    const res = await fetch('/api/tower/board?period=' + period, { headers: account() ? { authorization: 'Bearer ' + account() } : {} }); const d = await res.json();
    list.replaceChildren();
    if (!d.rows?.length) list.append(el('li', 'tw-empty', period === 'week' ? 'ما أحد لعب هالأسبوع للحين. كن أول واحد!' : 'الترتيب فاضي للحين'));
    d.rows?.forEach((r, i) => { const li = el('li', r.me ? 'me' : ''); const who = el('span', 'tw-who'); who.append(face(r.user, null, r.name), el('bdi', '', r.name)); li.append(el('b', '', i < 3 ? ['🥇', '🥈', '🥉'][i] : String(i + 1)), who, el('small', '', r.wins + ' فوز'), el('em', '', r.points + ' نقطة')); list.append(li); });
    $('twBoardMe').textContent = d.me ? 'ترتيبك: ' + d.me.rank + ' · ' + d.me.points + ' نقطة' : account() ? 'العب سباقات أونلاين عشان تدخل الترتيب' : 'سجّل دخول والعب أونلاين عشان يطلع اسمك هنا';
  } catch { list.replaceChildren(el('li', 'tw-empty', 'ما قدرنا نحمّل الترتيب. تأكد من النت.')); }
}

/* ------------------------------------------------------------------ wiring */
// Present a pressed state before the first 3D scene and shader setup.
$('twContinue').onclick = () => {
  const button = $('twContinue'), label = button.querySelector('b');
  if (button.disabled || game) return;
  const text = label.textContent;
  button.disabled = true; button.setAttribute('aria-busy','true');
  label.textContent = 'نجهّز المرحلة…';
  requestAnimationFrame(() => setTimeout(() => {
    if (label.textContent === 'نجهّز المرحلة…') label.textContent = text;
    button.disabled = false; button.removeAttribute('aria-busy');
    if (current === 'twLobby' && !game && !doc.hidden && $('twPause').hidden) play(nextLevel());
  }, 0));
};
$('twDailyBtn').onclick = () => openDaily();
$('twSeasonBtn').onclick = () => openSeason();
$('twDailyPlay').onclick = () => playDaily();
$('twSettingsBtn').onclick = () => { settingsView(false); $('twPause').hidden = false; };
$('twSettingsClose').onclick = () => { $('twPause').hidden = true; };
$('twMusic').onclick = () => { save.music = save.music === false; persist(); audio.music = save.music; if (save.music) audio.play(game?.course.world || worldOf(save.last || 1).id); else audio.stop(); settingsView(Boolean(game)); };
$('twGfx').onclick = () => { save.gfx = { auto: 'high', high: 'low', low: 'auto' }[save.gfx || 'auto']; persist(); applyQuality(); settingsView(Boolean(game)); };
$('twGhostToggle').onclick = () => { save.ghost = save.ghost === false; persist(); if (scene?.ghost) scene.ghost.fig.visible = save.ghost; if (game && save.ghost === false) game.ghost = null; settingsView(Boolean(game)); };
doc.querySelectorAll('#twHud [data-emote]').forEach((b) => { b.onclick = () => online?.emote(b.dataset.emote); });
$('twRoundParty').onclick = () => { location.href = '/party?room=' + encodeURIComponent(PARTY); };
$('twMapBtn').onclick = () => openMap();
$('twWardrobeBtn').onclick = () => openWardrobe();
$('twTurn').onclick=()=>{wardrobeTurn+=Math.PI/2;};
$('twOnlineBtn').onclick = () => { show('twOnline'); onlineView(); };
$('twFriendsBtn').onclick = () => {
  show('twOnline');
  onlineView();
  $('twPrivate').scrollIntoView({ block: 'nearest' });
};
$('twBoardBtn').onclick = () => openBoard();
doc.querySelectorAll('.tw-app [data-back]').forEach((b) => { b.onclick = () => { if (b.closest('#twOnline') && online) { leaveOnline(); } show('twLobby'); lobby(); }; });
doc.querySelectorAll('#twWardrobe [data-ward-tab]').forEach((b) => { b.onclick = () => openWardrobe(b.dataset.wardTab); });
doc.querySelectorAll('#twBoard [data-tw-board]').forEach((b) => { b.onclick = () => openBoard(b.dataset.twBoard); });
doc.querySelectorAll('#twOnline [data-tw-mode]').forEach((b) => { b.onclick = () => { save.mode = b.dataset.twMode; persist(); onlineView(); }; });
$('twQuick').onclick = goQuick;
$('twCreate').onclick = async () => { const b = $('twCreate'); if (b.disabled) return; b.textContent = 'نفتح الغرفة…'; try {await enterRoom(client=>client.create(save.mode, Number($('twCapacity').value) || 8, save.mode==='ring'?null:$('twWorldChoice').value));} finally {b.textContent='افتح غرفة';} };
$('twJoin').onclick = async () => { const code = normalizeRoomCode($('twCode').value); if (code.length !== 6) { toast('الكود ستة أرقام'); return; } await enterRoom(client=>client.join(code)); };
$('twRoomStart').onclick = () => online?.send({ type: 'start' });
$('twRoomReady').onclick = () => {
  const me = online?.state?.players.find(p => p.id === online.me);
  if (me) online.send({ type: 'ready', ready: !me.ready });
};
$('twRoomShare').onclick = async () => { const url = location.origin + '/tower?room=' + online?.code; try { if (navigator.share) await navigator.share({ title: 'برج التحديات', text: (online?.state?.cup?'تعال نلعب كأس السلايم! الكود ':'تعال سابقني في برج التحديات! الكود ') + online?.code, url }); else { await navigator.clipboard.writeText(url); toast('نسخنا الرابط'); } } catch { /* cancelled */ } };
// 33.18.1: a direct invitation to a friend (it pops up on their screen), beside the shareable link
$('twRoomFriend').onclick = () => { const code = online?.code; if (!code) return; if (window.BS_SOCIAL?.openInvitePicker) window.BS_SOCIAL.openInvitePicker({ game: 'tower', roomCode: code, title: 'برج التحديات', isCurrent:()=>online?.code===code&&online.state?.status==='lobby' }); else $('twRoomShare').click(); };
$('twRoomLeave').onclick = leaveOnline;
$('twRoundLeave').onclick = leaveOnline;
$('twRoundAgain').onclick = () => { if (online?.state && !online.state.quick) { online.send({ type: 'start' }); return; } leaveOnline(); goQuick(); };
$('twPauseBtn').onclick = () => (game?.solo ? pause() : null);
$('twResume').onclick = resume;
$('twRestart').onclick = () => {
  const active=game;
  if (!active?.solo) return;
  resume();active.end();
  startRun({kind:active.kind,course:active.course,level:active.level,key:active.key,title:active.title});
};
$('twQuit').onclick = () => { resume(); game?.end(); show('twLobby'); lobby(); };
$('twSound').onclick = () => { save.sound = save.sound === false; persist(); audio.sfx = save.sound; settingsView(Boolean(game)); };
$('twResClose').onclick = () => { $('twResult').hidden = true; game?.end(); show('twLobby'); lobby(); };
doc.addEventListener('visibilitychange', () => { if (doc.hidden && game?.solo && !game.done) pause(); });
doc.addEventListener('visibilitychange',()=>{if(!doc.hidden)online?.wake();});window.addEventListener('online',()=>online?.wake());window.addEventListener('pagehide',()=>online?.suspend());window.addEventListener('pageshow',e=>{if(e.persisted&&online){online.suspended=false;online.wake();}});

// an invite link (or the friends' room) opens its room straight away
const PARTY = (new URLSearchParams(location.search).get('party') || '').replace(/\D/g, '').slice(0, 6);
const params = new URLSearchParams(location.search), invite = normalizeRoomCode(params.get('room'));
// a round of «الغرف»: a guest races under the name the group room knows (that is how the result finds
// them), and inside the group room's frame the room itself is the way out, so the page's own exits hide
const LINK = globalThis.BS_PARTY_LINK || null;
if (LINK?.name && !account()) $('twName').value = LINK.name;
if (LINK?.embedded) body.classList.add('tw-embedded');
show('twLobby'); lobby();
if (invite.length === 6) { show('twOnline'); onlineView(); enterRoom(client=>client.join(invite)); }
globalThis.BS_TOWER = Object.freeze({ play, openMap, levels: LEVELS.length, get state() { return { level: game?.level?.n || null, t: game ? game.clock() : null, runner: game ? { x: game.runner.x, y: game.runner.y, z: game.runner.z, cp: game.runner.cp, falls: game.runner.falls, finished: game.runner.finished } : null }; } });
