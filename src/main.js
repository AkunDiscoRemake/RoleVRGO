import {natal} from './natal.js';
import {crystalSkins} from './crystal.js';
import * as THREE from 'three';
import { loadModels, audioInit, setVolume, play } from './assets.js';
import { Player } from './player.js';
import { G } from './game.js';
import { ui } from './ui.js';
import { net, PUBLIC_MAP_ROOM } from './net.js';
import { maker } from './maker.js';
import { S } from './state.js';
import { perf } from './perf.js';
import { worldMat } from './world.js';
import { home } from './home.js';
import { voice } from './voice.js';
import { infect } from './infect.js';
import { weather } from './weather.js';
import { mounts } from './mounts.js';
import { jobs } from './jobs.js';
import { gp } from './gp.js';
import { rewards } from './rewards.js';
import { CatAvatar, defaultLook, cleanLook, FUR_COLORS, EYE_COLORS, PATTERNS, AGES, PRESETS, SPECIAL_SKINS, canWearSkin, allowedSkin, CAT_MODEL_STYLES } from './cat.js';
import { store, emit, on } from './util.js';
import { touch } from './touch.js';
import { marker } from './marker.js';
import { studio } from './studio/panel.js';
import { host } from './studio/host.js';
import { rec, downloadBlob, stamp } from './rec.js';
import { admin } from './admin.js';
import { LANG, LANGS, setLang, translateDOM } from './i18n.js';
import { music } from './music.js';
import { hands } from './hands.js';

THREE.ColorManagement.enabled = false; // pipeline em espaço gama: mais leve no Adreno 530 do Oculus Go
const $ = (id) => document.getElementById(id);
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local');
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.05, 400);
const player = new Player(scene, camera, renderer);
const basePR = Math.min(devicePixelRatio || 1, 2);
function resize() { if (renderer.xr.isPresenting) return; renderer.setPixelRatio(basePR * perf.scale); renderer.setSize(innerWidth, innerHeight, false); camera.fov = 72; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize);

// aplica o nível de qualidade escolhido pelo controlador
let shadowsOn = false;
perf.onApply((p) => {
  resize(); camera.far = Math.max(380, p.drawDist * 3); camera.updateProjectionMatrix();
  const sh = p.shadows === 2; if (sh !== shadowsOn) { shadowsOn = sh; renderer.shadowMap.enabled = sh; worldMat.needsUpdate = true; scene.traverse((o) => { if (o.material && o.material.isMeshLambertMaterial) o.material.needsUpdate = true; }); }
  if (renderer.xr.isPresenting && renderer.xr.setFoveation) renderer.xr.setFoveation(p.level <= 1 ? 1 : 0.5);
});

// ---------- prévia do gato no lobby ----------
import { postcard } from "./postcard.js";
const pv = new THREE.Scene();
pv.background = new THREE.Color(0x1a2646);
pv.add(new THREE.HemisphereLight(0xe4fffd, 0x654977, 2.35));
const pl = new THREE.DirectionalLight(0xffe2c1, 1.83);
pl.position.set(-2, 3, 4); pv.add(pl);
const rim = new THREE.DirectionalLight(0x83d7ff, 1.55);
rim.position.set(-2, 2, -4); pv.add(rim);
const stage = new THREE.Group();
pv.add(stage);
const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.86, 0.17, 48), new THREE.MeshLambertMaterial({ color: 0x834bb8 }));
plinth.position.y = -0.1; stage.add(plinth);
const stageHalo = new THREE.Mesh(new THREE.RingGeometry(0.74, 0.76, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe697, side: THREE.DoubleSide }));
stageHalo.position.y = -0.01; stage.add(stageHalo);
for (const [radius,y,color] of [[.78,-.04,0xffeb9d],[.84,-.15,0xff6996]]) {
  const trim = new THREE.Mesh(new THREE.TorusGeometry(radius,.032,6,48),new THREE.MeshBasicMaterial({color}));
  trim.rotation.x=Math.PI/2; trim.position.y=y; stage.add(trim);
}
const pcam = new THREE.PerspectiveCamera(40, 1, 0.1, 20); pcam.position.set(0, 0.85, 3.4); pcam.lookAt(0, 0.62, 0);
let look = cleanLook(store.get('look', null) || defaultLook()); let pcat = null;
function setPreview() { if (pcat) { stage.remove(pcat.root); pcat.dispose(); } pcat = new CatAvatar({ ...look, skin: allowedSkin(look.skin, S.d && S.d.level, admin.is, S.d?.ach,S.d?.crystal,S.d?.natal) }, '', { noTag: true }); stage.add(pcat.root); }
function layoutPreview() {
  const narrow = innerWidth <= 900;
  const pixelsToWorld = 2 * 3.4 * Math.tan(THREE.MathUtils.degToRad(pcam.fov / 2)) / innerHeight;
  stage.position.set(narrow ? 0 : innerWidth * 0.27 * pixelsToWorld, narrow ? (innerHeight / 2 - 148) * pixelsToWorld + 0.6 : 0, 0);
  stage.scale.setScalar(narrow ? 97 * pixelsToWorld : Math.min(1, innerWidth * 0.20 * pixelsToWorld));
  pcam.aspect = innerWidth / innerHeight;
  if (pv.background.isTexture) pv.background.dispose();
  pv.background = postcard(pcam.aspect);
  pcam.updateProjectionMatrix();
}
layoutPreview();
addEventListener('resize', layoutPreview);

// ---------- lobby (HTML) ----------
let started = false, chosen = store.get('room', PUBLIC_MAP_ROOM);
let lobbyReady = false, xrSupport, enteringXR = false;
let selectedMap = null, directoryTimer = null, mapLoading = false;
function swatches(el, list, key) { el.innerHTML = ''; list.forEach((c) => { const b = document.createElement('button'); b.className = 'sw' + (look[key] === c ? ' on' : ''); b.style.background = c; b.onclick = () => { look[key] = c; store.set('look', look); setPreview(); swatches(el, list, key); }; el.appendChild(b); }); }
function buildAngel() { // nível 100: escolher antes de começar se entra como Gato-Anjo (Keyboard Cat) ou com o seu gato normal
  const box = $('angelBox'), el = $('angel'); if (!box) return; const ok = S.d && S.d.level >= 100; box.style.display = ok ? 'block' : 'none'; if (!ok) return;
  const on = S.d.angel.got ? !!S.d.angel.on : !S.d.angel.pref || !!S.d.angel.on; el.innerHTML = '';
  [[1, '😇 Gato-Anjo (Keyboard Cat)'], [0, '🐱 Meu gato normal']].forEach(([v, n]) => { const b = document.createElement('button'); b.className = 'chip' + (+on === v && !look.skin ? ' on' : ''); b.textContent = n; b.onclick = () => { S.d.angel.on = v; S.d.angel.pref = 1; S.touch(); look.angel = v; look.skin = ''; store.set('look', look); setPreview(); buildAngel(); buildSpecialSkins(); }; el.appendChild(b); });
  if (!!look.angel !== on) { look.angel = on ? 1 : 0; setPreview(); }
}
function buildSpecialSkins() {
  const skins = SPECIAL_SKINS.filter((s) => canWearSkin(s, S.d && S.d.level, admin.is));
  if(S.d?.natal)skins.push(...natal);
  if(S.d?.crystal)skins.push(...crystalSkins);
  skins.push(...rewards.filter(r=>S.d?.ach.includes(r.ach)));
  $('specialBox').hidden = !skins.length;
  const list = $('specialSkins');
  list.textContent = '';
  for (const item of [{ id: '', n: 'Visual normal' }, ...skins]) {
    const button = document.createElement('button');
    button.className = 'chip' + ((look.skin || '') === item.id ? ' on' : '');
    button.textContent = item.n;
    button.onclick = () => { look.skin = item.id; store.set('look', look); setPreview(); buildSpecialSkins(); buildAngel(); };
    list.appendChild(button);
  }
}
function buildLobby() {
  $('name').value = store.get('name', '') || 'Gato' + Math.floor(100 + Math.random() * 900);
  swatches($('fur'), FUR_COLORS, 'fur'); swatches($('fur2'), FUR_COLORS, 'fur2'); swatches($('eyes'), EYE_COLORS, 'eyes');
  const pt = $('pattern'); pt.innerHTML = ''; PATTERNS.forEach((p, i) => { const b = document.createElement('button'); b.className = 'chip' + (look.pattern === i ? ' on' : ''); b.textContent = p; b.onclick = () => { look.pattern = i; store.set('look', look); setPreview(); buildLobby(); }; pt.appendChild(b); });
  const ag = $('age'); if (ag) { ag.innerHTML = ''; AGES.forEach((n, i) => { const b = document.createElement('button'); b.className = 'chip' + ((look.age | 0) === i ? ' on' : ''); b.textContent = ['🐈 ', '🎒 ', '🍼 '][i] + n; b.onclick = () => { look.age = i; store.set('look', look); setPreview(); buildLobby(); }; ag.appendChild(b); }); }
  const pr = $('presets'); if (pr) { pr.innerHTML = ''; PRESETS.forEach((p) => { const b = document.createElement('button'); b.className = 'chip'; b.textContent = p.n; b.onclick = () => { look = cleanLook(Object.assign({}, p.look, { acc: look.acc || 0, hat: p.look.hat, modelStyle: look.modelStyle })); if (p.look.hat) { const sv = store.get('save', null); if (sv && sv.d && Array.isArray(sv.d.hats) && sv.d.hats.indexOf(p.look.hat) < 0) { sv.d.hats.push(p.look.hat); store.set('save', sv); } look._gift = p.look.hat; } store.set('look', look); setPreview(); buildLobby(); }; pr.appendChild(b); }); }
  buildSpecialSkins();
  drawCatModelOptions();
}
function drawCatModelOptions() {
  const group = $('catModel');
  group.textContent = '';
  for (const style of CAT_MODEL_STYLES) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip' + (look.modelStyle === style.id ? ' on' : '');
    b.setAttribute('aria-pressed', String(look.modelStyle === style.id));
    b.textContent = style.name;
    b.onclick = () => {
      if (look.modelStyle === style.id) return;
      look.modelStyle = style.id;
      store.set('look', look);
      setPreview();
      drawCatModelOptions();
      group.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
    };
    group.appendChild(b);
  }
}
function drawRooms(list) {
  const el = $('rooms'), counts = net.roomCounts(); el.innerHTML = '';
  (list || []).forEach((r) => { const b = document.createElement('button'); b.className = 'room' + (!selectedMap && chosen.code === r.code ? ' on' : ''); b.textContent = (r.permanent ? '★ ' : '') + r.name + ' — ' + (counts[r.code] || 0) + ' online'; b.onclick = () => chooseRoom({ code: r.code, name: r.name, pub: true }); el.appendChild(b); });
  if (!chosen.pub) { const b = document.createElement('button'); b.className = 'room' + (!selectedMap ? ' on' : ''); b.textContent = '🔒 ' + chosen.name + ' [' + chosen.code + ']'; b.onclick = () => chooseRoom(chosen); el.appendChild(b); }
}
let roomList = [];
function chooseRoom(room) { if (mapLoading) return; chosen = room; selectedMap = null; drawRooms(roomList); updateMapButtons(); }
function updateMapButtons() {
  const counts = net.publicMapCounts();
  for (const b of $('publicMaps').querySelectorAll('button')) {
    const id = b.dataset.map;
    b.classList.toggle('on', selectedMap === id);
    b.setAttribute('aria-pressed', String(selectedMap === id));
    b.textContent = b.dataset.title + ' — ' + (counts[id] || 0) + ' online';
  }
}
async function refreshPublicMaps() {
  if (started || !net.online) return;
  const list = $('publicMaps'), done = () => { if (!started) directoryTimer = setTimeout(refreshPublicMaps, 30000); };
  if (!list.children.length) list.textContent = 'Carregando mapas públicos...';
  try {
    const publicMaps = await maker.list();
    if (started) return;
    list.textContent = '';
    if (!publicMaps.length) list.textContent = 'Nenhum mapa público disponível.';
    for (const map of publicMaps) {
      const b = document.createElement('button');
      b.className = 'room'; b.dataset.map = map.id; b.dataset.title = map.name + ' · ' + map.author;
      b.onclick = () => { if (mapLoading) return; selectedMap = map.id; drawRooms(roomList); updateMapButtons(); $('status').textContent = 'Mapa selecionado: ' + map.name; };
      list.appendChild(b);
    }
    updateMapButtons();
  } catch {
    if (!list.children.length) list.textContent = 'Mapas públicos indisponíveis. Tentando novamente...';
  } finally { done(); }
}
// ⛔ banido: tela cheia com motivo e prazo (no lobby e, se for banido jogando, na hora)
function showBan(b) {
  const until = b && b.until ? new Date(b.until) : null, el = document.createElement('div');
  el.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(12,8,20,0.96);color:#fff;display:flex;align-items:center;justify-content:center;font-family:Inter,system-ui,sans-serif;text-align:center;padding:24px';
  el.innerHTML = '<div style="max-width:520px"><div style="font-size:64px">⛔</div><h1 style="margin:8px 0 12px"></h1><p style="font-size:18px;color:#ffd0d0"></p><p style="font-size:16px;color:#c8c8e0"></p><p style="font-size:14px;color:#9a98b8;margin-top:20px"></p></div>';
  el.querySelector('h1').textContent = 'Você foi banido do RoleVRGO'; el.querySelectorAll('p')[2].textContent = 'Se você acha que foi um engano, fale com o admin.';
  el.querySelectorAll('p')[0].textContent = 'Motivo: ' + ((b && b.reason) || 'regras do jogo');
  el.querySelectorAll('p')[1].textContent = until ? 'Até ' + until.toLocaleString() : 'Banimento permanente';
  document.body.appendChild(el);
}
on('banned', (b) => { try { const s = renderer.xr.getSession && renderer.xr.getSession(); if (s) s.end(); } catch (e) { /* ok */ } net.leave(); net.online = false; player.frozen = true; showBan(b); });
async function beforeDeadline(promise, ms, onTimeout) {
  let timer;
  try {
    return await Promise.race([promise, new Promise((_, reject) => {
      timer = setTimeout(() => { if (onTimeout) onTimeout(); reject(new Error('Tempo de espera esgotado.')); }, ms);
    })]);
  } finally { clearTimeout(timer); }
}
function drawVRStatus() {
  const button = $('vr');
  button.disabled = !lobbyReady || xrSupport === false || xrSupport === undefined || enteringXR;
  button.textContent = xrSupport === undefined ? 'Verificando VR...' : xrSupport === false ? 'VR não disponível neste navegador' : xrSupport === null ? 'Tentar entrar em VR' : '🥽 Entrar em VR';
  $('vr2').style.display = started && !cardboard && !renderer.xr.isPresenting && !button.disabled ? 'block' : 'none';
}
async function checkVR() {
  const xr = navigator.xr;
  if (!xr || typeof xr.requestSession !== 'function') xrSupport = false;
  else if (typeof xr.isSessionSupported !== 'function') xrSupport = null;
  else {
    try { xrSupport = !!(await beforeDeadline(xr.isSessionSupported('immersive-vr'), 4500)); }
    catch { xrSupport = null; }
  }
  drawVRStatus();
}
async function boot() {
  translateDOM(document.body);
  checkVR();
  const ls = $('lang'); LANGS.forEach((l) => { const o = document.createElement('option'); o.value = l[0]; o.textContent = l[1]; if (l[0] === LANG) o.selected = true; ls.appendChild(o); });
  ls.onchange = () => { setLang(ls.value); store.set('name', $('name').value); location.reload(); };
  buildLobby(); setPreview(); resize();
  const st = $('status');
  try { st.textContent = 'Carregando modelos (Kenney)...'; await beforeDeadline(loadModels(), 30000); } catch (e) { $('lobby').classList.remove('booting'); st.textContent = 'Erro ao carregar os modelos: ' + e.message; return; }
  st.textContent = 'Conectando ao servidor...';
  const saved = store.get('save', null);
  try {
    const request = new AbortController();
    const prof = await beforeDeadline(net.init($('name').value, look, request.signal), 10000, () => request.abort());
    S.load(prof.data && Object.keys(prof.data).length ? prof.data : (saved ? saved.d : null));
    if (prof.name && !store.get('name', '')) $('name').value = prof.name;
    if (prof.look && prof.look.fur && !store.get('look', null)) { look = cleanLook(prof.look); buildLobby(); setPreview(); }
    buildAngel();
    if (net.isAdmin) { admin.is = true; admin.ids.add(net.id); } admin.start(); refreshAdm(); buildSpecialSkins(); setPreview();
    net.joinLobby(); on('lobby', () => { if (!started) { drawRooms(roomList); updateMapButtons(); $('online').textContent = net.onlineCount() + ' gato(s) online agora'; } });
    net.rooms().then((rooms) => { roomList = rooms; if (!started) drawRooms(roomList); }).catch((e) => console.warn('Salas', e.message));
    st.textContent = 'Conectado ✔  Seu código de amigo: ' + net.friendCode;
  } catch (e) {
    if (e && e.ban) { showBan(e.ban); return; }
    console.warn(e); S.load(saved ? saved.d : null); net.online = false; buildAngel(); buildSpecialSkins(); setPreview();
    st.textContent = '⚠ Sem conexão com o servidor — modo solo offline (progresso salvo só neste aparelho).'; $('roomsBox').style.display = 'none';
  }
  if (/RoleVRGOApp/.test(navigator.userAgent) && $('dlApp')) $('dlApp').style.display = 'none'; $('play').disabled = false; $('card').disabled = false; $('studioBtn').disabled = false;
  $('lobby').classList.remove('booting');
  lobbyReady = true; drawVRStatus();
  refreshPublicMaps();
}
$('joinCode').onclick = async () => { const c = $('code').value.trim().toUpperCase(); if (!c || !net.online || mapLoading) return; try { const r = await net.roomGet(c); if (r) { chooseRoom({ code: r.code, name: r.name, pub: r.is_public }); $('status').textContent = 'Sala encontrada: ' + r.name; } else $('status').textContent = 'Sala "' + c + '" não encontrada.'; } catch (e) { $('status').textContent = 'Erro ao buscar a sala.'; } };
$('newPriv').onclick = async () => { if (!net.online || mapLoading) return; try { const r = await net.rpc('rv_room_create', { p_name: 'Sala de ' + $('name').value, p_public: false }); chooseRoom({ code: r.code, name: r.name, pub: false }); $('status').textContent = 'Sala privada criada! Código para os amigos: ' + r.code; } catch (e) { $('status').textContent = 'Não foi possível criar a sala.'; } };

// nome "hark" é reservado ao admin: pede a senha uma vez; depois o aparelho fica registrado no servidor
const isJeny = () => /^jeny$/i.test(($('name').value || '').trim());
const isReservedAdmin = () => isJeny() || /^hark/i.test(($('name').value || '').trim());
function refreshAdm() { $('admRow').style.display = isReservedAdmin() && !admin.is ? 'block' : 'none'; }
$('name').addEventListener('input', refreshAdm);
$('admUnlock').onclick = () => gate();
async function gate() {
  if (!isReservedAdmin() || admin.is) return true;
  const m = $('admMsg'); if (!net.online) { m.textContent = 'Sem conexão com o servidor: não dá para entrar como admin agora.'; return false; }
  const pw = $('admPw').value; if (!pw) { m.textContent = 'Digite a senha de admin, ou escolha outro nome.'; $('admPw').focus(); return false; }
  m.textContent = 'Conferindo...';
  try { const r = await admin.login(pw, isJeny()); if (r.ok) { m.textContent = '✔ Admin confirmado neste aparelho'; $('admPw').value = ''; refreshAdm(); buildSpecialSkins(); setPreview(); return true; } m.textContent = r.wait ? 'Muitas tentativas. Espere 15 minutos.' : 'Senha incorreta ou aparelho diferente.'; return false; }
  catch (e) { m.textContent = /rv_admin|PGRST202|schema cache/.test(e.message || '') ? 'O banco ainda não tem o admin (rode supabase/admin.sql).' : 'Erro: ' + (e.message || e); return false; }
}
function start(map = null) {
  if (started) return; started = true;
  clearTimeout(directoryTimer);
  look.skin = allowedSkin(look.skin, S.d.level, admin.is, S.d.ach,S.d.crystal,S.d.natal);
  S.name = ($('name').value || 'Gato').trim().slice(0, 16) || 'Gato'; if (look._gift != null) { if (S.d && S.d.hats.indexOf(look._gift) < 0) S.d.hats.push(look._gift); delete look._gift; } S.look = look; look.angel = (S.d.angel.got ? S.angelOn() : S.d.level >= 100 && !(S.d.angel.pref && !S.d.angel.on)) ? 1 : 0; store.set('name', S.name); store.set('look', look); store.set('room', chosen);
  $('lobby').style.display = 'none'; $('hint').style.display = 'block';
  if (!$('vr').disabled) $('vr2').style.display = 'block';
  audioInit(); setVolume(store.get('vol', 0.8)); player.side = store.get('side', player.side); const tm = store.get('turn', 30); player.smoothTurn = tm === 0; player.snapA = (tm || 30) * Math.PI / 180;
  perf.setProfile(store.get('profile', 'balanced'));
  const room = map ? PUBLIC_MAP_ROOM : chosen;
  G.room = room.code; G.roomName = room.name; G.roomPublic = room.pub;
  G.init(scene, camera, renderer, player); ui.init(scene, camera, player);
  on('map', (id) => music.setMap(id)); music.start();
  setTimeout(() => { if (!cardboard && !renderer.xr.isPresenting && touch.want()) { touch.init(player, canvas); $('hint').style.display = 'none'; S.toast('📱 Joystick à esquerda para andar · arraste a tela para olhar · toque rápido para usar · ⤒ pula', '#bfe6ff'); } }, 300);
  if (store.get('plusOn', false)) setTimeout(() => marker.start(player, renderer), 1500);
  if (map) maker.openRecord(G, map);
  else G.loadMap('village');
  S.touch(); emit('saveNow'); S.streakCheck(); S.checkAccs(); S.angelCheck();
  if (net.online) { G.refreshFriends(); if (S.d.party) net.joinParty(S.d.party); }
  if (!map && !(S.d.stats.fling > 0)) setTimeout(() => S.toast('Fale com a Mimi (❗) à sua frente. Menu: touchpad / tecla M', '#bfe6ff'), 1500);
}
async function startSelected() {
  if (started) return true;
  if (!selectedMap) { start(); return true; }
  if (mapLoading) return false;
  mapLoading = true;
  $('status').textContent = 'Carregando mapa...';
  try {
    const map = await maker.fetch(selectedMap, true);
    if (map) { start(map); return true; }
    selectedMap = null;
    drawRooms(roomList); updateMapButtons();
    $('status').textContent = 'Este mapa não está mais público.';
  } catch { $('status').textContent = 'Não foi possível abrir o mapa público.'; }
  finally { mapLoading = false; }
  return false;
}
async function enterVR() {
  if (!lobbyReady || enteringXR || mapLoading || !(await gate())) return;
  if (!navigator.xr || enteringXR || renderer.xr.isPresenting) return;
  enteringXR = true; drawVRStatus();
  try {
    renderer.xr.setFramebufferScaleFactor(perf.fbScale());
    let expired = false;
    const request = navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] }).then(async (session) => {
      if (expired) { await session.end(); return null; }
      return session;
    });
    const session = await beforeDeadline(request, 15000, () => { expired = true; });
    await renderer.xr.setSession(session);
    if (!(await startSelected())) { await session.end(); return; }
    audioInit(); music.start(); perf.apply();
    if (session.frameRate) perf.target = Math.min(72, session.frameRate);
    $('hint').style.display = 'none';
    session.addEventListener('end', () => { perf.target = 60; resize(); $('hint').style.display = 'block'; drawVRStatus(); });
  } catch (e) {
    const message = 'Não foi possível iniciar o VR: ' + e.message;
    if (started) S.toast(message, '#ff9a8a'); else $('status').textContent = message;
  } finally { enteringXR = false; drawVRStatus(); }
}
$('play').onclick = async () => { if (!mapLoading && await gate()) await startSelected(); }; $('vr').onclick = enterVR; $('vr2').onclick = enterVR;
// ---------- VR Box / Cardboard: tela dividida + giroscópio do celular (sem WebXR) ----------
let cardboard = false; const stereo = new THREE.StereoCamera(); stereo.eyeSep = 0.064;
async function enterCardboard() {
  if (mapLoading || !(await gate())) return;
  let noGyro = false;
  try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') noGyro = true; } } catch (e) { /* navegadores sem pedido de permissão */ }
  // tela cheia e trava de paisagem são opcionais: não esperamos por elas (alguns navegadores nunca respondem)
  const el = document.documentElement; try { const f = el.requestFullscreen ? el.requestFullscreen() : el.webkitRequestFullscreen ? el.webkitRequestFullscreen() : null; if (f && f.then) f.then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); }).catch(() => {}); } catch (e) { /* tela cheia opcional */ }
  try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {}); } catch (e) { /* sem wake lock */ }
  cardboard = true; touch.show(false); player.enableCardboard(); if (!store.get('profile', null)) store.set('profile', 'performance');
  if (!(await startSelected())) {
    cardboard = false; player.card = false;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    return;
  }
  $('hint').style.display = 'none'; $('vr2').style.display = 'none'; if ($('ht').checked) hands.start();
  setTimeout(() => { if (cardboard) S.toast('VR Box: B ou Start abre o menu · A ou toque confirma · olhe para mirar', '#bfe6ff'); }, 2500);
  setTimeout(() => { if (noGyro || !player.devOK) S.toast('Sem sensor de movimento: arraste o dedo na tela para olhar', '#ff9a8a'); }, 6000);
}
$('card').onclick = enterCardboard;
self.RVcard = { exit() { cardboard = false; player.card = false; if (touch.want()) { touch.init(player, canvas); touch.show(true); } renderer.setScissorTest(false); resize(); if (document.exitFullscreen && document.fullscreenElement) document.exitFullscreen(); }, get on() { return cardboard; }, enter: enterCardboard };

// ---------- loop ----------
let photoReq = false, shotHud = null, comfortVig = store.get('vignette', true);
self.RVphoto = () => { if (renderer.xr.isPresenting) { S.toast('📸 Dentro do VR, use a captura de tela do próprio headset', '#ffd76a'); return; } photoReq = true; }; self.RVvig = (v) => { if (v != null) { comfortVig = v; store.set('vignette', v); } return comfortVig; };
const vig = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 22, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false })); m.position.z = -0.2; m.renderOrder = 998; m.visible = false; camera.add(m); return m; })();
let last = 0;
addEventListener('keydown', (e) => { if (e.code === 'KeyP' && started && !(e.target && e.target.tagName === 'INPUT') && !(ui.open && ui.page === 'kb')) self.RVphoto(); if (e.code === 'KeyR' && started && !(e.target && e.target.tagName === 'INPUT') && !(ui.open && ui.page === 'kb')) { const m = rec.toggle(canvas); if (m) S.toast(m, '#ff9a8a'); } });
renderer.setAnimationLoop((t, frame) => {
  const dt = Math.min(0.05, Math.max(0.001, (t - last) / 1000)); const raw = (t - last) / 1000; last = t;
  if (!started) { if (pcat) { pcat.root.position.y = .018 + .018*Math.sin(t/440); pcat.root.rotation.y = Math.PI + Math.sin(t / 1400) * 0.9; pcat.update(dt); } renderer.render(pv, pcam); return; }
  perf.tick(raw);
  // resolução dinâmica dentro do VR (quando o navegador suporta viewport scaling)
  if (frame && renderer.xr.isPresenting) { const ref = renderer.xr.getReferenceSpace(), pose = ref && frame.getViewerPose(ref); if (pose) for (const v of pose.views) if (v.requestViewportScale) v.requestViewportScale(Math.max(0.5, perf.scale)); }
  if (hands.on && hands.tick(performance.now())) { if (hands.pinch) player._press(); else player._release(); }
  G.update(dt); ui.update(dt); rec.tick();
  // vinheta de conforto: escurece as bordas em movimento rápido (reduz enjoo no VR)
  { const want = comfortVig && (renderer.xr.isPresenting || cardboard) ? Math.min(0.85, Math.max(0, (player.speed - 2.4) / 4, player.wasTouching && player.speed > 1.5 ? 0.35 : 0, player.swimming ? 0.2 : 0)) : 0; vig.material.opacity += (want - vig.material.opacity) * Math.min(1, dt * 6); vig.visible = vig.material.opacity > 0.02; }
  const shot = photoReq; if (shot) { photoReq = false; shotHud = [ui.hud.visible, ui.cross.visible, G.laser.visible, vig.visible]; ui.hud.visible = false; ui.cross.visible = false; G.laser.visible = false; vig.visible = false; }
  if (cardboard && !renderer.xr.isPresenting) { // dois olhos lado a lado
    const w = canvas.width, h = canvas.height, hw = Math.floor(w / 2); if (camera.aspect !== hw / h) { camera.aspect = hw / h; camera.fov = 86; camera.updateProjectionMatrix(); }
    scene.updateMatrixWorld(); camera.updateMatrixWorld(); stereo.aspect = 1; stereo.update(camera); stereo.cameraL.projectionMatrix.copy(camera.projectionMatrix); stereo.cameraR.projectionMatrix.copy(camera.projectionMatrix);
    renderer.setScissorTest(true); renderer.setScissor(0, 0, hw / renderer.getPixelRatio(), h / renderer.getPixelRatio()); renderer.setViewport(0, 0, hw / renderer.getPixelRatio(), h / renderer.getPixelRatio()); renderer.render(scene, stereo.cameraL);
    renderer.setScissor(hw / renderer.getPixelRatio(), 0, hw / renderer.getPixelRatio(), h / renderer.getPixelRatio()); renderer.setViewport(hw / renderer.getPixelRatio(), 0, hw / renderer.getPixelRatio(), h / renderer.getPixelRatio()); renderer.render(scene, stereo.cameraR);
    renderer.setScissorTest(false);
  } else
  renderer.render(scene, camera);
  // SEGURANÇA: nada de desenhar visões extras no meio de um quadro de VR (alternar imagens pisca a tela e pode causar crise epiléptica).
  // Gravar vídeo e tirar foto só funcionam fora do VR; no headset use a captura do próprio aparelho.
  if (shot) { // foto: baixa o PNG do canvas (fora do VR)
    canvas.toBlob((b) => { if (b) { downloadBlob(b, 'rolevrgo-foto-' + stamp() + '.png'); S.toast('📸 Foto salva em Downloads', '#9cf09c'); play('click', 0.8); } else S.toast('Não foi possível salvar a foto', '#ff9a8a'); }, 'image/png');
    [ui.hud.visible, ui.cross.visible, G.laser.visible, vig.visible] = shotHud;
  }
});
on('look', () => { /* a cor das patas vem de S.look a cada quadro */ });
addEventListener('beforeunload', () => { net.leave(); });
player.handTrack = hands;
import('./maker.js').then(({ maker }) => { self.RV.maker = maker; const f = $('file'); if (f) f.onchange = () => { const file = f.files && f.files[0]; f.value = ''; if (!file) return; S.toast('Importando ' + file.name + '...', '#bfe6ff'); maker.importFile(file).then((e) => S.toast(e || 'Asset importado! Ele já está no pincel.', e ? '#ff9a8a' : '#9cf09c')).catch((e) => S.toast('Falha ao importar: ' + (e && e.message ? e.message : e), '#ff9a8a')); }; });
{ // 🌈 easter egg: código Konami (↑↑↓↓←→←→BA) deixa um rastro de arco-íris por 1 minuto
  const K = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA']; let ki = 0;
  addEventListener('keydown', (e) => { if (!started) return; ki = e.code === K[ki] ? ki + 1 : e.code === K[0] ? 1 : 0; if (ki === K.length) { ki = 0; G.rainbowT = 60; S.stat('konami'); S.toast('🌈 Código secreto ativado! Rastro de arco-íris por 1 minuto', '#ff9ad0'); emit('banner', '🌈 ↑↑↓↓←→←→BA', 3); G._confetti && G._confetti(60); } });
}
rec.isVR = () => renderer.xr.isPresenting; renderer.xr.addEventListener('sessionend', () => { if (!cardboard && touch.el) touch.show(true); }); on('openChat', () => { const t = prompt('Mensagem para a sala'); if (t && t.trim()) G.say(t.trim().slice(0, 60)); }); renderer.xr.addEventListener('sessionstart', () => { touch.show(false); if (rec.on) { rec.stop(); S.toast('⏹ Gravação parada: o gravador do jogo não funciona dentro do VR', '#ffd76a'); } });
$('studioBtn').onclick = async () => { if (mapLoading || !(await gate())) return; start(); setTimeout(() => studio.enter(G), 400); };
self.RV = { host, studio, marker, touch, G, S, net, perf, player, ui, rec, music, hands, admin, home, voice, infect, weather, mounts, jobs, gp, CatAvatar, PRESETS }; // para depuração no console
boot().catch((e) => { $('lobby').classList.remove('booting'); console.error(e); $('status').textContent = 'Não foi possível carregar o jogo: ' + e.message; });
