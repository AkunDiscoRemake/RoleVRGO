import {missingYork} from './yorkilly.js';
import {tideCast,tideMenu} from './tide.js';
import {arcade,arcadeTick,danceMenu} from './arcade.js';
import {virada} from './rewards.js';
import {kaitunPanel} from './kaitun.js';
import {central} from './adminHub.js';
import {natal,buyNatal,missing,price as natalPrice} from './natal.js';
import {crystalSkins,buyCrystal,crystalPrice} from './crystal.js';
import {passport,trails,cycleTrail,rank,ranks,goals,claim} from './rider.js';
import * as THREE from 'three';
import { G } from './game.js';
import { S } from './state.js';
import { net, PUBLIC_MAP_ROOM } from './net.js';
import { perf } from './perf.js';
import { games, dayKey, openFestival, cancelFestival } from './festival.js';
import { chapter } from './story.js';
import { book } from './echoes.js';
import { rewards } from './rewards.js';
import { themes } from './palette.js';
import { MAPS, MAP_ORDER, MAP_ICONS } from './maps.js';
import { ITEMS, RARITY, QUESTS, ACHIEVEMENTS, PROFS, SHOPS, PICKS, GLOVES, RODS, QUICK_CHAT, EVENTS, currentEvent, eventInBlock, HELD, PROPS, RECIPES, ACCS, PERKS, ALBUM } from './data.js';
import { music } from './music.js';
import { hands } from './hands.js';
import { LANG, LANGS, setLang, langName } from './i18n.js';
import { admin, EFFECTS, EVENTS_ADM } from './admin.js';
import { ENEMIES, BOSS_NAMES, PETS } from './data.js';
import { maker, SKIES, GROUNDS, MOODS, AMBS, COLORS, CAT_ORDER } from './maker.js';
import { rec } from './rec.js';
import { FUR_COLORS, EYE_COLORS, PATTERNS, HATS, EMOTES, roundRect, AGES, OUTFITS, LASERS, PRESETS, SPECIAL_SKINS, canWearSkin, allowedSkin, CAT_MODEL_STYLES } from './cat.js';
import { voice } from './voice.js';
import { mounts, MOUNTS } from './mounts.js';
import { jobs, JOBS, COOK, priceOf } from './jobs.js';
import { infect } from './infect.js';
import { gp, DIFFS } from './gp.js';
import { weather } from './weather.js';
import { home, HOUSES, FURN, FCATS, FURN_BY, WALLS, FLOORS, COLS, COL_NAMES } from './home.js';
import { play, setVolume, audioVolume } from './assets.js';
import { on, emit, store, clamp } from './util.js';
import { VERSION } from './config.js';
import { marker } from './marker.js';

// Menu e HUD desenhados em canvas e exibidos como painéis 3D. O "laser" do controle
// (ou o centro da tela no desktop) aponta; o gatilho clica. Todos os botões fazem algo real.
const W = 768, H = 512, PW = 1.5, PH = 1.0;
const TABS = [['map', '🗺 Mapa'], ['events', '🌟 Eventos'], ['voice', '🎙 Voz'], ['bag', '🎒 Bolsa'], ['quests', '📜 Missões'], ['profile', '🐱 Perfil'], ['social', '👥 Social'], ['emotes', '😺 Emotes'], ['maker', '🛠 Criar'], ['config', '⚙ Config']];
const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _n = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _c = new THREE.Vector3(), _hit = new THREE.Vector3();
const cardPanelOffset = new THREE.Vector3();

export const ui = {
  open: false, page: 'map', sub: 'room', scroll: 0, widgets: [], hover: null, npc: null, line: 0, kb: null, rooms: null, msg: '', shopSell: false,
  toasts: [], hudDirty: true, hudT: 0,

  init(scene, camera, player) {
    this.scene = scene; this.camera = camera; this.player = player;
    this.canvas = document.createElement('canvas'); this.canvas.width = W; this.canvas.height = H; this.g = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.minFilter = THREE.LinearFilter; this.tex.generateMipmaps = false;
    this.panel = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, fog: false, depthTest: false })); this.panel.renderOrder = 20; this.panel.visible = false; scene.add(this.panel);
    this.hl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, fog: false, depthTest: false })); this.hl.renderOrder = 21; this.hl.visible = false; this.panel.add(this.hl);
    this.dot = new THREE.Mesh(new THREE.CircleGeometry(0.012, 10), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, fog: false, depthTest: false })); this.dot.renderOrder = 22; this.dot.visible = false; this.panel.add(this.dot);
    // HUD preso à cabeça (parte de baixo do campo de visão)
    this.hc = document.createElement('canvas'); this.hc.width = 512; this.hc.height = 160; this.hg = this.hc.getContext('2d');
    this.htex = new THREE.CanvasTexture(this.hc); this.htex.minFilter = THREE.LinearFilter; this.htex.generateMipmaps = false;
    this.hud = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.28), new THREE.MeshBasicMaterial({ map: this.htex, transparent: true, fog: false, depthTest: false, depthWrite: false })); this.hud.renderOrder = 15; this.hud.position.set(0, -0.36, -1.15); this.hud.rotation.x = -0.25; camera.add(this.hud);
    // faixa de anúncio (mensagens globais e eventos do admin)
    this.bc = document.createElement('canvas'); this.bc.width = 768; this.bc.height = 96; this.btex = new THREE.CanvasTexture(this.bc); this.btex.minFilter = THREE.LinearFilter; this.btex.generateMipmaps = false;
    this.banner = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.15), new THREE.MeshBasicMaterial({ map: this.btex, transparent: true, fog: false, depthTest: false, depthWrite: false })); this.banner.renderOrder = 16; this.banner.position.set(0, 0.3, -1.2); this.banner.visible = false; camera.add(this.banner); this.bannerT = 0;
    on('banner', (txt, secs) => { const g = this.bc.getContext('2d'); g.clearRect(0, 0, 768, 96); const grd = g.createLinearGradient(0, 0, 768, 0); grd.addColorStop(0, 'rgba(120,70,10,0.0)'); grd.addColorStop(0.12, 'rgba(120,70,10,0.9)'); grd.addColorStop(0.88, 'rgba(120,70,10,0.9)'); grd.addColorStop(1, 'rgba(120,70,10,0.0)'); g.fillStyle = grd; g.fillRect(0, 10, 768, 76);
      g.strokeStyle = '#ffd76a'; g.lineWidth = 3; g.beginPath(); g.moveTo(60, 12); g.lineTo(708, 12); g.moveTo(60, 84); g.lineTo(708, 84); g.stroke(); g.font = 'bold 34px "Trebuchet MS",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; let t = String(txt); while (t.length > 4 && g.measureText(t).width > 680) t = t.slice(0, -2); if (t !== String(txt)) t += '…'; g.fillStyle = '#fff6d0'; g.fillText(t, 384, 49); this.btex.needsUpdate = true; this.banner.visible = true; this.bannerT = secs || 5; });
    // chat na visão: últimas mensagens aparecem por alguns segundos (no VR não há outra forma de ver o chat sem abrir o menu)
    this.cc = document.createElement('canvas'); this.cc.width = 512; this.cc.height = 112; this.ctex = new THREE.CanvasTexture(this.cc); this.ctex.minFilter = THREE.LinearFilter; this.ctex.generateMipmaps = false;
    this.chatPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.11), new THREE.MeshBasicMaterial({ map: this.ctex, transparent: true, fog: false, depthTest: false, depthWrite: false })); this.chatPlane.renderOrder = 15; this.chatPlane.position.set(-0.43, -0.24, -1.1); this.chatPlane.rotation.set(-0.15, 0.32, 0, 'YXZ'); this.chatPlane.visible = false; camera.add(this.chatPlane); this.chatT = 0;
    on('chat', () => { const log = G.chatLog.slice(-3), g = this.cc.getContext('2d'); g.clearRect(0, 0, 512, 112); if (!log.length) return; g.fillStyle = 'rgba(14,12,30,0.62)'; roundRect(g, 0, 0, 512, 112, 14); g.fill(); g.textBaseline = 'middle';
      log.forEach((m, i) => { const y = 112 - (log.length - i) * 34 + 14; g.font = 'bold 20px "Trebuchet MS",sans-serif'; let w = String(m.who); if (w.length > 14) w = w.slice(0, 13) + '…'; g.fillStyle = '#ffd76a'; g.fillText(w + ':', 12, y); const wx = 12 + g.measureText(w + ': ').width; g.font = '20px "Trebuchet MS",sans-serif'; g.fillStyle = '#fff'; let t = String(m.text); while (t.length > 2 && g.measureText(t).width > 500 - wx) t = t.slice(0, -2); if (t !== String(m.text)) t += '…'; g.fillText(t, wx, y); });
      this.ctex.needsUpdate = true; this.chatPlane.visible = true; this.chatT = 9; });
    // mira (desktop)
    this.cross = new THREE.Mesh(new THREE.RingGeometry(0.004, 0.007, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, fog: false, depthTest: false })); this.cross.position.z = -0.6; this.cross.renderOrder = 30; camera.add(this.cross);
    player.onMenu = () => this.toggle();
    player.onBack = () => this.quick();
    player.menuOpen = () => this.open;
    player.onMenuMove = (direction) => this.moveFocus(direction);
    player.typing = () => this.open && this.page === 'kb';
    G.uiClick = (fromPad) => this.click(fromPad);
    on('toast', (t, c) => { this.toasts.push({ t, c: c || '#fff', life: 4.5 }); if (this.toasts.length > 3) this.toasts.shift(); this.hudDirty = true; });
    for (const ev of ['hp', 'xp', 'coins', 'net', 'combo', 'map', 'event', 'rec']) on(ev, () => { this.hudDirty = true; });
    on('view', (m) => { S.toast('📷 Câmera: ' + ['1ª pessoa', '2ª pessoa', '3ª pessoa'][m - 1], '#bfe6ff'); this.dirty = true; });
    for (const ev of ['inv', 'coins', 'players', 'friends', 'party', 'chat', 'lobby', 'map', 'meta', 'hands', 'voice', 'talking', 'event', 'admin', 'bansChanged']) on(ev, () => { if (this.open) this.dirty = true; });
    on('dialog', (n) => { this.npc = n; this.line = Math.floor(Math.random() * n.lines.length); this.show('dialog'); });
    on('friendsDirty', () => G.refreshFriends()); on('partyChat', (m) => { G._log('[grupo] ' + m.n, m.x); play('msg', 0.4); });
    on('combo', (n) => { this.combo = n; });
    on('maker', () => { if (this.open) this.dirty = true; }); on('key', (c) => { if (!(this.open && this.page === 'kb')) { if (!home.key(c)) maker.key(c); } }); on('home', () => { if (this.open) this.dirty = true; }); on('nukeChoose', () => this.show('q_nuke')); on('gpChoose', () => this.show('q_gp')); on('wearLook', () => this._look()); on('shopOpen', (mine) => { if (mine) this.show('q_shopown'); else { jobs.ask(home.owner); this.show('q_shop'); } }); for (const ev of ['shop', 'job', 'inv']) on(ev, () => { if (this.open) this.dirty = true; });
    on('makerText', (o) => this.keyboard(o.k === 'npc' ? 'NPC — escreva "Nome: fala"' : 'Texto da placa', '', 60, (t) => { if (o.k === 'npc') { const i = t.indexOf(':'); o.d = { name: (i > 0 ? t.slice(0, i) : 'Gato').trim().slice(0, 16), text: (i > 0 ? t.slice(i + 1) : t).trim() }; } else o.d = { text: t }; maker.commit(o); }, 'close'));
    addEventListener('keydown', (e) => {
      if (e.target && e.target.tagName === 'INPUT') return;
      if(G.tide&&!this.open&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
        const i=['KeyI','KeyO','KeyK','KeyL'].indexOf(e.code);
        if(i>=0){tideCast(G,i);return;}
      }
      if (this.open && this.page === 'kb') { if (e.key === 'Enter') this._kbDone(); else if (e.key === 'Backspace') { this.kb.text = this.kb.text.slice(0, -1); this.dirty = true; } else if (e.key === 'Escape') this._kbBack(); else if (e.key.length === 1 && this.kb.text.length < this.kb.max) { this.kb.text += e.key; this.dirty = true; } e.preventDefault(); }
      else if (e.code === 'Enter' && !this.open) { this.keyboard('Mensagem para a sala', '', 60, (t) => { G.say(t); }, 'close'); }
      else if (e.code === 'Escape' && this.open) this.hide();
      else if (e.code === 'Backspace') { e.preventDefault(); this.quick(); }
      else if (e.code === 'KeyJ' && !this.open) mounts.toggle();
      else if (e.code === 'KeyN' && !this.open) { voice.setMic(!voice.mic).then((m) => S.toast(m || (voice.mic ? '🎙 Microfone ligado (N desliga)' : '🎙 Microfone desligado'), m ? '#ff9a8a' : '#9cf09c')); }
      else if (!this.open && /^Digit[1-9]$/.test(e.code)) G.emote(+e.code.slice(5));
    });
  },
  toggle() { if (this.open) this.hide(); else this.show(this.page === 'dialog' || this.page === 'shop' || this.page === 'prof' || this.page === 'kb' || this.page[0] === 'q' ? 'map' : this.page); },
  // Menu rápido (botão Back): coluna vertical de categorias. Back de novo volta um nível / fecha.
  quick() { if (!this.open) this.show('q_root'); else if (this.page === 'q_root') this.hide(); else if (this.page === 'kb') this.show(this.kb.back === 'close' ? 'q_root' : this.kb.back); else { this.page = 'q_root'; this.scroll = 0; this.msg = ''; this.dirty = true; play('click', 0.4); } },
  qrow(i, title, sub, cb, o) { o = o || {}; const y = 64 + i * 58, x = 214, w = 340; this.btn(x + 10, y, w - 20, 52, sub ? '' : title, cb, o); if (sub) { this.text(x + 24, y + 17, title, { fs: 19, c: o.off ? '#8a88a0' : '#fff', max: w - 50 }); this.text(x + 24, y + 38, sub, { fs: 14, b: false, c: o.off ? '#8a88a0' : '#dfe6ff', max: w - 50 }); } },
  qhead(title, root) { this.text(384, 34, title, { a: 'center', fs: 22, c: '#ffd76a' }); if (!root) this.btn(224, 14, 70, 38, '◀', () => { this.page = 'q_root'; this.scroll = 0; this.msg = ''; }, { bg: '#33355a' }); this.btn(474, 14, 70, 38, '✕', () => this.hide(), { bg: '#b04050' }); },
  qpager(n, per) { const pages = Math.max(1, Math.ceil(n / per)); this.scroll = clamp(this.scroll, 0, pages - 1); if (pages > 1) { this.btn(224, 462, 90, 40, '▲', () => { this.scroll--; }, { off: this.scroll <= 0, bg: '#33355a' }); this.text(384, 482, (this.scroll + 1) + '/' + pages, { a: 'center' }); this.btn(454, 462, 90, 40, '▼', () => { this.scroll++; }, { off: this.scroll >= pages - 1, bg: '#33355a' }); } return this.scroll * per; },
  p_q_tide(){tideMenu(this,G);},
  p_q_root() {
    if(G.tide)this.btn(224,12,83,37,'⚔ Maré',()=>{this.page='q_tide';},{fs:16,bg:'#207872'});
    this.qhead('Menu rápido', true); const h = S.held(), P = this.player, pet = PETS.find((x) => x.id === S.d.pet) || PETS[0], R = (i, label, cb, o) => this.btn(224, 56 + i * 30, 320, 27, label, cb, Object.assign({ bg: '#604abd', fs: 14 }, o || {}));
    [['💬 Chat', 'q_chat'], ['🎙 Voz: ' + (voice.mic ? 'microfone ligado' : voice.on ? 'só ouvindo' : 'desligada'), 'q_voice'], [S.d.angel && S.d.angel.got ? '😇 Avatar e Gato-Anjo' : '🐱 Avatar', S.d.angel && S.d.angel.got ? 'q_angel' : 'q_avatar'], ['🏠 Casa' + (home.mine() && home.editing ? ' (decorando)' : ''), 'q_home'], ['🗡 Itens na pata: ' + h.n, 'q_items'], ['🐾 Bichinho e montaria' + (mounts.cur() ? ': 🐎 ' + mounts.cur().n : ''), 'q_pets'], ['🔨 Fabricar itens', 'q_craft'], [infect.active ? '☢ Infecção: trocar modo' : gp.active ? '🏁 Corrida: modos' : '📦 Colocar objetos', infect.active ? 'q_nuke' : gp.active ? 'q_gp' : 'q_spawn'], ['😺 Emotes', 'q_emotes'], ['🗺 Viajar', 'q_travel'], ['💼 Trabalho: ' + jobs.cur().i + ' ' + (S.d.job ? jobs.cur().n : 'escolher') + ' · 🍖 comida', 'q_job']].forEach((r, i) => R(i, r[0], () => { this.page = r[1]; this.scroll = 0; }));
    R(11, '📷 Câmera: ' + ['1ª pessoa', '2ª pessoa (de frente)', '3ª pessoa (por trás)'][P.viewMode - 1], () => P.cycleView(), { bg: '#33355a' });
    R(12, '📸 Tirar foto', () => { this.hide(); setTimeout(() => self.RVphoto && self.RVphoto(), 120); }, { bg: '#33355a', off: G.renderer.xr.isPresenting });
    R(13, rec.on ? '⏹ Parar e baixar vídeo (' + Math.floor(rec.seconds()) + 's)' : G.renderer.xr.isPresenting ? '⏺ Gravar vídeo (só fora do VR)' : '⏺ Gravar vídeo', () => { const m = rec.toggle(G.renderer.domElement); if (m) this.msg = m; else if (rec.on) this.hide(); }, { bg: rec.on ? '#b04050' : '#33355a', off: !rec.supported() || (!rec.on && G.renderer.xr.isPresenting) });
    R(14, '📜 Menu completo', () => { this.page = 'map'; }, { bg: '#33355a' });
  },
  p_q_angel() {
    this.qrow(3, 'Skins especiais', null, () => { this.page = 'q_skins'; }, { bg: '#5a438e' });
    this.qhead('😇 Gato-Anjo'); const on = S.angelOn();
    this.qrow(0, on ? '😇 Forma de Gato-Anjo: LIGADA' : '🐱 Forma de Gato-Anjo: desligada', on ? 'Asas, auréola e o teclado do Keyboard Cat · toque para voltar ao seu gato' : 'Toque para virar o Gato-Anjo de novo', () => { const special = !!S.look.skin; S.look.skin = ''; G.setAngel(special || !on); this._look(); }, { sel: on && !S.look.skin, bg: '#c8a040' });
    this.qrow(1, '🎹 Tocar o teclado', 'Uma musiquinha para quem está perto', () => { G.keyboard(); this.hide(); }, { bg: '#3a9a5a', off: !on });
    this.qrow(2, '🐱 Editar avatar', 'Cores, chapéus e roupas do seu gato normal', () => { this.page = 'q_avatar'; }, { bg: '#33355a' });
    this.wrap(234, 330, '🎹 Em memória do Keyboard Cat: Fatso, o gato laranja de camisa azul que tocava teclado nos vídeos de Charlie Schmidt (1984). Descanse em paz, pequeno músico. 🕊️', 300, 20, { fs: 14, b: false, c: '#ffe28a' });
  },
  p_q_voice() { this.qhead('🎙 Chat de voz'); this.p_voice(); },
  p_voice() {
    if (!voice.supported()) { this.text(384, 120, 'Este navegador não tem chat de voz.', { a: 'center', fs: 16, c: '#ff9a8a' }); return; }
    const micLabel = voice.request ? '🎙 Aguardando permissão' : voice.mic ? '🎙 Microfone: LIGADO' : '🎙 Microfone: desligado';
    this.qrow(0, micLabel, voice.request ? 'Toque para cancelar' : voice.mic ? 'Toque para desligar o microfone' : 'Toque para falar com quem está perto', () => { voice.setMic(!voice.mic && !voice.request).then((m) => { if (m) S.toast(m, '#ff9a8a'); }); }, { sel: voice.mic, bg: '#3a9a5a' });
    if (voice.mic) { const g = this.g, lv = Math.min(1, voice.level * 4); g.fillStyle = 'rgba(0,0,0,0.4)'; roundRect(g, 234, 121, 300, 6, 3); g.fill(); g.fillStyle = lv > 0.25 ? '#6fd26f' : '#8a88a0'; roundRect(g, 234, 121, Math.max(6, 300 * lv), 6, 3); g.fill(); this.dirty = true; }
    this.qrow(1, voice.on ? '🔊 Ouvir vozes: ligado' : '🔇 Ouvir vozes: desligado', 'Desligar também fecha o seu microfone', () => voice.setOn(!voice.on), { sel: voice.on, bg: '#604abd' });
    this.qrow(2, '👥 Com quem: ' + ['Todos', 'Só amigos e grupo'][voice.who], 'Toque para trocar', () => voice.setWho(voice.who ? 0 : 1), { bg: '#33355a' });
    const compact = this.page === 'q_voice';
    const inVoice = Array.from(G.remotes.values()).filter((r) => r.meta && r.meta.vc);
    const list = compact ? inVoice.filter((r) => voice.peers.has(r.id)) : inVoice;
    this.text(234, 260, 'Conectados por voz: ' + voice.peers.size, { fs: 15, c: '#bfe6ff' });
    list.slice(0, compact ? 5 : 4).forEach((r, i) => {
      const y = 287 + i * 29, muted = G.muted(r.id);
      this.text(244, y, (r.talking ? '🔊 ' : '· ') + r.meta.name, { fs: 14, c: r.talking ? '#9cf09c' : '#fff', max: compact ? 280 : 170 });
      if (!compact) this.btn(416, y - 12, 106, 24, muted ? '🔈 Ouvir' : '🔇 Mudo', () => G.toggleMute(r.id), { bg: muted ? '#8a4a4a' : '#33355a', fs: 13 });
    });
    this.text(384, 420, 'Mais perto = mais alto. Silenciar: Social > Jogadores.', { a: 'center', fs: 12, c: '#c7bee7', b: false, max: 320 });
    this.text(384, 442, 'Nunca diga seu endereço, telefone ou senhas.', { a: 'center', fs: 12, c: '#ffb0a0', b: false, max: 320 });
    if (voice.err) this.text(384, 470, voice.err, { a: 'center', fs: 12, c: '#ff9a8a', b: false, max: 320 });
  },
  p_q_gp() {
    this.qhead('🌈 Grande Prêmio', true); this.text(384, 68, 'Contra bot (dificuldade):', { a: 'center', fs: 14, c: '#ffd76a' });
    DIFFS.forEach((d, i) => this.btn(224 + (i % 2) * 162, 80 + Math.floor(i / 2) * 50, 158, 44, d.i + ' ' + d.n, () => { this.hide(); gp.choose('bot', i); }, { bg: i === 4 ? '#7a2a8a' : '#3a6a9a', fs: 16 }));
    this.text(384, 246, (S.d.stats.gpBest || 0) ? '🏆 Maior vitória: ' + DIFFS[(S.d.stats.gpBest || 1) - 1].n : 'Todo bot dá para vencer (o Impossível só com os turbos)', { a: 'center', fs: 12, c: '#bfe6ff', b: false, max: 320 });
    this.btn(224, 262, 320, 48, '👥 Corrida com jogadores' + (gp.mode === 'mp' ? ' ✔' : ''), () => { gp.choose('mp'); }, { bg: '#604abd', fs: 17 });
    if (gp.mode === 'mp') this.btn(224, 316, 320, 48, '🏁 Largar agora (todos no mapa)', () => { this.hide(); gp.requestStart(); }, { bg: '#3a9a5a', fs: 17 });
    this.btn(224, gp.mode === 'mp' ? 370 : 316, 320, 44, '⏱ Treino sozinho', () => { this.hide(); gp.choose('solo'); }, { bg: '#33355a', fs: 16 });
    this.btn(224, 446, 320, 40, '🚪 Voltar para a Vila', () => { this.hide(); G.travel('village'); }, { bg: '#8a4a4a', fs: 15 });
  },
  p_q_nuke() {
    this.qhead('☢ Infecção Nuclear', true);
    let y = this.wrap(234, 74, 'Pega-pega radioativo! Um gato começa INFECTADO. Para infectar, encoste a PATA em quem não está infectado.', 300, 20, { fs: 14, b: false });
    y = this.wrap(234, y + 6, '☣ Infectados: acessórios derretem, dentes enormes, olhos verdes e +5% de velocidade.', 300, 20, { fs: 14, b: false, c: '#c8ff80' });
    y = this.wrap(234, y + 6, '🐱 Sobreviva até o tempo acabar para ganhar a rodada.', 300, 20, { fs: 14, b: false, c: '#bfe6ff' });
    this.btn(224, 268, 320, 62, '🤖 Jogar com bots', () => { infect.choose('bots'); this.hide(); }, { bg: '#3a9a5a', fs: 21, sel: infect.mode === 'bots' });
    this.btn(224, 340, 320, 62, '👥 Multiplayer real', () => { infect.choose('mp'); this.hide(); }, { bg: '#604abd', fs: 21, sel: infect.mode === 'mp' });
    this.text(384, 424, 'No multiplayer, todos da sua sala neste mapa jogam juntos.', { a: 'center', fs: 12, c: '#c7bee7', b: false, max: 320 });
    this.btn(224, 448, 320, 40, '🚪 Voltar para a Vila', () => { this.hide(); G.travel('village'); }, { bg: '#8a4a4a', fs: 16 });
  },
  p_q_chat() {
    this.qhead('💬 Chat'); const g = this.g, log = G.chatLog.slice(-5); g.fillStyle = 'rgba(255,255,255,0.07)'; roundRect(g, 224, 58, 320, 136, 10); g.fill();
    if (!log.length) this.text(384, 126, 'Nenhuma mensagem ainda.', { a: 'center', fs: 15, c: '#c7bee7', b: false });
    log.forEach((m, i) => this.text(234, 74 + i * 26, m.who + ': ' + m.text, { fs: 14, b: false, max: 300, c: i === log.length - 1 ? '#fff' : '#cfd3ea' }));
    QUICK_CHAT.forEach((q, i) => this.btn(224 + (i % 2) * 162, 202 + Math.floor(i / 2) * 40, 158, 36, q, () => { G.say(q); play('click', 0.4); }, { bg: '#33355a', fs: 15 }));
    this.btn(224, 446, 320, 46, '⌨ Escrever mensagem', () => this.keyboard('Mensagem para a sala', '', 60, (t) => G.say(t), 'q_chat'), { bg: '#604abd', fs: 17 });
  },
  p_q_pets() {
    this.qhead('🐾 Bichinhos'); const off = this.qpager(PETS.length, 6);
    PETS.slice(off, off + 6).forEach((p, i) => { const ok = S.petOk(p), on = S.d.pet === p.id, pr = p.price ? S.buyPrice(p.price) : 0;
      this.qrow(i, (on ? '✔ ' : '') + p.n + (ok || !p.price ? '' : '  —  ' + pr + ' 💰'), p.id === 'none' ? 'Sem bichinho' : ok ? (on ? 'Seguindo você' : 'Toque para chamar') : p.how ? p.how : S.d.coins < pr ? 'Moedas insuficientes' : 'Toque para adotar', () => { this.msg = S.setPet(p.id); if (!this.msg) emit('saveNow'); }, { sel: on, off: !ok && (!p.price || S.d.coins < pr), bg: ok ? '#604abd' : '#3a9a5a' }); });
    this.btn(224, 412, 320, 44, '🐎 Montarias' + (mounts.cur() ? ' (montado)' : ''), () => { this.page = 'q_mounts'; this.scroll = 0; }, { bg: '#a0603a', fs: 18 });
  },
  p_q_mounts() {
    this.qhead('🐎 Montarias'); this.btn(224, 14, 70, 38, '◀', () => { this.page = 'q_pets'; this.scroll = 0; }, { bg: '#33355a' }); const off = this.qpager(MOUNTS.length, 6), cur = mounts.cur();
    MOUNTS.slice(off, off + 6).forEach((m, i) => { const own = mounts.owned(m.id), on = m.id === 'none' ? !cur : cur && cur.id === m.id, pr = m.price ? S.buyPrice(m.price) : 0, lock = m.level && S.d.level < m.level;
      this.qrow(i, (on ? '✔ ' : '') + m.n + (own ? '' : '  —  ' + pr + ' 💰'), lock && !own ? '🔒 Precisa do nível ' + m.level : (own ? (on ? 'Montado · ' : 'Toque para montar · ') : '') + m.d, () => { this.msg = m.id === 'none' ? (mounts.dismount(), '') : own ? mounts.ride(m.id) : mounts.buy(m.id); if (!this.msg) emit('saveNow'); }, { sel: on, off: !own && (lock || S.d.coins < pr), bg: own ? '#604abd' : '#3a9a5a' }); });
    this.btn(224,416,320,40,'★ Domínio, rastros e missões',()=>{this.page='q_rider';this.scroll=0;},{bg:'#3856a2'});
  },
  p_q_rider(){
    this.qhead('Cavaleiro',true);
    this.btn(224,14,70,38,'◀',()=>{this.page='q_mounts';},{bg:'#33355a'});
    const m=mounts.cur(),b=passport(),d=b.daily,t=m?rank(m.id):0;
    this.qrow(0,m?m.n+' · Domínio '+t+'/5':'Escolha uma montaria',m?Math.floor(b.distance[m.id]||0)+' m · '+(t<5?'Próximo nível em '+ranks[t+1]+' m':'Domínio máximo'):'Voltar às montarias',()=>{this.page='q_mounts';},{bg:'#604abd'});
    this.qrow(1,'Rastro · '+trails[b.trail<=t?b.trail:0][0],t?'Toque para mudar a cor local':'Percorra 150 m com a mesma montaria',()=>cycleTrail(m.id),{off:!t,bg:'#286779'});
    goals.forEach(([name,key,n,coins,xp],i)=>{
      const paid=d.paid.includes(key),done=d[key]>=n;
      this.qrow(i+2,name+' · '+Math.min(n,Math.floor(d[key]))+'/'+n,paid?'✔ Prêmio recebido':done?'Resgatar '+coins+' moedas + '+xp+' XP':['Metros montado','Ande 25 m em cada mapa','Estrelas no Autódromo'][i],()=>claim(i),{off:paid||!done||S.sandbox,bg:'#19856a'});
    });
    this.text(384,387,'Missões diárias · reinício às 00h UTC',{a:'center',fs:15,c:'#fbd788'});
    this.text(384,421,'PC · J monta e desmonta',{a:'center',fs:14,c:'#ddd7fa'});
  },
  p_q_craft() {
    this.qhead('🔨 Fabricar'); const off = this.qpager(RECIPES.length, 6);
    RECIPES.slice(off, off + 6).forEach((r, i) => { const st = S.recipeState(r); const need = Object.keys(r.need).map((k) => ITEMS[k].n + ' ' + S.count(k) + '/' + r.need[k]).join(' · ');
      this.qrow(i, (st.done ? '✔ ' : '') + r.n, st.done ? 'Você já tem' : st.locked ? 'Fabrique o nível anterior primeiro' : need, () => { this.msg = S.craft(r); if (!this.msg) emit('saveNow'); }, { off: !st.ok, bg: '#3a9a5a' }); });
    this.text(384, 424, 'Materiais vêm de mineração, coleta e pesca.', { a: 'center', fs: 13, c: '#c7bee7', b: false });
  },
  p_q_avatar() {
    this.btn(224, 416, 156, 34, 'Skins especiais', () => { this.page = 'q_skins'; }, { bg: '#5a438e' });
    this.btn(388, 416, 156, 34, 'Modelo do gato', () => { this.page = 'q_catmodel'; }, { bg: '#33355a' });
    this.qhead('🐱 Avatar'); const L = S.look, d = S.d;
    const cyc = (list, key, dir) => { const i = list.indexOf(L[key]); L[key] = list[(i + dir + list.length) % list.length]; this._look(); };
    const row = (i, label, value, color, prev, next) => { const y = 64 + i * 58; this.btn(224, y, 60, 52, '◀', prev, { bg: '#33355a' }); this.btn(484, y, 60, 52, '▶', next, { bg: '#33355a' }); const g = this.g; g.fillStyle = 'rgba(255,255,255,0.08)'; roundRect(g, 290, y, 188, 52, 9); g.fill(); this.text(384, y + 15, label, { a: 'center', fs: 14, c: '#bfe6ff', b: false }); if (color) { g.fillStyle = color; roundRect(g, 344, y + 26, 80, 20, 6); g.fill(); } else this.text(384, y + 36, value, { a: 'center', fs: 17, max: 180 }); };
    row(0, 'Pelagem', '', L.fur, () => cyc(FUR_COLORS, 'fur', -1), () => cyc(FUR_COLORS, 'fur', 1));
    row(1, 'Cor de detalhe', '', L.fur2, () => cyc(FUR_COLORS, 'fur2', -1), () => cyc(FUR_COLORS, 'fur2', 1));
    row(2, 'Olhos', '', L.eyes, () => cyc(EYE_COLORS, 'eyes', -1), () => cyc(EYE_COLORS, 'eyes', 1));
    if (this.scroll >= 1) { this.qpager(2, 1);
      row(0, 'Idade (roleplay)', AGES[L.age | 0], null, () => { L.age = ((L.age | 0) + 2) % 3; this._look(); }, () => { L.age = ((L.age | 0) + 1) % 3; this._look(); });
      row(1, 'Roupa', OUTFITS[L.outfit | 0], null, () => { L.outfit = ((L.outfit | 0) + OUTFITS.length - 1) % OUTFITS.length; this._look(); }, () => { L.outfit = ((L.outfit | 0) + 1) % OUTFITS.length; this._look(); });
      row(2, 'Olhos de laser', LASERS[L.laser | 0][0], null, () => { L.laser = ((L.laser | 0) + LASERS.length - 1) % LASERS.length; this._look(); }, () => { L.laser = ((L.laser | 0) + 1) % LASERS.length; this._look(); });
      this.qrow(3, '✨ Avatares prontos', 'Família, escola, Trio da Ceia 🎄...', () => { this.page = 'q_presets'; this.scroll = 0; }, { bg: '#3a9a5a' });
      this.qrow(4, '✏ Nome: ' + S.name, null, () => this.keyboard('Seu nome', S.name, 16, (t) => { if ((/^hark/i.test(t.trim()) || /^(jeny|kayran_ogustini)$/i.test(t.trim())) && !admin.is) { S.toast('Nome reservado ao admin', '#ff9a8a'); return; } S.name = t.trim() || S.name; S.touch(); G.pushMeta(); emit('saveNow'); }, 'q_avatar'), { bg: '#33355a', fs: 17 });
      return; }
    this.qpager(2, 1);
    row(3, 'Padrão', PATTERNS[L.pattern], null, () => { L.pattern = (L.pattern + PATTERNS.length - 1) % PATTERNS.length; this._look(); }, () => { L.pattern = (L.pattern + 1) % PATTERNS.length; this._look(); });
    const hi = Math.max(0, d.hats.indexOf(L.hat)); row(4, 'Chapéu (' + d.hats.length + ' seus)', HATS[L.hat], null, () => { L.hat = d.hats[(hi + d.hats.length - 1) % d.hats.length]; this._look(); }, () => { L.hat = d.hats[(hi + 1) % d.hats.length]; this._look(); });
    const own = ACCS.map((a, i) => i).filter((i) => S.accOk(i)), ai = Math.max(0, own.indexOf(L.acc || 0)); row(5, 'Acessório (' + (own.length - 1) + '/' + (ACCS.length - 1) + ' conquistados)', ACCS[L.acc || 0].n, null, () => { L.acc = own[(ai + own.length - 1) % own.length]; this._look(); }, () => { L.acc = own[(ai + 1) % own.length]; this._look(); });
  },
  p_q_presets() {
    this.qhead('✨ Avatares prontos'); const off = this.qpager(PRESETS.length, 6);
    PRESETS.slice(off, off + 6).forEach((p, i) => { const L = p.look; this.qrow(i, p.n, AGES[L.age] + ' · ' + OUTFITS[L.outfit] + (L.laser ? ' · laser ' + LASERS[L.laser][0].toLowerCase() : ''), () => {
      const keep = S.look.acc || 0; S.look = Object.assign({}, L, { acc: keep, modelStyle: S.look.modelStyle }); if (L.hat && S.d.hats.indexOf(L.hat) < 0) S.d.hats.push(L.hat); if (p.egg) { S.toast('🎄 Easter egg: Trio da Ceia (homenagem a @frostyresenha)', '#ffd76a'); play('secret', 0.6); } this._look(); }, { bg: p.egg ? '#a03a4a' : '#604abd' }); });
    this.text(384, 446, 'Seu acessório conquistado continua. Ajuste depois em Avatar.', { a: 'center', fs: 13, c: '#c7bee7', b: false, max: 330 });
  },
  p_q_skins() {
    this.qhead('Skins especiais');
    this.btn(224, 14, 70, 38, '◀', () => { this.page = 'q_avatar'; this.scroll = 1; }, { bg: '#33355a' });
    this.qrow(0, 'Visual normal', null, () => { S.look.skin = ''; this._look(); }, { sel: !S.look.skin, bg: '#33355a' });
    const list=[...(S.d.virada27?[virada]:[]),...SPECIAL_SKINS,...rewards.filter(r=>S.d.ach.includes(r.ach))];
    const offset=this.qpager(list.length,5);
    list.slice(offset,offset+5).forEach((skin, index) => {
      const available = skin===virada || skin.ach || canWearSkin(skin, S.d.level, admin.is);
      this.qrow(index + 1, skin.n, skin===virada?'Exclusiva de Ano Novo · Jeny':skin.jeny!=null ? 'Criada por Jeny · Grátis' : skin.free ? (skin.id==='wellidev'?'WelliDev · Grátis':'Aniversário do RoleVRGO · Grátis') : skin.ach ? '🏆 Conquista' : skin.admin ? 'Exclusiva para administradores' : 'Desbloqueia no nível 100', () => { S.look.skin = skin.id; this._look(); }, { off: !available, sel: S.look.skin === skin.id, bg: '#5a438e' });
    });
    this.btn(224,414,154,43,'◆ Crystal',()=>{this.page='q_crystal';this.scroll=0;},{bg:'#8342cd',fs:17});
    this.btn(386,414,158,43,'🎄 Pack Natal',()=>{this.page='q_natal';this.scroll=0;this.altNatal=false;},{bg:'#197054',fs:17});
  },
  p_q_natal(){
    this.qhead('Pack Natal',true);
    this.btn(224,14,70,38,'◀',()=>{this.page='q_skins';this.scroll=0;},{bg:'#33355a'});
    const d=S.d,left=missing(d,MAP_ORDER),owned=d.natal===true;
    const skins=natal.filter((_,i)=>i%2===(this.altNatal?1:0));
    if(owned){
      skins.forEach((k,i)=>this.qrow(i,k.n,'Toque para equipar',()=>{
        S.look.skin=k.id;this._look();
      },{sel:S.look.skin===k.id,bg:i%2?'#216653':'#a33449'}));
      this.qrow(5,this.altNatal?'Ver cores originais':'Ver cores Aurora','5 trajes · 2 cores cada',()=>{this.altNatal=!this.altNatal;},{bg:'#564391'});
      return;
    }
    this.text(384,87,'5 trajes · 2 cores cada',{a:'center',fs:20,c:'#ffdc87'});
    this.text(384,123,'Noel · Rena · Nevasca',{a:'center',fs:18});
    this.text(384,150,'Gingerbread · Estrela',{a:'center',fs:18});
    this.qrow(2,'Mapas visitados · '+(MAP_ORDER.length-left.length)+'/'+MAP_ORDER.length,left.length?'Ver os mapas que faltam':'Todos visitados',()=>{
      this.page='q_natal_maps';this.scroll=0;
    },{bg:'#28645d',off:!left.length});
    this.qrow(3,'Saldo · '+d.coins+' moedas',d.coins<natalPrice?'Faltam '+(natalPrice-d.coins)+' moedas':'Saldo suficiente',()=>{},{bg:'#614077'});
    this.qrow(5,'Comprar · 32.000 moedas',S.sandbox?'Saia do modo sandbox':'Compra única · inclui todas as cores',()=>{
      if(buyNatal(S,MAP_ORDER)){
        S.look.skin=natal[0].id;this._look();S.toast('Natal desbloqueado! Noel equipado.');
      }
    },{off:!!left.length||d.coins<natalPrice||S.sandbox,bg:'#197054'});
  },
  p_q_natal_maps(){
    this.qhead('Faltam visitar',true);
    this.btn(224,14,70,38,'◀',()=>{this.page='q_natal';this.scroll=0;},{bg:'#33355a'});
    const left=missing(S.d,MAP_ORDER),off=this.qpager(left.length,5);
    left.slice(off,off+5).forEach((id,i)=>this.qrow(i,MAP_ICONS[id]+' '+MAPS[id].name,
      'Entre pelo portal na Vila',()=>{},{bg:'#3b4168'}));
    this.qrow(5,'Ir para a Vila','Procure os portais dos mapas',()=>{this.hide();G.travel('village');},{off:G.mapId==='village',bg:'#20634e'});
  },
  p_q_crystal(){
    this.qhead('◆ Crystal',true);
    this.btn(224,14,70,38,'◀',()=>{this.page='q_skins';},{bg:'#33355a'});
    crystalSkins.forEach((skin,i)=>this.qrow(i,skin.n,S.d.crystal?'Toque para equipar':'Incluída no pacote',()=>{
      if(S.d.crystal){S.look.skin=skin.id;this._look();}
    },{bg:skin.fur,sel:S.look.skin===skin.id}));
    if(!S.d.crystal)this.qrow(5,'Comprar as 5 · 20.000 moedas','Saldo: '+S.d.coins+' moedas',()=>{
      if(buyCrystal(S)){S.look.skin=crystalSkins[0].id;this._look();S.toast('Crystal desbloqueado!');}
    },{off:S.d.coins<crystalPrice||S.sandbox,bg:'#228966'});
    this.text(384,435,'Desenho original · Jeny',{a:'center',fs:16,c:'#f4bafa'});
  },
  p_q_catmodel() {
    this.qhead('Modelo do gato');
    this.btn(224, 14, 70, 38, '◀', () => { this.page = 'q_avatar'; }, { bg: '#33355a' });
    CAT_MODEL_STYLES.forEach((style, i) => {
      this.qrow(i, style.name, null, () => { S.look.modelStyle = style.id; this._look(); }, { sel: S.look.modelStyle === style.id, bg: '#604abd' });
    });
  },
  // ---------- casa ----------
  p_q_home() {
    this.qhead('🏠 Casa'); const hm = home.my(), hs = HOUSES.find((x) => x.id === hm.t) || HOUSES[0], mine = home.mine(), l = home.cur();
    if (!mine) { this.qrow(0, '🏠 Ir para minha casa', hs.icon + ' ' + hs.n + ' · ' + l.it.length + ' móveis', () => this.goHome(), { bg: '#3a9a5a' });
      this.qrow(1, '🏡 Trocar / comprar casa', HOUSES.filter((x) => hm.has.indexOf(x.id) >= 0).length + '/' + HOUSES.length + ' casas', () => { this.page = 'q_houses'; this.scroll = 0; }, { bg: '#604abd' });
      this.qrow(2, '🔒 Visitas: ' + ['Todos', 'Só amigos', 'Trancada'][hm.lock], 'Quem pode entrar na sua casa', () => home.setLock((hm.lock + 1) % 3), { bg: '#33355a' });
      this.text(384, 270, G.mapId === 'home' ? 'Você está visitando: ' + home.ownerName : 'Visite amigos em Social (botão 🏠).', { a: 'center', fs: 14, c: '#bfe6ff', b: false, max: 330 }); return; }
    this.qrow(0, home.editing ? '✏ Decorar: LIGADO' : '✏ Decorar: desligado', home.editing ? (home.brush ? (home.tool === 'erase' ? 'Guardando móveis' : 'Colocando: ' + FURN_BY[home.brush].n) : 'Escolha um móvel') : 'Liga o modo de colocar móveis', () => home.setEditing(!home.editing), { sel: home.editing, bg: '#3a9a5a' });
    this.qrow(1, '🛋 Catálogo de móveis', FURN.length + ' móveis · 💰 ' + S.d.coins, () => { this.page = 'q_hcat'; this.scroll = 0; }, { bg: '#604abd' });
    const B = (x, y, w, label, cb, o) => this.btn(x, y, w, 46, label, cb, Object.assign({ bg: '#33355a', fs: 15 }, o || {}));
    B(224, 182, 104, '⟲ Girar', () => { home.rot = (home.rot + 7) % 8; }); B(332, 182, 104, '⟳ Girar', () => { home.rot = (home.rot + 1) % 8; }); B(440, 182, 104, home.tool === 'erase' ? '📦 Guardar ✔' : '📦 Guardar', () => { home.tool = home.tool === 'erase' ? 'place' : 'erase'; home.setEditing(true); }, { sel: home.tool === 'erase' });
    B(224, 234, 104, '↩ Desfazer', () => home.undoLast(), { off: !home.undo.length }); B(332, 234, 212, '🎨 Cor: ' + COL_NAMES[home.color], () => { home.color = (home.color + 1) % COLS.length; });
    B(224, 286, 60, '◀', () => home.setWall(-1)); this.text(384, 309, '🧱 Parede', { a: 'center', fs: 15 }); { const g = this.g; g.fillStyle = '#' + ('00000' + WALLS[l.w].toString(16)).slice(-6); roundRect(g, 424, 298, 50, 22, 6); g.fill(); } B(484, 286, 60, '▶', () => home.setWall(1));
    B(224, 338, 60, '◀', () => home.setFloor(-1)); this.text(384, 361, '🪵 Chão', { a: 'center', fs: 15 }); { const g = this.g; g.fillStyle = '#' + ('00000' + FLOORS[l.f].toString(16)).slice(-6); roundRect(g, 424, 350, 50, 22, 6); g.fill(); } B(484, 338, 60, '▶', () => home.setFloor(1));
    B(224, 390, 160, '🏡 Casas', () => { this.page = 'q_houses'; this.scroll = 0; }); B(388, 390, 156, '🔒 ' + ['Todos', 'Amigos', 'Trancada'][hm.lock], () => home.setLock((hm.lock + 1) % 3));
    B(224, 442, 160, '🧹 Guardar tudo', () => home.clearAll(), { bg: '#8a4a4a', off: !l.it.length }); B(388, 442, 156, '🚪 Ir à Vila', () => { this.hide(); G.travel('village'); });
  },
  p_q_hcat() { this.qhead('🛋 Catálogo'); FCATS.forEach((c, i) => { const n = FURN.filter((f) => f.cat === c).length; this.btn(224 + (i % 2) * 162, 64 + Math.floor(i / 2) * 64, 156, 58, c + ' (' + n + ')', () => { this.hcat = c; this.page = 'q_hitems'; this.scroll = 0; }, { bg: c === 'Festa e Natal' ? '#a03a4a' : '#604abd', fs: 16 }); }); this.text(384, 340, 'Compre uma vez e recoloque à vontade. Guardar devolve o móvel ao estoque.', { a: 'center', fs: 13, c: '#c7bee7', b: false, max: 320 }); this.btn(224, 14, 70, 38, '◀', () => { this.page = 'q_home'; }, { bg: '#33355a' }); },
  p_q_hitems() {
    this.qhead('🛋 ' + (this.hcat || '')); this.btn(224, 14, 70, 38, '◀', () => { this.page = 'q_hcat'; this.scroll = 0; }, { bg: '#33355a' }); const list = FURN.filter((f) => f.cat === this.hcat), off = this.qpager(list.length, 6);
    list.slice(off, off + 6).forEach((f, i) => { const sp = home.spare(f.id), pl = home.placed(f.id); this.qrow(i, (home.brush === f.id ? '✔ ' : '') + f.n, sp > 0 ? 'No estoque: ' + sp + ' (grátis)' : f.price + ' 💰' + (pl ? ' · ' + pl + ' colocado(s)' : '') + (S.d.coins < f.price ? ' · moedas insuficientes' : ''), () => { if (!home.mine()) { this.msg = 'Vá para sua casa para decorar'; return; } home.setBrush(f.id); this.hide(); }, { sel: home.brush === f.id, bg: sp > 0 ? '#3a9a5a' : '#604abd', off: sp <= 0 && S.d.coins < f.price }); });
    this.text(384, 446, '💰 ' + S.d.coins + ' · mire no chão (ou na parede) e aperte o gatilho', { a: 'center', fs: 13, c: '#ffd76a', b: false, max: 330 });
  },
  p_q_houses() {
    this.qhead('🏡 Casas'); this.btn(224, 14, 70, 38, '◀', () => { this.page = 'q_home'; }, { bg: '#33355a' }); const hm = home.my(), off = this.qpager(HOUSES.length, 6);
    HOUSES.slice(off, off + 6).forEach((h, i) => { const has = hm.has.indexOf(h.id) >= 0, on = hm.t === h.id, pr = S.buyPrice(h.price); this.qrow(i, (on ? '✔ ' : '') + h.icon + ' ' + h.n, on ? 'Sua casa atual' : has ? 'Toque para morar aqui (os móveis de cada casa ficam salvos)' : pr + ' 💰 · ' + h.W + '×' + h.D + ' m', () => { this.msg = home.buyHouse(h.id); if (!this.msg && G.mapId !== 'home') { this.hide(); home.goMine(G); } }, { sel: on, off: !has && S.d.coins < pr, bg: has ? '#604abd' : '#3a9a5a' }); });
  },
  p_q_items() {
    this.qhead('🗡 Itens na pata'); const LIST = HELD.filter((h) => !h.lock || S.d.held.indexOf(h.id) >= 0), off = this.qpager(LIST.length, 6);
    LIST.slice(off, off + 6).forEach((h, i) => { const own = S.d.held.indexOf(h.id) >= 0, on = S.d.hand === h.id, pr = S.buyPrice(h.price); this.qrow(i, (on ? '✔ ' : '') + h.n + (own ? '' : '  —  ' + pr + ' 💰'), h.d + (own ? on ? '  (na pata)' : '  — toque para segurar' : S.d.coins < pr ? '  — moedas insuficientes' : '  — toque para comprar'), () => { this.msg = S.setHand(h.id); if (!this.msg) emit('saveNow'); }, { sel: on, off: !own && S.d.coins < pr, bg: own ? '#604abd' : '#3a9a5a' }); });
    this.text(384, 424, '💰 ' + S.d.coins + ' moedas · o bônus vale enquanto o item está na pata', { a: 'center', fs: 13, c: '#ffd76a', b: false, max: 330 });
  },
  p_q_spawn() {
    this.qhead('📦 Colocar objetos'); let mine = 0; G.props.forEach((p) => { if (p.owner === (net.id || 'me')) mine++; });
    PROPS.slice(0, 6).forEach((p, i) => this.qrow(i, p.n, p.spring ? 'Pula alto! Aparece à sua frente' : p.fire ? 'Decoração com faíscas' : p.nocol ? 'Decoração' : 'Sólido: dá para subir e escalar', () => { G.spawnProp(p.id); }, { bg: '#604abd' }));
    this.btn(224, 414, 156, 42, PROPS[6].n, () => G.spawnProp(PROPS[6].id), { bg: '#604abd', fs: 16 }); this.btn(388, 414, 156, 42, '🧹 Limpar (' + mine + '/8)', () => G.clearProps(), { bg: '#8a4a4a', fs: 16, off: !mine });
    this.text(384, 480, 'Todos na sala veem seus objetos.', { a: 'center', fs: 13, c: '#c7bee7', b: false });
  },
  p_q_dance(){danceMenu(this,G,EMOTES,perf.profile==='potato');},
  p_q_arcade(){arcade(this,G);},
  openArcade(){this.page='q_arcade';this.arcade=null;this.msg='';this.dirty=true;},
  p_q_emotes() { this.btn(386,414,156,45,'🎮 Fliperama',()=>this.openArcade(),{bg:'#27786e',fs:17}); this.qhead('😺 Emotes'); this.btn(224,464,318,38,'🎶 Dança e rastros',()=>{this.page='q_dance';},{fs:16}); EMOTES.forEach((e, i) => this.btn(224 + (i % 2) * 162, 64 + Math.floor(i / 2) * 50, 156, 45, e.icon + ' ' + e.name, () => { G.emote(e.id); this.hide(); }, { bg: '#604abd', fs: 18 })); },
  goHome() { if (home.goMine(G)) this.hide(); },
  p_q_travel() {
    this.qhead('🗺 Viajar');
    const maps = MAP_ORDER.filter((id) => id==='yorkilly'?!missingYork().length:id === 'village' || id === 'echoes' || id === 'granny' || id === 'terror' || id === 'tide' || S.d.maps.indexOf(id) >= 0);
    const ids = ['home', 'granny', ...maps.filter(id=>id!=='granny')], off = this.qpager(ids.length, 6);
    ids.slice(off, off + 6).forEach((id, i) => {
      if (id === 'home') this.qrow(i, '🏠 Ir para minha casa', home.mine() ? 'Você está aqui' : 'Toque para viajar', () => this.goHome(), { off: home.mine(), bg: '#3a9a5a' });
      else this.qrow(i, MAP_ICONS[id] + ' ' + MAPS[id].name, id === G.mapId ? 'Você está aqui' : 'Toque para viajar', () => { this.hide(); G.travel(id); }, { off: id === G.mapId, bg: '#604abd' });
    });
    if (maps.length < MAP_ORDER.length) this.text(384, 440, 'Outros mapas: entre pelos portais da Vila.', { a: 'center', fs: 13, c: '#c7bee7', b: false });
  },
  p_q_use() { this.qhead('🍖 Comida'); this.btn(224, 14, 70, 38, '◀', () => { this.page = 'q_job'; }, { bg: '#33355a' }); const ids = Object.keys(ITEMS).filter((id) => ITEMS[id].k === 'food' && (S.count(id) || id === 'snack')), off = this.qpager(ids.length, 6);
    ids.slice(off, off + 6).forEach((id, i) => { const it = ITEMS[id], c = S.count(id); this.qrow(i, it.n + '  x' + c, (it.heal ? '+' + it.heal + ' de vida' : '') + (it.boost ? (it.heal ? ' · ' : '') + '+20% de XP por ' + Math.round(it.boost / 60 * 10) / 10 + ' min' : ''), () => S.useItem(id), { off: !c, bg: '#3a9a5a' }); });
    this.text(384, 446, 'Vida: ' + Math.round(S.hp) + '/' + S.maxHp() + ' · comida nas mercearias ou feita por cozinheiros', { a: 'center', fs: 12, c: '#c7bee7', b: false, max: 320 }); },
  p_q_job() {
    const j = jobs.cur(); this.qhead('💼 ' + j.i + ' ' + j.n); const rows = [];
    if (j.id === 'chef') rows.push(['🍳 Cozinhar', 'Pratos com peixe, cogumelo, abóbora…', () => { this.page = 'q_cook'; this.scroll = 0; }]);
    if (j.id === 'chef' || j.id === 'vendedor') rows.push(['🛒 Minha lojinha', 'Escolha o que vender (precisa do Caixa na casa)', () => { this.page = 'q_shopown'; this.scroll = 0; }]);
    if (j.id === 'medico') rows.push(['🩺 Curar quem está perto', 'Cura total no jogador mais próximo (até 3 m)', () => { this.msg = jobs.heal(); }]);
    if (j.id === 'policial') { rows.push([jobs.siren ? '🚨 Sirene: LIGADA' : '🚨 Sirene: desligada', 'Luzes e som; patrulhar com ela ligada dá salário', () => jobs.toggleSiren()]); rows.push(['📢 Apito', 'Todos perto ouvem', () => jobs.whistle()]); }
    if (j.id === 'bombeiro') rows.push(['💧 Mangueira (5 s)', 'Mire numa fogueira (Colocar objetos > fogo)', () => { this.msg = jobs.hose(); this.hide(); }]);
    if (j.id === 'entregador') rows.push([jobs.deliv ? '📦 Entregar para ' + jobs.deliv.n.name : '📦 Pegar uma entrega', jobs.deliv ? 'Siga o brilho dourado' : '+12 moedas por entrega', () => { this.msg = jobs.deliv ? '' : jobs.takeDelivery(); if (!this.msg) this.hide(); }]);
    if (j.id === 'professor') rows.push(['📚 Dar aula', 'Quem estiver perto ganha +15 XP', () => { this.msg = jobs.teach(); }]);
    rows.push(['👔 Escolher profissão', j.id ? 'Atual: ' + j.n : 'Cozinheiro, médico, policial, bombeiro…', () => { this.page = 'q_jobs'; this.scroll = 0; }]);
    if (j.id) rows.push(['👔 Vestir uniforme', 'Roupa e chapéu da profissão', () => jobs.uniform()]);
    rows.push(['🍖 Comer', 'Comidas da bolsa', () => { this.page = 'q_use'; this.scroll = 0; }]);
    rows.slice(0, 7).forEach((r, i) => this.qrow(i, r[0], r[1], r[2], { bg: i < rows.length - 3 ? '#3a9a5a' : '#604abd' }));
  },
  p_q_jobs() { this.qhead('👔 Profissões'); this.btn(224, 14, 70, 38, '◀', () => { this.page = 'q_job'; }, { bg: '#33355a' }); const off = this.qpager(JOBS.length, 6);
    JOBS.slice(off, off + 6).forEach((j, i) => this.qrow(i, (S.d.job === j.id || (!S.d.job && !j.id) ? '✔ ' : '') + j.i + ' ' + j.n, j.d, () => { jobs.set(j.id); this.page = 'q_job'; }, { sel: (S.d.job || '') === j.id, bg: '#604abd' })); },
  p_q_cook() { this.qhead('🍳 Cozinhar'); this.btn(224, 14, 70, 38, '◀', () => { this.page = 'q_job'; }, { bg: '#33355a' }); const off = this.qpager(COOK.length, 6);
    COOK.slice(off, off + 6).forEach((r, i) => { const ok = Object.keys(r.need).every((k) => S.count(k) >= r.need[k]); this.qrow(i, ITEMS[r.id].n + (r.n > 1 ? ' x' + r.n : ''), Object.keys(r.need).map((k) => ITEMS[k].n + ' ' + S.count(k) + '/' + r.need[k]).join(' · '), () => { this.msg = jobs.cook(r); }, { off: !ok, bg: '#3a9a5a' }); }); },
  p_q_shopown() { this.qhead('🛒 Minha lojinha'); this.btn(224, 14, 70, 38, '◀', () => { this.page = 'q_job'; }, { bg: '#33355a' });
    const ids = Object.keys(S.d.inv).filter((id) => S.count(id) > 0 && jobs.sellable(id)), off = this.qpager(ids.length, 5);
    if (!ids.length) this.text(384, 120, 'Sua bolsa não tem itens vendáveis.', { a: 'center', fs: 15, c: '#c7bee7', b: false });
    ids.slice(off, off + 5).forEach((id, i) => { const on = S.d.shop && S.d.shop[id]; this.qrow(i, (on ? '✔ À venda: ' : '') + ITEMS[id].n + ' x' + S.count(id), priceOf(id) + ' 💰 cada · toque para ' + (on ? 'tirar da vitrine' : 'colocar à venda'), () => jobs.toggleSale(id), { sel: on, bg: '#604abd' }); });
    this.text(384, 372, jobs.shopOpenHere() ? '🟢 Loja ABERTA: visitantes compram no Caixa' : '🔴 Fechada: fique na sua casa com um Caixa da lojinha', { a: 'center', fs: 13, c: jobs.shopOpenHere() ? '#9cf09c' : '#ff9a8a', b: false, max: 320 });
    this.text(384, 396, 'Vendas nesta sessão: ' + jobs.sales + (S.d.job === 'vendedor' ? ' · +25% de bônus' : ''), { a: 'center', fs: 13, c: '#ffd76a', b: false }); },
  p_q_shop() { this.qhead('🛍️ Lojinha'); const L = jobs.shopList;
    if (!L) { this.text(384, 120, 'Abrindo a lojinha…', { a: 'center', fs: 16, c: '#bfe6ff' }); return; }
    if (jobs.shopClosed || !L.length) { this.text(384, 120, jobs.shopClosed ? 'O dono não está na loja agora.' : 'A vitrine está vazia.', { a: 'center', fs: 16, c: '#ff9a8a' }); return; }
    const off = this.qpager(L.length, 6); L.slice(off, off + 6).forEach((a, i) => this.qrow(i, ITEMS[a[0]].n + '  —  ' + a[2] + ' 💰', 'Estoque: ' + a[1] + (ITEMS[a[0]].heal ? ' · +' + ITEMS[a[0]].heal + ' de vida' : ''), () => { this.msg = jobs.buy(a[0]); }, { off: S.d.coins < a[2], bg: '#3a9a5a' }));
    this.text(384, 446, '💰 ' + S.d.coins + ' moedas', { a: 'center', fs: 14, c: '#ffd76a' }); },
  show(page) {
    this.page = page; this.scroll = 0; this.msg = '';
    if (!this.open) {
      const P = this.player, yaw = P.viewYaw; P.headPos(_c);
      if (P.card) {
        P.camera.getWorldQuaternion(this.panel.quaternion);
        cardPanelOffset.set(0, 0, -1.5).applyQuaternion(this.panel.quaternion);
        this.panel.position.copy(_c).add(cardPanelOffset);
      } else {
        this.panel.position.set(_c.x - Math.sin(yaw) * 1.25, _c.y - 0.08, _c.z - Math.cos(yaw) * 1.25);
        this.panel.rotation.set(0, yaw, 0);
      }
      this.panel.visible = true; this.open = true; G.uiOpen = true; play('open', 0.5);
    }
    if (page === 'social') this._loadRooms();
    this.dirty = true;
  },
  hide() { this.open = false; this.focusIndex = null; G.uiOpen = false; this.panel.visible = false; this.hl.visible = false; this.dot.visible = false; play('close', 0.4); },

  // ---------- ponteiro ----------
  pointer() {
    const P = this.player;
    if (P.card) {
      // Acompanha a posição da cabeça, mantendo a orientação inicial para mirar com o olhar.
      P.headPos(_o);
      P.camera.getWorldDirection(_d);
      this.panel.position.copy(_o).add(cardPanelOffset);
    } else {
      _o.copy(P.aimPos); _d.copy(P.aimDir);
    }
    this.panel.getWorldDirection(_n); const den = _d.dot(_n); if (den > -0.01) return null;
    const t = _c.copy(this.panel.position).sub(_o).dot(_n) / den; if (t < 0 || t > 6) return null;
    _hit.copy(_o).addScaledVector(_d, t).sub(this.panel.position);
    _r.set(1, 0, 0).applyQuaternion(this.panel.quaternion); _u.set(0, 1, 0);
    const lx = _hit.dot(_r), ly = _hit.dot(_u); if (Math.abs(lx) > PW / 2 || Math.abs(ly) > PH / 2) return null;
    G.uiDist = t; return { x: (lx / PW + 0.5) * W, y: (0.5 - ly / PH) * H, lx, ly };
  },
  moveFocus(direction) {
    if (this.dirty) { this.dirty = false; this.draw(); }
    const selected = this.widgets[this.focusIndex] || this.hover;
    const x = selected ? selected.x + selected.w / 2 : W / 2;
    const y = selected ? selected.y + selected.h / 2 : H / 2;
    let best = Infinity;
    this.widgets.forEach((w, i) => {
      if (w.off || w === selected) return;
      const dx = w.x + w.w / 2 - x, dy = w.y + w.h / 2 - y;
      const ahead = (Math.abs(direction) === 1 ? dx : dy) * Math.sign(direction);
      const aside = Math.abs(Math.abs(direction) === 1 ? dy : dx);
      if (ahead <= 1) return;
      const score = ahead + 3 * aside;
      if (score < best) { best = score; this.focusIndex = i; }
    });
  },
  click(fromPad) {
    if (!this.open) return false;
    if (this.dirty) { this.dirty = false; this.draw(); }
    const focused = fromPad && this.widgets[this.focusIndex];
    if (focused) {
      if (focused.off) play('error', 0.4);
      else { play('click', 0.5); focused.cb(); this.dirty = true; }
      return true;
    }
    if (!fromPad) this.focusIndex = null;
    const p = this.pointer(); if (!p) { if (this.page !== 'kb') this.hide(); return true; }
    for (let i = this.widgets.length - 1; i >= 0; i--) { const w = this.widgets[i]; if (p.x >= w.x && p.x <= w.x + w.w && p.y >= w.y && p.y <= w.y + w.h) { if (w.off) play('error', 0.4); else { play('click', 0.5); w.cb(); this.dirty = true; } return true; } }
    return true;
  },
  update(dt) {
    // HUD
    for (const t of this.toasts) t.life -= dt; if (this.toasts.length && this.toasts[0].life <= 0) { this.toasts.shift(); this.hudDirty = true; }
    const machine=(G.world?.terror||G.world?.echoes)?.active>=0&&!this.open;
    if(machine||this.machineLast!==machine){this.hudDirty=true;this.hudT=Math.min(this.hudT,.033);this.machineLast=machine;}
    this.hudT -= dt; if (this.hudDirty && this.hudT <= 0) { this.hudDirty = false; this.hudT = machine ? .033 : .2; this.drawHud(); }
    this.cross.visible = this.player.desktop;
    const modeLabel = !(G.festival?.id>=0) && G.mapId!=='echoes' && G.mapId!=='terror' && !G.tide && G.eventChallenge && !G.eventChallenge.done ? G.eventChallenge.status : G.modeLabel;
    if (modeLabel !== this._ml) { this._ml = modeLabel; this.hudDirty = true; }
    if (this.chatT > 0) { this.chatT -= dt; this.chatPlane.material.opacity = Math.min(1, this.chatT); this.chatPlane.visible = this.chatT > 0 && !(this.open && this.page === 'kb'); }
    if (this.bannerT > 0) { this.bannerT -= dt; this.banner.material.opacity = Math.min(1, this.bannerT * 2); this.banner.scale.setScalar(1 + Math.max(0, this.bannerT - (this.bannerT > 0 ? 0 : 0)) * 0); if (this.bannerT <= 0) this.banner.visible = false; }
    if (!this.open) return;
    if(this.page==='q_arcade')arcadeTick(this);
    if (this.page === 'config' || this.page === 'map' || this.page === 'events') { this.cfgT = (this.cfgT || 0) - dt; if (this.cfgT <= 0) { this.cfgT = 1; this.dirty = true; } }
    if (this.dirty) { this.dirty = false; this.draw(); }
    const p = this.pointer(); let hov = null;
    if (p) { this.dot.visible = true; this.dot.position.set(p.lx, p.ly, 0.004); for (let i = this.widgets.length - 1; i >= 0; i--) { const w = this.widgets[i]; if (p.x >= w.x && p.x <= w.x + w.w && p.y >= w.y && p.y <= w.y + w.h) { hov = w; break; } } } else this.dot.visible = false;
    hov = this.widgets[this.focusIndex] || hov;
    if (hov !== this.hover) { this.hover = hov; if (hov) { play('hover', 0.25); this.hl.visible = true; this.hl.scale.set(hov.w / W * PW, hov.h / H * PH, 1); this.hl.position.set(((hov.x + hov.w / 2) / W - 0.5) * PW, (0.5 - (hov.y + hov.h / 2) / H) * PH, 0.002); } else this.hl.visible = false; }
    // fecha se o jogador se afastar
    if (this.panel.position.distanceToSquared(this.player.pos) > 16) this.hide();
  },

  // ---------- primitivas de desenho ----------
  btn(x, y, w, h, label, cb, o) {
    o = o || {}; const g = this.g; g.fillStyle = o.sel ? '#ffda89' : o.off ? '#403861' : o.bg || '#604abd'; roundRect(g, x, y, w, h, Math.min(16,h*.35,w*.35)); g.fill();
    if(!o.off){g.fillStyle='#ffffff30';roundRect(g,x+6,y+2,w-12,2,1);g.fill();}
    g.fillStyle = o.sel ? '#302055' : o.off ? '#c9c4db' : o.fg || '#fff'; let fs = o.fs || 20; g.font = 'bold ' + fs + 'px "Trebuchet MS",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = g.measureText(label).width; if (tw > w - 8) { fs = Math.max(11, Math.floor(fs * (w - 8) / tw)); g.font = 'bold ' + fs + 'px "Trebuchet MS",sans-serif'; }
    g.fillText(label, x + w / 2, y + h / 2 + 1); this.widgets.push({ x, y, w, h, cb, off: !!o.off });
  },
  text(x, y, str, o) { o = o || {}; const g = this.g; g.fillStyle = o.c || '#fff'; g.font = (o.b === false ? '' : 'bold ') + (o.fs || 20) + 'px "Trebuchet MS",sans-serif'; g.textAlign = o.a || 'left'; g.textBaseline = 'middle'; if (o.max) { let s = str; while (s.length > 3 && g.measureText(s).width > o.max) s = s.slice(0, -2); if (s !== str) str = s + '…'; } g.fillText(str, x, y); },
  wrap(x, y, str, maxW, lh, o) { const g = this.g; o = o || {}; g.font = (o.b === false ? '' : 'bold ') + (o.fs || 20) + 'px "Trebuchet MS",sans-serif'; const words = String(str).split(' '); let line = ''; for (const wd of words) { if (g.measureText(line + wd).width > maxW && line) { this.text(x, y, line, o); y += lh; line = ''; } line += wd + ' '; } if (line) { this.text(x, y, line, o); y += lh; } return y; },
  bar(x, y, w, h, f, c) { const g = this.g; g.fillStyle = 'rgba(0,0,0,0.5)'; roundRect(g, x, y, w, h, h / 2); g.fill(); if (f > 0.01) { g.fillStyle = c; roundRect(g, x, y, Math.max(h, w * clamp(f, 0, 1)), h, h / 2); g.fill(); } },
  pager(n, per, y) { const pages = Math.max(1, Math.ceil(n / per)); this.scroll = clamp(this.scroll, 0, pages - 1); if (pages > 1) { this.btn(560, y, 50, 36, '◀', () => { this.scroll--; }, { off: this.scroll <= 0 }); this.text(650, y + 18, (this.scroll + 1) + '/' + pages, { a: 'center' }); this.btn(690, y, 50, 36, '▶', () => { this.scroll++; }, { off: this.scroll >= pages - 1 }); } return this.scroll * per; },

  draw() {
    if (this.page !== this.focusPage) { this.focusPage = this.page; this.focusIndex = null; }
    const g = this.g; this.widgets.length = 0; this.hover = null; this.hl.visible = false;
    g.clearRect(0, 0, W, H);
    if (!this['p_' + this.page]) this.page = 'map'; // página inválida: volta para o mapa em vez de quebrar
    if (this.page[0] === 'q' && this.page[1] === '_') { g.fillStyle = 'rgba(37,27,79,0.98)'; roundRect(g, 214, 0, 340, H, 20); g.fill(); g.strokeStyle = '#ffd76a'; g.lineWidth = 3; roundRect(g, 216, 2, 336, H - 4, 18); g.stroke(); this['p_' + this.page](); if (this.msg) this.text(384, H - 14, this.msg, { a: 'center', c: '#ff9a8a', fs: 14 }); this.tex.needsUpdate = true; return; }
    g.fillStyle = 'rgba(37,27,79,0.97)'; roundRect(g, 0, 0, W, H, 22); g.fill(); g.strokeStyle = '#bdabff'; g.lineWidth = 3; roundRect(g, 2, 2, W - 4, H - 4, 20); g.stroke();
    const sub2 = this.page === 'ach' || this.page === 'album' || this.page === 'perks' || this.page === 'accs'; const toCfg = this.page === 'news';
    const modal = this.page === 'news' || this.page === 'report' || this.page === 'banpick' || this.page === 'mk_pal' || this.page === 'dialog' || this.page === 'shop' || this.page === 'prof' || this.page === 'kb' || this.page === 'help' || sub2;
    const tabs = admin.is ? TABS.concat([['admin', '👑 Admin']]) : TABS, tw = 752 / tabs.length;
    if (!modal) { tabs.forEach((t, i) => this.btn(8 + i * tw, 10, tw - 3, 44, t[1], () => { this.page = t[0]; this.scroll = 0; this.msg = ''; if (t[0] === 'social') this._loadRooms(); if (t[0] === 'maker') this._mkLoad(); }, { sel: this.page === t[0], fs: tabs.length > 8 ? 13 : 15, bg: t[0] === 'admin' ? '#8a6a10' : '#33355a' })); }
    else this.btn(W - 60, 10, 48, 44, '✕', () => { if (this.page === 'kb') this._kbBack(); else if (this.page === 'shop' || this.page === 'prof') this.page = 'dialog'; else if (sub2) this.page = 'quests'; else if (this.page === 'mk_pal') this.page = 'maker'; else if (this.page === 'help' || toCfg) this.page = 'config'; else this.hide(); }, { bg: '#b04050' });
    this['p_' + this.page]();
    if (this.msg) { g.fillStyle = 'rgba(0,0,0,0.6)'; roundRect(g, 140, H - 44, W - 280, 34, 10); g.fill(); this.text(W / 2, H - 27, this.msg, { a: 'center', c: '#ffd76a', fs: 18 }); }
    this.tex.needsUpdate = true;
  },

  // ---------- páginas ----------
  p_festival() {
    this.text(28,87,'Festival dos Bigodes',{fs:26,c:'#ffe299'});
    this.text(28,120,'Primeira vitória por jogo no dia UTC · 30 moedas e 45 XP',{fs:17});
    games.forEach(([name,desc],i)=>{
      const score=S.d.festival?.[i],y=146+i*86;
      this.btn(26,y,205,66,name,()=>{this.hide();openFestival(G,i);},{fs:19,bg:['#975087','#5144ba','#267369'][i]});
      this.text(248,y+18,desc,{fs:17,max:490});
      this.text(248,y+46,(score?'Recorde pessoal · '+score.best.toFixed(1)+' s':'Sem recorde')+
        (score?.day===dayKey()?'   ✔ Prêmio recebido':''),{fs:16,c:'#88f6de'});
    });
    this.btn(26,417,188,49,'Voltar ao mapa',()=>{this.page='map';});
    this.btn(229,417,240,49,'Diário dos Ecos',()=>{this.page='journal';this.scroll=0;});
    if(G.festival?.id>=0)this.btn(486,417,245,49,'Encerrar partida',()=>{cancelFestival(G);this.hide();},{bg:'#98405d'});
  },
  p_journal(){
    const level=S.d.echoes?.level||1,mark=S.d.echoes?.mark||0;
    const count=Math.min(level,book.length);
    const i=this.pager(count,1,432),page=book[i];
    this.text(35,104,'Diário dos Ecos   ·   '+(i+1)+' / '+book.length,{fs:21,c:'#8deadd'});
    this.text(35,162,page[0],{fs:32,c:'#ffda93'});
    for(let j=0;j<3;j++){
      const read=i+1<level||mark>j;
      this.text(40,228+j*52,read?'★   '+page[j+2]:'☆   Encontre a estrela '+(j+1),{fs:22,c:read?'#fff':'#bab3dd'});
    }
    const [,speaker,context]=chapter(i);
    this.wrap(38,363,speaker+' · '+context,686,20,{fs:16,c:'#a4f3db'});
    this.btn(34,422,218,50,'Voltar ao Festival',()=>{this.page='festival';this.scroll=0;});
  },
  p_memories() {
    const r=G.world?.echoes;
    if(!r){this.page='map';return;}
    this.text(38,103,'Fase '+r.level+'  ·  '+r.page[0],{fs:29,c:'#ffdd94'});
    this.text(38,150,r.trial?'Vença a prova, ligue as 3 máquinas e entre no arco.':'Colete as três estrelas e entre na prova.',{fs:19});
    for(let i=0;i<3;i++){
      const found=i<r.next;
      this.text(45,211+i*54,found?'★  '+r.page[i+2]:'☆  Memória '+(i+1),{fs:22,c:found?'#ffdb88':'#bbb3dc'});
    }
    this.wrap(38,356,r.guide+' · '+r.context,684,20,{fs:16,c:'#a4f3db'});
    this.btn(270,420,203,54,'Diário',()=>{this.page='journal';this.scroll=(r.level-1)%book.length;});
    this.text(492,444,net.online?'Equipe na fase · '+(net.peers.size+1):'Solo · offline',{fs:17,c:'#ffdf8a'});
    this.btn(38,420,210,54,'Voltar ao mapa',()=>{this.page='map';});
  },
  p_map() {
    const ev = currentEvent(net.now()), shown = ev.active ? ev : eventInBlock(ev.block + 1); this.text(20,80,'Viagem rápida',{c:'#bfe6ff'}); this.btn(196,61,180,32,G.tide?'⚔ Safe / Hunting':'⚔ Maré',()=>{if(G.tide)this.page='q_tide';else{this.hide();G.travel('tide');}},{fs:16,bg:'#24716f'});
    MAP_ORDER.filter(id=>id!=='yorkilly').forEach((id, i) => { const ok = id === 'village' || id === 'echoes' || id === 'granny' || id === 'terror' || id === 'tide' || S.d.maps.indexOf(id) >= 0, here = id === G.mapId; const x=20+(i%9)*81,y=97+Math.floor(i/9)*55;
      this.btn(x,y,77,51,'', () => { this.hide(); G.travel(id); }, { off: !ok || here, sel: here, fs: 13, bg: ev.active && ev.map === id ? '#a05cc8' : '#604abd' });
      const ctx=this.g, hue=(themes[id]||themes.village)[2];
      ctx.fillStyle='#'+hue.toString(16).padStart(6,'0');
      ctx.beginPath();ctx.arc(x+38,y+15,11,0,Math.PI*2);ctx.fill();
      if(ok) this.text(x+38,y+15,MAP_ICONS[id],{a:'center',fs:17});
      else {
        ctx.strokeStyle=ctx.fillStyle='#342354';ctx.lineWidth=2.4;
        ctx.beginPath();ctx.arc(x+38,y+13,4,Math.PI,Math.PI*2);ctx.stroke();
        roundRect(ctx,x+31,y+13,14,9,3);ctx.fill();
        ctx.fillStyle='#fff';ctx.fillRect(x+37,y+16,2,4);
      }
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle=here?'#29204a':ok?'#fff':'#d7cfea';ctx.font='bold 14px "Trebuchet MS",sans-serif';
      ctx.fillText(MAPS[id].name,x+38,y+38,73);
    });
    this.btn(385,61,140,32,'Festival',()=>{this.page='festival';},{fs:16,bg:'#24716f'});
    this.btn(536,61,210,32,'🌠 Ecos · Fase '+(S.d.echoes?.level || 1),()=>{
      if(G.mapId==='echoes') this.page='memories';
      else {this.hide();G.travel('echoes');}
    },{fs:16,bg:'#864287'});
    const remaining=missingYork().length;
    this.btn(20,264,726,30,remaining?'🔒 Yorkilly · Faltam '+remaining+' mapas · Ver próximos':'🕰 Yorkilly · Desafiar Stevenlly',()=>{if(!remaining)this.hide();G.travel('yorkilly')},{fs:16,bg:'#86462f'});
    const g = this.g; g.fillStyle = 'rgba(255,255,255,0.07)'; roundRect(g, 20, 296, W - 40, 150, 12); g.fill();
    this.text(34, 318, '🌟 ' + (ev.active ? 'Evento ativo: ' : 'Próximo evento: ') + shown.ev.n, { c: '#ffe070' });
    this.text(34, 344, MAPS[shown.map].name + (ev.active ? ' — termina em ' : ' — começa em ') + Math.ceil(ev.left / 60) + ' min', { fs: 17, b: false });
    const h = G.sky.hour; this.text(34, 376, (h > 6 && h < 18 ? '☀ Dia' : '🌙 Noite') + ' — ' + String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0') + '   |   ' + weather.info().i + ' ' + weather.info().n + (weather.season ? ' · ' + { xmas: '🎄 Natal', halloween: '🎃 Halloween', newyear: '🎆 Ano Novo' }[weather.season] : '') + '   |   Sala: ' + G.roomName + ' (' + (G.roomPublic ? 'pública' : 'privada') + ')', { fs: 17 });
    this.text(34, 404, 'Jogadores neste mapa: ' + (G.remotes.size + 1) + '   |   Online no jogo: ' + (net.online ? Math.max(1, net.onlineCount()) : 0) + '   |   Rede: ' + (net.online ? net.status : 'offline'), { fs: 17 });
    this.text(34, 430, 'Você: ' + S.name + ' — Nv ' + S.d.level + ' — ' + S.d.coins + ' moedas' + (S.d.prof ? ' — ' + PROFS[S.d.prof].n : ''), { fs: 17, c: '#9cf09c' });
    this.btn(20, 458, 140, 40, '🏠 Minha casa', () => this.goHome(), { bg: '#3a8268', fs: 17, off: home.mine() });
    this.btn(167, 458, 140, 40, '❓ Como jogar', () => { this.page = 'help'; }, { bg: '#33355a', fs: 17 });
    this.btn(314, 458, 140, 40, '🌐 ' + langName(), () => { const i = LANGS.findIndex((l) => l[0] === LANG); setLang(LANGS[(i + 1) % LANGS.length][0]); emit('saveNow'); this.msg = '...'; setTimeout(() => location.reload(), 600); }, { bg: '#33355a', fs: 17 });
    this.btn(461, 458, 140, 40, '🎙 Chat de voz', () => { this.page = 'voice'; }, { bg: '#33355a', fs: 17 });
    this.btn(608, 458, 140, 40, '🌟 Eventos', () => { this.page = 'events'; }, { bg: '#33355a', fs: 17 });
  },
  p_events() {
    const current = currentEvent(net.now());
    const shown = current.active ? current : eventInBlock(current.block + 1);
    const seconds = Math.ceil(current.left), clock = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    const finished = current.active && shown.ev.challenge && S.chestOpen('challenge:' + current.block);
    const currentRun = G.eventChallenge;
    this.text(24, 80, (current.active ? 'Evento ativo: ' : 'Próximo evento: ') + shown.ev.n, { c: '#ffe070', fs: 23, max: 540 });
    this.text(24, 111, MAPS[shown.map].name + ' · ' + clock, { c: '#bfe6ff', fs: 18 });
    this.text(24, 140, shown.ev.d, { fs: 16, b: false, max: 540 });
    if (shown.ev.challenge) {
      const r = shown.ev.challenge;
      this.text(24, 166, finished ? '✔ Recompensa recebida' : '+' + r.xp + ' XP · +' + r.coins + ' 💰', { c: '#9cf09c', fs: 16 });
    }
    if (current.active) this.btn(558, 91, 185, 50, 'Ir ao evento', () => {
      if (G.mapId === shown.map && currentRun && currentRun.practice) {
        G.practiceRequest = null;
        G.endEventPractice();
      } else if (G.mapId !== shown.map) G.travel(shown.map);
      this.hide();
    }, { bg: '#3a8268', fs: 18 });
    const upcoming = eventInBlock(shown.block + 1);
    this.text(24, 195, 'Na sequência: ' + upcoming.ev.n + ' · ' + MAPS[upcoming.map].name, { c: '#bec9e1', fs: 16, max: 720 });
    this.text(24, 231, 'Treino livre · sem recompensas', { c: '#ffe070', fs: 18 });
    EVENTS.filter((ev) => ev.challenge).forEach((ev, i) => {
      const y = 250 + 59 * i;
      this.text(26, y + 13, ev.n + ' · ' + MAPS[ev.maps[0]].name, { fs: 17, max: 565 });
      this.text(26, y + 34, ev.d, { fs: 14, b: false, c: '#bfe6ff', max: 565 });
      this.btn(600, y, 143, 42, 'Treinar', () => { G.practiceEvent(ev); this.hide(); }, { bg: '#604abd', fs: 17 });
    });
  },
  p_bag() {
    const d = S.d; this.text(20, 78, '💰 ' + d.coins + ' moedas', { c: '#ffd76a', fs: 22 });
    this.text(250, 78, '⛏ ' + PICKS[d.equip.pick].n + '   🥊 ' + GLOVES[d.equip.glove].n + '   🎣 ' + RODS[d.equip.rod].n, { fs: 15, c: '#bfe6ff', max: 500 });
    const ids = Object.keys(d.inv).sort((a, b) => (ITEMS[b] ? ITEMS[b].r : 0) - (ITEMS[a] ? ITEMS[a].r : 0)); const off = this.pager(ids.length, 8, 460);
    if (!ids.length) this.text(W / 2, 250, 'Bolsa vazia. Minere, pesque, colete e abra baús!', { a: 'center', c: '#c7bee7' });
    ids.slice(off, off + 8).forEach((id, i) => { const it = ITEMS[id]; if (!it) return; const y = 104 + i * 43; const g = this.g; g.fillStyle = 'rgba(255,255,255,0.06)'; roundRect(g, 20, y, W - 40, 38, 8); g.fill(); this.text(34, y + 19, it.n, { c: RARITY[it.r].c }); this.text(300, y + 19, 'x' + d.inv[id], {}); this.text(380, y + 19, RARITY[it.r].n, { fs: 16, c: RARITY[it.r].c, b: false }); this.text(500, y + 19, it.v ? it.v + ' 💰' : '—', { fs: 16, b: false }); if (it.k === 'food') this.btn(620, y + 3, 110, 32, 'Usar', () => S.useItem(id), { bg: '#3a9a5a', fs: 17 }); });
    this.text(20, 478, 'Venda itens nas lojas dos NPCs.', { fs: 15, c: '#c7bee7', b: false });
  },
  p_quests() {
    const d = S.d; this.text(20, 76, 'Missões diárias', { c: '#ffd76a', fs: 18 }); this.text(W - 20, 76, '📅 Sequência: dia ' + (d.streak.n || 1), { a: 'right', fs: 15, c: '#bfe6ff' });
    S.dailyList().forEach((q, i) => { const y = 90 + i * 38, pr = d.daily.prog[i], done = pr >= q.goal.n, cl = d.daily.claimed.indexOf(i) >= 0; this.bar(20, y, 500, 32, pr / q.goal.n, cl ? '#3a6a4a' : '#3a9a5a'); this.text(32, y + 16, q.title + '  (' + pr + '/' + q.goal.n + ')', { fs: 16 }); this.btn(532, y, 216, 32, cl ? '✔ Resgatada' : '+' + q.xp + ' XP  +' + q.coins + ' 💰', () => S.claimDaily(i), { off: !done || cl, bg: '#e8a030', fs: 15 }); });
    this.text(20, 220, 'Contrato (infinitos — a recompensa cresce com seu nível)', { c: '#ffd76a', fs: 18 }); const c = d.contract;
    if (c) { this.bar(20, 234, 500, 34, c.p / c.n, '#a05cc8'); this.text(32, 251, c.title + '  (' + c.p + '/' + c.n + ')', { fs: 16 }); this.btn(532, 234, 150, 34, '+' + c.xp + ' XP +' + c.coins + '💰', () => S.claimContract(), { off: c.p < c.n, bg: '#e8a030', fs: 14 }); this.btn(688, 234, 60, 34, '↻', () => S.newContract(), { bg: '#8a4a4a' }); }
    else this.btn(20, 234, 728, 34, '📋 Pegar um contrato novo', () => S.newContract(), { bg: '#a05cc8', fs: 17 });
    this.text(20, 290, 'Missões de NPCs', { c: '#ffd76a', fs: 18 }); const act = Object.keys(d.q.active); const off = this.pager(act.length, 3, 458);
    if (!act.length) this.text(20, 322, 'Nenhuma ativa. Fale com NPCs marcados com ❗', { fs: 16, c: '#c7bee7', b: false });
    act.slice(off, off + 3).forEach((id, i) => { const q = QUESTS[id], y = 304 + i * 48, pr = S.questProgress(id); this.bar(20, y, W - 40, 42, pr / q.goal.n, '#604abd'); this.text(32, y + 13, q.title + '  (' + pr + '/' + q.goal.n + ')', { fs: 16 }); this.text(32, y + 31, q.desc, { fs: 14, b: false, c: '#dde', max: W - 70 }); });
    const pts = S.perkPoints();
    [['🏆 Conquistas ' + d.ach.length + '/' + ACHIEVEMENTS.length, 'ach'], ['📖 Álbum', 'album'], ['⭐ Talentos' + (pts > 0 ? ' (' + pts + ')' : ''), 'perks'], ['🎀 Acessórios', 'accs']].forEach((b, i) => this.btn(20 + i * 132, 458, 126, 40, b[0], () => { this.page = b[1]; this.scroll = 0; }, { bg: i === 2 && pts > 0 ? '#a05cc8' : '#33355a', fs: 14 }));
  },
  p_album() {
    this.text(20, 34, '📖 Álbum de coleção', { fs: 24, c: '#ffd76a' }); this.text(20, 64, 'Cada coleção completa rende 400 moedas. Itens novos entram aqui na primeira vez que você os pega.', { fs: 14, b: false, c: '#bfe6ff', max: W - 90 });
    Object.keys(ALBUM).forEach((k, row) => { const y = 84 + row * 82, c = S.albumCount(k), g = this.g; g.fillStyle = 'rgba(255,255,255,0.06)'; roundRect(g, 20, y, W - 40, 76, 10); g.fill(); this.text(32, y + 16, ALBUM[k] + '  ' + c[0] + '/' + c[1] + (c[0] === c[1] ? '  ✔ completa' : ''), { fs: 17, c: c[0] === c[1] ? '#ffd76a' : '#fff' });
      let x = 32, yy = y + 40; for (const id in ITEMS) { const it = ITEMS[id]; if (it.k !== k) continue; const has = S.d.seen[id], label = has ? it.n : '???'; g.font = 'bold 14px "Trebuchet MS",sans-serif'; const w2 = g.measureText(label).width + 16; if (x + w2 > W - 30) { x = 32; yy += 24; } g.fillStyle = has ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.35)'; roundRect(g, x, yy - 10, w2, 21, 7); g.fill(); this.text(x + 8, yy + 1, label, { fs: 14, c: has ? RARITY[it.r].c : '#667' }); x += w2 + 6; } });
  },
  p_perks() {
    const pts = S.perkPoints(); this.text(20, 34, '⭐ Talentos', { fs: 24, c: '#ffd76a' }); this.text(20, 64, 'Você ganha 1 ponto por nível. Pontos disponíveis: ' + pts, { fs: 16, c: pts > 0 ? '#9cf09c' : '#bfe6ff' });
    PERKS.forEach((p, i) => { const x = 20 + (i % 2) * 368, y = 84 + Math.floor(i / 2) * 84, n = S.perk(p.id), g = this.g; g.fillStyle = 'rgba(255,255,255,0.06)'; roundRect(g, x, y, 360, 76, 10); g.fill(); this.text(x + 12, y + 18, p.n + '   ' + n + '/' + p.max, { fs: 18 }); this.text(x + 12, y + 42, p.d, { fs: 14, b: false, c: '#dde', max: 250 }); this.bar(x + 12, y + 58, 240, 8, n / p.max, '#c06bff'); this.btn(x + 272, y + 14, 76, 48, '+', () => S.addPerk(p.id), { off: pts <= 0 || n >= p.max, bg: '#a05cc8', fs: 28 }); });
    this.btn(20, 430, 300, 40, '↺ Redistribuir (100 moedas)', () => { this.msg = S.resetPerks() || 'Talentos zerados'; }, { bg: '#8a4a4a', fs: 16 });
  },
  p_accs() {
    this.text(20, 34, '🎀 Acessórios conquistáveis', { fs: 24, c: '#ffd76a' }); this.text(20, 64, 'Não se compram: cada um é liberado por um feito. Toque para vestir.', { fs: 15, b: false, c: '#bfe6ff' });
    ACCS.forEach((a, i) => { const x = 20 + (i % 2) * 368, y = 84 + Math.floor(i / 2) * 62, ok = S.accOk(i), on = (S.look.acc || 0) === i, v = a.s ? Math.min(a.v, a.s === 'level' ? S.d.level : S.d.stats[a.s] || 0) : 0;
      this.btn(x, y, 360, 56, '', () => { S.look.acc = i; this._look(); }, { off: !ok, sel: on, bg: '#604abd' }); this.text(x + 14, y + 18, (on ? '✔ ' : ok ? '' : '🔒 ') + a.n, { fs: 17, c: ok ? '#fff' : '#8a88a0' }); this.text(x + 14, y + 40, i === 0 ? 'Sem acessório' : a.how + (ok ? '' : '  (' + v + '/' + a.v + ')'), { fs: 13, b: false, c: ok ? '#dfe6ff' : '#8a88a0', max: 330 }); });
  },
  p_ach() {
    this.text(20, 34, '🏆 Conquistas', { fs: 24, c: '#ffd76a' }); const off = this.pager(ACHIEVEMENTS.length, 8, 460);
    ACHIEVEMENTS.slice(off, off + 8).forEach((a0, i) => { const y = 66 + i * 48, has = S.d.ach.indexOf(a0.id) >= 0, v = S.d.stats[a0.s] || 0, a = a0.secret && !has ? Object.assign({}, a0, { n: '❓ Conquista secreta', d: '???' }) : a0; this.bar(20, y, W - 40, 42, has ? 1 : v / a.v, has ? '#8a6a20' : '#33355a'); this.text(32, y + 13, (has ? '✔ ' : '') + a.n, { fs: 17, c: has ? '#ffd76a' : '#fff' }); this.text(32, y + 31, a.d + (has ? '' : '  (' + Math.min(v, a.v) + '/' + a.v + ')'), { fs: 14, b: false, c: '#dde' }); const key='award_'+a0.id, active=S.look.skin===key;
      if(has)this.btn(578,y+3,157,36,active?'Remover skin':'Vestir skin',()=>{
        S.look.skin=active?'':key;this._look();
      },{sel:active,fs:16});
      else this.text(W - 34, y + 21, '+' + a.c + ' 💰 + skin', { a: 'right', fs: 16 }); });
  },
  p_profile() {
    const d = S.d, L = S.look; this.text(20, 80, S.name + ' — Nível ' + d.level + ' · ' + S.title(), { fs: 24 }); this.btn(560, 62, 188, 36, '✏ Mudar nome', () => this.keyboard('Seu nome', S.name, 16, (t) => { if ((/^hark/i.test(t.trim()) || /^(jeny|kayran_ogustini)$/i.test(t.trim())) && !admin.is) { S.toast('Nome reservado ao admin', '#ff9a8a'); return; } S.name = t.trim() || S.name; S.touch(); G.pushMeta(); emit('saveNow'); }, 'profile'), { bg: '#33355a', fs: 16 });
    this.bar(20, 100, 520, 18, d.xp / S.xpNeed(), '#67e2ff'); this.text(552, 109, d.xp + '/' + S.xpNeed() + ' XP', { fs: 15 });
    this.text(20, 136, 'Profissão: ' + (d.prof ? PROFS[d.prof].icon + ' ' + PROFS[d.prof].n : 'nenhuma (fale com o Mestre Ofício na Vila)') + '   |   Código de amigo: ' + (net.friendCode || '—'), { fs: 15, c: '#bfe6ff', max: W - 40 });
    const sw = (y, label, list, key) => { this.text(20, y + 17, label, { fs: 16 }); list.forEach((c, i) => { const x = 130 + i * 50; const g = this.g; if (L[key] === c) { g.fillStyle = '#fff'; roundRect(g, x - 3, y - 3, 46, 40, 9); g.fill(); } g.fillStyle = c; roundRect(g, x, y, 40, 34, 7); g.fill(); this.widgets.push({ x, y, w: 40, h: 34, cb: () => { L[key] = c; this._look(); } }); }); };
    sw(160, 'Pelagem', FUR_COLORS, 'fur'); sw(204, 'Detalhe', FUR_COLORS, 'fur2'); sw(248, 'Olhos', EYE_COLORS, 'eyes');
    this.text(20, 309, 'Padrão', { fs: 16 }); PATTERNS.forEach((p, i) => this.btn(130 + i * 103, 292, 98, 34, p, () => { L.pattern = i; this._look(); }, { sel: L.pattern === i, fs: 15, bg: '#33355a' }));
    this.text(20, 353, 'Chapéu', { fs: 16 }); d.hats.slice(0, 10).forEach((h, i) => this.btn(130 + (i % 5) * 124, 336 + Math.floor(i / 5) * 40, 119, 34, HATS[h], () => { L.hat = h; this._look(); }, { sel: L.hat === h, fs: 14, bg: '#33355a' }));
    this.text(20, 429, 'Modelo do gato', { fs: 16 });
    CAT_MODEL_STYLES.forEach((style, i) => this.btn(174 + i * 142, 411, 136, 36, style.name, () => { L.modelStyle = style.id; this._look(); }, { sel: L.modelStyle === style.id, bg: '#33355a', fs: 16 }));
    const s = d.stats; this.text(20, 475, 'Minérios ' + (s.mine || 0) + ' · Golpes ' + (s.hit || 0) + ' · Vitórias ' + (s.ko || 0) + ' · Peixes ' + (s.fish || 0) + ' · Baús ' + (s.chest || 0) + ' · Segredos ' + d.secrets.length, { fs: 15, c: '#9cf09c' });
  },
  _look() { S.look.skin = allowedSkin(S.look.skin, S.d.level, admin.is, S.d.ach,S.d.crystal,S.d.natal,S.d.virada27); S.touch(); store.set('look', S.look); G.pushMeta(); emit('look'); emit('saveNow'); }, // guarda também no aparelho: o lobby abre com o visual de verdade
  p_emotes() {
    this.text(20,80,'Emotes e gestos',{c:'#bfe6ff',fs:18});this.btn(251,58,219,38,'🎶 Dança e rastros',()=>{this.page='q_dance';},{fs:16});this.btn(480,58,245,38,'🎮 Fliperama',()=>this.openArcade(),{bg:'#27786e',fs:18});
    EMOTES.forEach((e, i) => this.btn(40 + (i % 3) * 235, 100 + Math.floor(i / 3) * 58, 220, 52, e.icon + ' ' + e.name, () => { G.emote(e.id); this.hide(); }, { fs: 22, bg: '#604abd' }));
    this.text(20, 410, 'Carinho: passe a pata devagar na cabeça de outro gato (fora da zona de luta).', { fs: 16, b: false }); this.text(20, 436, 'Sentado/dormindo: aperte o gatilho para levantar.', { fs: 16, b: false });
  },
  p_config() {
    this.text(20, 80, 'Desempenho (Thermal Controller)', { c: '#ffd76a' });
    ['potato', 'performance', 'balanced', 'quality'].forEach((p, i) => this.btn(20 + i * 170, 98, 162, 44, perf.profiles[p].name, () => { perf.setProfile(p); store.set('profile', p); }, { sel: perf.profile === p, bg: '#33355a' }));
    this.btn(20, 148, 380, 40, '➕ Marcador + na câmera: ' + marker.status(), () => { marker.toggle(this.player, G.renderer).then((m) => { if (m) this.msg = m; }); }, { bg: marker.on ? '#3a9a5a' : '#33355a', fs: 15, off: !marker.supported() });
    this.btn(408, 148, 160, 40, 'Tamanho: ' + Math.round(marker.size * 100) + ' cm', () => marker.cycleSize(), { bg: '#33355a', fs: 15 });
    this.btn(576, 148, 172, 40, '↺ Calibrar +', () => marker.calibrate(), { bg: '#33355a', fs: 15, off: !marker.on });
    if (marker.on) this.dirty = true;
    this.btn(540, 98, 208, 44, 'Ajuste automático: ' + (perf.auto ? 'SIM' : 'NÃO'), () => { perf.auto = !perf.auto; }, { bg: perf.auto ? '#3a9a5a' : '#8a4a4a', fs: 16 });
    const inf = G.renderer.info.render; this.bar(20, 156, 728, 20, perf.load / 1.5, perf.load > 1.15 ? '#e05050' : perf.load > 0.95 ? '#e8a030' : '#3a9a5a');
    this.text(20, 196, 'FPS ' + perf.fps.toFixed(0) + '  ·  ' + perf.ms.toFixed(1) + ' ms/quadro  ·  carga ' + Math.round(perf.load * 100) + '%  ·  nível de qualidade ' + perf.level + '/3  ·  ' + perf.status, { fs: 16 });
    this.text(20, 222, 'Resolução ' + Math.round(perf.scale * 100) + '%  ·  visão ' + perf.drawDist + ' m  ·  draw calls ' + inf.calls + '  ·  triângulos ' + inf.triangles + (perf.heapMB ? '  ·  memória JS ' + perf.heapMB + ' MB' : ''), { fs: 16 });
    this.text(20, 246, 'Sem sensor térmico no navegador: a carga é estimada pelo tempo de quadro.', { fs: 14, c: '#c7bee7', b: false });
    this.text(20, 290, 'Volume', {}); this.btn(120, 272, 50, 38, '−', () => { setVolume(clamp(audioVolume - 0.2, 0, 1)); store.set('vol', audioVolume); }); this.bar(180, 282, 200, 18, audioVolume, '#67e2ff'); this.btn(390, 272, 50, 38, '+', () => { setVolume(clamp(audioVolume + 0.2, 0, 1)); store.set('vol', audioVolume); play('confirm', 0.6); });
    this.btn(20, 380, 230, 40, '🎵 Música: ' + (music.on ? 'SIM' : 'NÃO'), () => music.setOn(!music.on), { bg: music.on ? '#3a9a5a' : '#8a4a4a', fs: 16 });
    if (self.RVcard && self.RVcard.on) this.btn(480, 272, 268, 38, '🧭 Recentralizar', () => this.player.recenter(), { bg: '#33355a', fs: 15 }); else
    this.btn(480, 272, 268, 38, 'Controle na mão: ' + (this.player.side > 0 ? 'direita' : 'esquerda'), () => { this.player.side *= -1; store.set('side', this.player.side); }, { bg: '#33355a', fs: 16 });
    this.btn(20, 330, 150, 44, '❓ Como jogar', () => { this.page = 'help'; }, { bg: '#33355a', fs: 16 }); this.btn(176, 330, 150, 44, '📰 Novidades', () => { this.page = 'news'; }, { bg: '#33355a', fs: 16 });
    { const tm = store.get('turn', 30); this.btn(488, 330, 132, 44, '🔄 Giro: ' + (tm ? tm + '°' : 'suave'), () => { const n = tm === 30 ? 45 : tm === 45 ? 0 : 30; store.set('turn', n); this.player.smoothTurn = n === 0; this.player.snapA = (n || 30) * Math.PI / 180; }, { bg: '#33355a', fs: 15 }); const vg = self.RVvig ? self.RVvig() : true; this.btn(626, 330, 122, 44, '🌀 Vinheta: ' + (vg ? 'SIM' : 'NÃO'), () => self.RVvig && self.RVvig(!vg), { bg: vg ? '#3a9a5a' : '#33355a', fs: 14 }); }
    this.btn(332, 330, 150, 44, '💾 Salvar agora', () => { emit('saveNow'); this.msg = net.online ? 'Progresso salvo no servidor' : 'Offline: salvo só neste aparelho'; }, { bg: '#33355a', fs: 15 });
    if (G.renderer.xr.isPresenting) this.btn(574, 380, 174, 40, '🚪 Sair do VR', () => { const s = G.renderer.xr.getSession(); if (s) s.end(); }, { bg: '#b04050' });
    this.btn(266, 380, 300, 40, '✋ Mãos pela câmera: ' + (hands.loading ? '...' : hands.on ? 'SIM' : 'NÃO'), () => { if (hands.on) hands.stop(); else hands.start(); }, { bg: hands.on ? '#3a9a5a' : '#33355a', fs: 15, off: hands.loading });
    if (self.RVcard && self.RVcard.on) { this.btn(574, 380, 174, 40, 'Sair do VR Box', () => { self.RVcard.exit(); this.hide(); }, { bg: '#b04050', fs: 15 }); }
    this.text(20, 428, 'Mãos: ' + hands.status + (hands.on ? ' (' + hands.fps.toFixed(0) + ' Hz)' : '') + '  ·  Gamepad/Joy-Con: ' + (this.player.gpFound ? 'conectado' : 'não detectado (aperte um botão)'), { fs: 13, c: '#bfe6ff', b: false, max: W - 40 });
    this.text(20, 440, 'RoleVRGO v' + VERSION + '  ·  Assets: Kenney.nl (CC0)  ·  Multiplayer: Supabase Realtime', { fs: 14, c: '#c7bee7', b: false }); this.text(20, 460, 'Criado por hark  ·  Programado com Claude (Anthropic) 🤖💛', { fs: 14, c: '#c8b8ff', b: false });
    this.text(20, 466, 'ID temporário deste aparelho: ' + (net.id ? net.id.slice(0, 8) : '—') + '  ·  ' + (net.online ? 'conectado' : 'OFFLINE (jogo solo, sem salvar na nuvem)'), { fs: 15, c: net.online ? '#9cf09c' : '#ff9a8a', b: false });
  },
  p_news() {
    this.text(20, 34, '📰 Novidades — versão ' + VERSION, { fs: 24, c: '#ffd76a' }); let y = 74;
    for (const l of ['🖥 1.1.0: SERVIDOR NO STUDIO! Scripts de servidor, LocalScripts e ModuleScripts como no Roblox, RemoteEvents, DataStore, placar com leaderstats, ClickDetector, ProximityPrompt, Explosion, CFrame e Raycast. Quem está no mapa há mais tempo hospeda o servidor e todo mundo vê o mesmo mundo.', '🏁 1.0.0 FULLFINALVER, a versão final! Novo RoleVRGO Studio (botão na tela inicial): scripts em Luau no estilo Roblox, mods HTML/CSS/JS por .zip e publicação como mapa da comunidade. Daqui em diante o jogo cresce com o que vocês criarem. ➕ Novo: desenhe um + num papel e a câmera rastreia o seu movimento (VR Box, celular, PC; âncora no Quest). Relâmpagos bem mais raros.', '🌙⛳🍔 3 MAPAS NOVOS: Base Lunar (gravidade baixa, foguete e a homenagem à Félicette, a primeira gata no espaço), Minigolfe dos Gatos (3 buracos, tacada carregando o gatilho) e Festival da Comida (comidas gigantes e trem). 📱 Agora dá para jogar no celular SEM óculos: joystick, pulo e botões na tela. 🛋 16 móveis novos nas casas.', '😇 GATO-ANJO (nível 100): ao chegar no nível 100 você vira um Gato-Anjo com asas que batem, auréola e o teclado do Keyboard Cat, em homenagem a ele. Ganha Machado, Espada e Picareta Celestiais e 999 Petiscos de boa qualidade. Dá para desligar no lobby antes de começar.', '🏁 GRANDE PRÊMIO ARCO-ÍRIS: novo circuito de 2 voltas com arcos-íris, rampas de turbo e arquibancada. Corra contra o bot (Fácil, Normal, Difícil, Extremo ou Impossível, todos dá para vencer) ou contra outros jogadores na mesma sala.', '🐎 MONTARIAS: Gatão, Tigre, Pantera Neon, Skate Aero, Nuvem Voadora e Dragãozinho (voam!). Corrida no novo Autódromo das Patas com ranking online.', '💼 PROFISSÕES: cozinheiro, vendedor, médico, policial, bombeiro, entregador e professor, com uniformes, salário e lojinha na sua casa.', '🌦️ CLIMA: chuva, tempestade, neblina, nevasca e tempestade de areia, iguais para todos. Natal, Halloween e Ano Novo automáticos.', '☁️🌋🌃 3 MAPAS NOVOS: Ilhas do Céu (corrida com cronômetro), Vulcão Ardente (lava e erupções) e Neon City (chuva, holograma e carros voadores).', '✨ Efeitos novos: rastros de velocidade, portais com partículas, lava animada, chuva e sons novos (boing, whoosh, lava, chuva).', '☢️ NOVO MAPA: Infecção Nuclear, pega-pega com bots ou multiplayer real. Encoste a pata para infectar!', '🎙 Chat de voz posicional e 💬 chat no VR pelo menu rápido. PC: H = patas no mouse, N = microfone.', '🏠 CASAS: 8 estilos para morar, 53 móveis, cor de parede e chão (Menu rápido > Casa).', 'Visite a casa dos amigos pelo botão 🏠 em Social (aberta, só amigos ou trancada).', 'Idades para roleplay: adulto, adolescente e filhote, e 10 roupas novas.', 'Avatares prontos, incluindo o Trio da Ceia 🎄 com olhos de laser (easter egg).', 'Versão estável! Obrigado a todos que testaram a Beta.', 'Bichinhos de estimação que seguem você (Menu rápido > Bichinho).', 'Modo foto: botão no Menu rápido ou tecla P; a imagem vai para Downloads.', 'Conforto no VR: giro de 30°, 45° ou suave e vinheta em movimento rápido (Config).', 'Silenciar jogadores na aba Social > Jogadores.', 'Inimigos não atravessam mais paredes e casas.', 'Muito mais leve: menos gravações no aparelho e sem vazamento de memória ao trocar de mapa.', 'Correções no chat (o gato não anda mais enquanto você digita) e nos marcadores de missão.', 'Poeira nos passos e aterrissagens e contorno de luz nos gatos.'])
      y = this.wrap(24, y, '• ' + l, W - 50, 22, { fs: 16, b: false }) + 4;
  },
  p_help() {
    this.text(20, 34, '❓ Como jogar', { fs: 24, c: '#ffd76a' }); let y = 74;
    const L = this.player.sixAny ? ['META QUEST: cada pata segue o seu controle (ou a sua mão, sem controles). Encoste no chão e empurre para trás para se impulsionar.', 'ESCALAR: encoste as patas na parede e puxe para baixo, uma mão de cada vez. Soltar no ar lança você.', 'ANALÓGICO ESQUERDO: andar · DIREITO: girar 30° (empurrar para frente = mira de teleporte, solte para ir).', 'GATILHO: falar com NPCs, abrir baús, pescar, clicar no menu (aponte com o controle). Mãos: junte polegar e indicador.', 'A: pular · B: menu · X: menu rápido · Y: câmera · os dois grips: bloquear.', 'SOCOS / MINERAR / CORTAR: bata com as mãos de verdade. Mais velocidade = mais dano.'] : this.player.desktop ? ['Mouse: olhar e apontar as patas · WASD: andar · Espaço: pular · Shift: correr', 'Clique: gatilho (agarrar superfícies, falar com NPC, abrir baú, pescar)', 'Olhe para o chão e mova o mouse para empurrar com as patas (impulso).', 'M/Tab: menu · B: menu rápido · V: câmera · R: gravar · T (segurar): teleporte · Enter: chat · Q/E: esquiva · F: bloquear', 'Socos: mova as patas rápido contra o alvo (bonecos, Mestre, jogadores na zona de luta).']
      : ['IMPULSO: aponte o controle para o chão até as patas encostarem e varra para trás.', 'ESCALAR: encoste as patas numa parede, SEGURE o gatilho, puxe para baixo e solte.', 'ANDAR: segure o gatilho com as patas no ar — você anda na direção apontada.', 'TOUCHPAD: toque no centro = menu · SEGURAR o centro = mira de teleporte (solte para ir) · cima = menu rápido · lados = girar · baixo = bloquear.', 'APONTAR + GATILHO: falar com NPCs, abrir baús, lançar a linha de pesca na água.', 'SOCAR / MINERAR / CAVAR: bata com as patas rápido no alvo. Mais velocidade = mais dano.'];
    const controls = this.player.card ? [
      'B ou Start: abrir e fechar o menu · Select: menu rápido.',
      'Olhe para uma opção e aperte A ou o gatilho direito para confirmar.',
      'Analógico esquerdo: andar · Y: pular · X: trocar a câmera.'
    ] : L;
    for (const l of controls) { y = this.wrap(24, y, '• ' + l, W - 50, 24, { fs: 17, b: false }) + 8; }
    if (this.player.desktop && !this.player.card && !this.player.sixAny) y = this.wrap(24, y, '• PC: H liga "patas no mouse" (ou segure o botão do meio): o mouse move as patas e a câmera fica parada. Encoste no chão, segure o clique e arraste o mouse para trás para se impulsionar, como no Gorilla Tag. Rodinha = alcance.', W - 50, 24, { fs: 17, b: false, c: '#9cf09c' }) + 8;
    if (!this.player.sixAny && !this.player.card) this.wrap(24, y + 6, 'As duas patas são bolinhas flutuantes: uma segue o controle e a outra espelha o movimento. O Oculus Go só rastreia a rotação do controle (3DoF), então tudo foi pensado para girar o pulso.', W - 50, 22, { fs: 15, b: false, c: '#bfe6ff' });
  },
  // ---------- social ----------
  _loadRooms() {
    if (!net.online) return;
    net.rooms().then((r) => { this.rooms = r; this.dirty = true; }).catch(() => {});
    maker.list().then((maps) => { this.publicMaps = maps; this.mapsUnavailable = false; this.dirty = true; })
      .catch(() => { this.mapsUnavailable = true; this.dirty = true; });
    G.refreshFriends();
  },
  p_social() {
    const subs = [['room', 'Salas'], ['players', 'Jogadores'], ['friends', 'Amigos'], ['party', 'Grupo'], ['chat', 'Chat']];
    subs.forEach((s, i) => this.btn(20 + i * 147, 62, 142, 36, s[1], () => { this.sub = s[0]; this.scroll = 0; this.msg = ''; }, { sel: this.sub === s[0], fs: 17, bg: '#2a2c4a' }));
    if (!net.online) { this.text(W / 2, 250, 'Offline — sem conexão com o servidor.', { a: 'center', c: '#ff9a8a' }); return; }
    if (!this['s_' + this.sub]) this.sub = 'room'; this['s_' + this.sub]();
  },
  _join(code, name, pub) { G.room = code; G.roomName = name; G.roomPublic = pub; store.set('room', { code, name, pub }); net.join(code, G.def.netKey || G.mapId, pub); G.pushMeta(); S.toast('Você entrou na sala ' + name, '#bfe6ff'); },
  async _joinPublicMap(id) {
    if (this.joiningMap || G.pending) return;
    this.joiningMap = true;
    try {
      const record = await maker.fetch(id, true);
      if (!record) { S.toast('Este mapa não está mais público.', '#ff9a8a'); this._loadRooms(); return; }
      if (G.pending) return;
      G.room = PUBLIC_MAP_ROOM.code; G.roomName = PUBLIC_MAP_ROOM.name; G.roomPublic = true;
      this.hide();
      maker.openRecord(G, record);
    } catch { S.toast('Não foi possível abrir o mapa público.', '#ff9a8a'); }
    finally { this.joiningMap = false; this.dirty = true; }
  },
  s_room() {
    this.text(20, 122, 'Sala atual: ' + G.roomName + '  [' + G.room + ']  ' + (G.roomPublic ? 'pública' : 'privada — compartilhe o código'), { fs: 17, c: '#9cf09c', max: W - 40 });
    this.btn(20, 142, 242, 36, 'Salas', () => { this.roomPublicMaps = false; this.scroll = 0; }, { sel: !this.roomPublicMaps, bg: '#33355a', fs: 17 });
    this.btn(270, 142, 250, 36, 'Mapas públicos', () => { this.roomPublicMaps = true; this.scroll = 0; this._loadRooms(); }, { sel: this.roomPublicMaps, bg: '#33355a', fs: 17 });
    if (this.roomPublicMaps) {
      const maps = this.publicMaps || [], mapCounts = net.publicMapCounts(), first = this.pager(maps.length, 5, 458);
      if (!maps.length) this.text(20, 206, this.mapsUnavailable ? 'Não foi possível carregar os mapas públicos.' : this.publicMaps ? 'Nenhum mapa público disponível.' : 'Carregando mapas públicos...', { c: '#c7bee7' });
      maps.slice(first, first + 5).forEach((m, i) => {
        const y = 188 + i * 49;
        const here = G.room === PUBLIC_MAP_ROOM.code && G.mapId === 'custom' && maker.id === m.id;
        this.btn(20, y, 500, 43, '', () => this._joinPublicMap(m.id), { off: here || this.joiningMap, sel: here, bg: '#33355a' });
        this.text(32, y + 13, m.name, { fs: 16, max: 465 });
        this.text(32, y + 31, m.author + ' · ' + (mapCounts[m.id] || 0) + ' online', { fs: 13, c: '#bfe6ff', max: 465 });
      });
    } else {
      const counts = net.roomCounts(), rooms = this.rooms || [], off = this.pager(rooms.length, 5, 458);
      if (!this.rooms) this.text(20, 206, 'Carregando salas...', { c: '#c7bee7' });
      rooms.slice(off, off + 5).forEach((r, i) => { const y = 188 + i * 49; this.btn(20, y, 500, 43, (r.permanent ? '★ ' : '') + r.name + '   —   ' + (counts[r.code] || 0) + ' online', () => this._join(r.code, r.name, true), { sel: r.code === G.room, off: r.code === G.room, bg: '#33355a', fs: 17 }); });
    }
    this.btn(540, 142, 208, 40, '+ Sala pública', () => this._create(true), { bg: '#3a9a5a', fs: 17 }); this.btn(540, 188, 208, 40, '+ Sala privada', () => this._create(false), { bg: '#3a9a5a', fs: 17 });
    this.btn(540, 234, 208, 40, '🔑 Entrar por código', () => this.keyboard('Código da sala', '', 5, (t) => { net.roomGet(t.toUpperCase()).then((r) => { if (r) this._join(r.code, r.name, r.is_public); else S.toast('Sala não encontrada', '#ff9a8a'); }).catch(() => S.toast('Erro ao buscar sala', '#ff9a8a')); }, 'social'), { bg: '#33355a', fs: 16 });
    this.btn(540, 280, 208, 40, '↻ Atualizar', () => this._loadRooms(), { bg: '#33355a', fs: 17 });
  },
  _create(pub) { this.keyboard('Nome da sala ' + (pub ? 'pública' : 'privada'), 'Sala de ' + S.name, 24, (t) => { net.rpc('rv_room_create', { p_name: t, p_public: pub }).then((r) => { this._join(r.code, r.name, r.is_public); if (!pub) S.toast('Código da sala privada: ' + r.code, '#ffd76a'); this._loadRooms(); }).catch(() => S.toast('Não foi possível criar a sala', '#ff9a8a')); }, 'social'); },
  s_players() {
    const list = Array.from(G.remotes.values()); this.text(20, 122, 'Jogadores reais neste mapa e sala: ' + (list.length + 1), { fs: 17, c: '#bfe6ff' }); const off = this.pager(list.length, 7, 458);
    if (!list.length) this.text(20, 170, 'Só você por aqui agora. Convide amigos com o código da sala!', { fs: 17, c: '#c7bee7', b: false });
    list.slice(off, off + 7).forEach((r, i) => { const y = 142 + i * 44, fr = G.friends.find((f) => f.id === r.id); this.text(24, y + 19, r.meta.name + '  (Nv ' + (r.meta.level || 1) + ')', { c: r.av.tagColor, max: 226 }); this.btn(254, y, 70, 36, '🏠', () => this._visit(r.id, r.meta.name), { bg: '#3a6a8a', fs: 16 });
      const mu = G.muted(r.id); this.btn(662, y, 86, 36, mu ? '🔈 Ouvir' : '🔇 Mudo', () => { const muted = G.toggleMute(r.id); S.toast(muted ? r.meta.name + ' silenciado' : r.meta.name + ' pode falar com você de novo', '#bfe6ff'); }, { bg: mu ? '#8a4a4a' : '#2a2c4a', fs: 13 });
      this.btn(330, y, 150, 36, fr ? (fr.status === 'accepted' ? '✔ Amigo' : fr.status === 'incoming' ? 'Aceitar amizade' : 'Pedido enviado') : '+ Amigo', () => { if (fr && fr.status === 'incoming') net.rpc('rv_friend_accept', { p_other: r.id }).then(() => { net.sendTo(r.id, { k: 'faccept' }); G.refreshFriends(); }); else if (r.meta.fc) net.rpc('rv_friend_add', { p_code: r.meta.fc }).then((x) => { if (x.ok) { net.sendTo(r.id, { k: x.status === 'accepted' ? 'faccept' : 'friend' }); S.toast(x.status === 'accepted' ? 'Agora vocês são amigos!' : 'Pedido de amizade enviado', '#9cf09c'); G.refreshFriends(); } }); }, { off: !!fr && fr.status !== 'incoming', bg: '#3a9a5a', fs: 16 });
      this.btn(620, y, 38, 36, '🚩', () => this._report(r.id, r.meta.name), { bg: '#8a3a3a', fs: 16 }); this.btn(486, y, 130, 36, '👥 Convidar', () => { if (!net.partyCode) this._newParty(); net.sendTo(r.id, { k: 'party', code: net.partyCode }); S.toast('Convite de grupo enviado', '#8fd0ff'); }, { bg: '#33355a', fs: 16 }); });
  },
  s_friends() {
    this.text(20, 122, 'Seu código de amigo: ' + net.friendCode, { fs: 18, c: '#ffd76a' }); this.btn(480, 104, 268, 36, '+ Adicionar por código', () => this.keyboard('Código do amigo', '', 6, (t) => { net.rpc('rv_friend_add', { p_code: t }).then((x) => { if (x.ok) { net.sendTo(x.id, { k: x.status === 'accepted' ? 'faccept' : 'friend' }); S.toast('Pedido enviado para ' + x.name, '#9cf09c'); G.refreshFriends(); } else S.toast('Código não encontrado', '#ff9a8a'); }).catch(() => S.toast('Erro ao adicionar', '#ff9a8a')); }, 'social'), { bg: '#3a9a5a', fs: 16 });
    const list = G.friends; const off = this.pager(list.length, 6, 458); if (!list.length) this.text(20, 180, 'Nenhum amigo ainda. Troque códigos ou adicione pela aba Jogadores.', { fs: 17, c: '#c7bee7', b: false });
    list.slice(off, off + 6).forEach((f, i) => { const y = 150 + i * 50, w = net.whereIs(f.id); this.text(24, y + 12, f.name + '  (Nv ' + f.level + ')', { c: f.status === 'accepted' ? '#9cf09c' : '#fff', max: 290 }); if (f.status === 'accepted') this.btn(318, y + 4, 56, 36, '🏠', () => this._visit(f.id, f.name), { bg: '#3a6a8a', fs: 16 }); this.text(24, y + 32, f.status === 'incoming' ? 'quer ser seu amigo' : f.status === 'outgoing' ? 'pedido pendente' : w ? '● online' + (w.r ? ' — ' + (MAPS[w.m] ? MAPS[w.m].name : '') : ' — sala privada') : '○ offline', { fs: 14, b: false, c: w ? '#9cf09c' : '#c7bee7' });
      if (f.status === 'incoming') this.btn(380, y + 4, 120, 36, 'Aceitar', () => net.rpc('rv_friend_accept', { p_other: f.id }).then(() => { net.sendTo(f.id, { k: 'faccept' }); G.refreshFriends(); }), { bg: '#3a9a5a', fs: 16 });
      else if (f.status === 'accepted' && w && w.r) this.btn(380, y + 4, 120, 36, 'Ir até lá', () => { this.hide(); this._join(w.r, 'Sala ' + w.r, true); if (w.m && w.m !== G.mapId) { this._goMap(w.m); } }, { bg: '#604abd', fs: 16 });
      if (f.status === 'accepted' && w) this.btn(510, y + 4, 110, 36, '✉ Msg', () => this.keyboard('Mensagem para ' + f.name, '', 60, (t) => { net.sendTo(f.id, { k: 'dm', x: t }); G._log('[para ' + f.name + ']', t); }, 'social'), { bg: '#33355a', fs: 16 });
      this.btn(630, y + 4, 118, 36, 'Remover', () => net.rpc('rv_friend_remove', { p_other: f.id }).then(() => G.refreshFriends()), { bg: '#8a4a4a', fs: 16 }); });
  },
  _newParty() { const c = Math.random().toString(36).slice(2, 7).toUpperCase(); net.joinParty(c); S.d.party = c; S.touch(); G.pushMeta(); },
  s_party() {
    if (G.invite) { this.text(20, 122, G.invite.name + ' convidou você para um grupo', { c: '#8fd0ff', fs: 18 }); this.btn(480, 104, 130, 36, 'Aceitar', () => { net.joinParty(G.invite.code); S.d.party = G.invite.code; S.touch(); G.invite = null; G.pushMeta(); }, { bg: '#3a9a5a', fs: 16 }); this.btn(618, 104, 130, 36, 'Recusar', () => { G.invite = null; }, { bg: '#8a4a4a', fs: 16 }); }
    if (!net.partyCode) { this.text(20, 170, 'Você não está em um grupo.', { c: '#c7bee7' }); this.btn(20, 200, 230, 44, '+ Criar grupo', () => this._newParty(), { bg: '#3a9a5a' }); this.btn(266, 200, 260, 44, '🔑 Entrar por código', () => this.keyboard('Código do grupo', '', 5, (t) => { net.joinParty(t); S.d.party = t.toUpperCase(); S.touch(); G.pushMeta(); }, 'social'), { bg: '#33355a' }); this.text(20, 280, 'Grupos têm chat próprio, nomes em azul e você vê onde cada membro está.', { fs: 16, b: false, c: '#bfe6ff' }); return; }
    this.text(20, 160, 'Grupo ' + net.partyCode + ' — ' + net.partyMembers.length + ' membro(s)', { c: '#8fd0ff' }); this.btn(588, 142, 160, 36, 'Sair do grupo', () => { net.leaveParty(); S.d.party = ''; S.touch(); G.pushMeta(); }, { bg: '#8a4a4a', fs: 16 });
    net.partyMembers.slice(0, 6).forEach((m, i) => { const y = 190 + i * 42; this.text(24, y + 18, (m.id === net.id ? '★ ' : '') + (m.n || 'Gato') + '  (Nv ' + (m.l || 1) + ')', { max: 300 }); this.text(340, y + 18, (MAPS[m.m] ? MAPS[m.m].name : '?') + ' — sala ' + (m.r || '?'), { fs: 15, b: false, c: '#bfe6ff', max: 250 }); if (m.id !== net.id && m.r) this.btn(608, y, 140, 36, 'Ir até lá', () => { this.hide(); net.roomGet(m.r).then((r) => { if (r) this._join(r.code, r.name, r.is_public); if (m.m && m.m !== G.mapId) { this._goMap(m.m); } }); }, { bg: '#604abd', fs: 16 }); });
    this.btn(20, 452, 300, 40, '💬 Falar no grupo', () => this.keyboard('Mensagem para o grupo', '', 60, (t) => { net.partySay(t); G._log('[grupo] ' + S.name, t); }, 'social'), { bg: '#33355a', fs: 17 });
  },
  s_chat() {
    const log = G.chatLog.slice(-6); if (!log.length) this.text(20, 130, 'Nenhuma mensagem ainda.', { c: '#c7bee7' });
    log.forEach((m, i) => { this.text(20, 122 + i * 24, m.who + ':', { fs: 16, c: '#ffd76a', max: 170 }); this.text(196, 122 + i * 24, m.text, { fs: 16, b: false, max: 550 }); });
    QUICK_CHAT.forEach((q, i) => this.btn(20 + (i % 4) * 184, 280 + Math.floor(i / 4) * 44, 178, 38, q, () => { G.say(q); }, { bg: '#33355a', fs: 16 }));
    this.btn(20, 420, 360, 44, '⌨ Escrever mensagem', () => this.keyboard('Mensagem para a sala', '', 60, (t) => G.say(t), 'social'), { bg: '#604abd' });
  },
  // ---------- Painel de admin ----------
  p_admin() {
    if (!admin.is) { this.page = 'map'; return; }
    const a = this.adm || (this.adm = { sub: 'hub', tgt: 'all', dur: 120, qty: 5, boss: false, ip: 0 }), mk = G.def.netKey || G.mapId;
    const done = (p) => p.then((e) => { this.msg = e || '✔ Enviado'; this.dirty = true; });
    [['hub','Central'],['auto','Kaitun'], ['msg', '📢 Mensagem'], ['spawn', '🎁 Spawnar'], ['fx', '✨ Efeitos'], ['ev', '🎉 Eventos'], ['pl', '👥 Jogadores'], ['rep', '🚩 Denúncias' + (admin.reports && admin.reports.length ? ' (' + admin.reports.length + ')' : '')], ['ban', '⛔ Banidos']].forEach((t, i) => this.btn(20 + i * 81, 62, 79, 36, t[1], () => { a.sub = t[0]; if(a.hub)a.hub.ask=null; this.scroll = 0; this.msg = ''; if (t[0] === 'rep') admin.loadReports(); if (t[0] === 'ban') admin.loadBans(); }, { sel: a.sub === t[0], bg: '#5a4510', fs: 13 }));
    const T = (y) => { this.text(20, y + 18, 'Alvo:', { fs: 16, c: '#ffd76a' }); [['me', '🙋 Só eu'], ['map', '🗺 Este mapa'], ['all', '🌍 Todo mundo']].forEach((o, i) => this.btn(80 + i * 140, y, 134, 36, o[1], () => { a.tgt = o[0]; }, { sel: a.tgt === o[0], bg: '#33355a', fs: 15 })); };
    const D = (y, x0) => { this.text(x0, y + 18, 'Duração:', { fs: 16, c: '#ffd76a' }); [[30, '30 s'], [120, '2 min'], [300, '5 min'], [600, '10 min']].forEach((o, i) => this.btn(x0 + 84 + i * 76, y, 72, 36, o[1], () => { a.dur = o[0]; }, { sel: a.dur === o[0], bg: '#33355a', fs: 15 })); };
    const target = () => (a.tgt === 'all' ? 'all' : 'map:' + mk);
    if(a.sub==='auto'){kaitunPanel(this,G);return;}
    if(a.sub==='hub'){central(this,G,a,mk);return;}
    if (a.sub === 'msg') {
      this.text(20, 120, 'Mensagem global: aparece em faixa dourada no topo da visão de todos os jogadores online.', { fs: 15, b: false, c: '#dde', max: W - 40 });
      this.btn(20, 140, 360, 50, '⌨ Escrever mensagem global', () => this.keyboard('Mensagem global', '', 80, (t) => done(admin.send('msg', 'all', { text: t })), 'admin'), { bg: '#8a6a10', fs: 18 });
      this.btn(388, 140, 360, 50, '⌨ Mensagem só para este mapa', () => this.keyboard('Mensagem para o mapa', '', 80, (t) => done(admin.send('msg', 'map:' + mk, { text: t })), 'admin'), { bg: '#33355a', fs: 16 });
      ['Bem-vindos à Beta do RoleVRGO! 🐱', 'Evento começando em 2 minutos!', 'Servidor vai reiniciar em 5 minutos.', 'Obrigado por testar! Relatem bugs 💛', 'Festa na Vila agora! 🎉', 'Respeitem os outros jogadores, por favor.'].forEach((m, i) => this.btn(20 + (i % 2) * 368, 206 + Math.floor(i / 2) * 48, 360, 42, m, () => done(admin.send('msg', 'all', { text: m })), { bg: '#2a2c4a', fs: 14 }));
    } else if (a.sub === 'spawn') {
      this.text(20, 118, 'Itens (cai do céu perto de você para todos do mapa, ou direto na sua bolsa):', { fs: 14, b: false, c: '#dde', max: W - 40 });
      const ids = Object.keys(ITEMS).filter((k) => ITEMS[k].k !== 'quest'), per = 12, pages = Math.ceil(ids.length / per); a.ip = clamp(a.ip, 0, pages - 1);
      ids.slice(a.ip * per, a.ip * per + per).forEach((id, i) => this.btn(20 + (i % 6) * 104, 130 + Math.floor(i / 6) * 40, 100, 36, ITEMS[id].n, () => { a.item = id; }, { sel: a.item === id, bg: '#33355a', fs: 12, fg: RARITY[ITEMS[id].r].c }));
      this.btn(648, 130, 50, 36, '◀', () => { a.ip--; }, { off: a.ip <= 0, bg: '#2a2c4a' }); this.btn(698, 130, 50, 36, '▶', () => { a.ip++; }, { off: a.ip >= pages - 1, bg: '#2a2c4a' }); this.text(698, 186, (a.ip + 1) + '/' + pages, { a: 'center', fs: 14 });
      [1, 5, 20].forEach((q, i) => this.btn(20 + i * 70, 214, 64, 36, 'x' + q, () => { a.qty = q; }, { sel: a.qty === q, bg: '#2a2c4a', fs: 15 }));
      const P = this.player, it = a.item;
      this.btn(236, 214, 170, 36, '🎒 Para mim', () => { if (!it) { this.msg = 'Escolha um item'; return; } S.addItem(it, a.qty); }, { off: !it, bg: '#3a9a5a', fs: 15 });
      this.btn(412, 214, 336, 36, '🌧 Chuva aqui (todos do mapa)', () => { if (!it) { this.msg = 'Escolha um item'; return; } done(admin.send('drop', 'map:' + mk, { item: it, n: a.qty, x: P.pos.x, y: P.pos.y, z: P.pos.z })); }, { off: !it, bg: '#8a6a10', fs: 15 });
      this.btn(20, 258, 240, 36, '💰 Chuva de 20 moedas', () => done(admin.send('drop', 'map:' + mk, { coins: 10, n: 20, x: P.pos.x, y: P.pos.y, z: P.pos.z })), { bg: '#8a6a10', fs: 15 });
      this.btn(268, 258, 220, 36, '💰 +1000 para mim', () => { S.addCoins(1000); }, { bg: '#3a9a5a', fs: 15 }); this.btn(496, 258, 252, 36, '⭐ +1 nível para mim', () => { S.addXp(S.xpNeed() - S.d.xp); }, { bg: '#3a9a5a', fs: 15 });
      this.text(20, 318, 'Bichos (aparecem perto de você, para todos do mapa):', { fs: 14, b: false, c: '#dde' });
      Object.keys(ENEMIES).forEach((k, i) => this.btn(20 + i * 80, 330, 76, 40, (a.boss ? '👑 ' : '') + (a.boss ? BOSS_NAMES[k] : ENEMIES[k].n), () => done(admin.send('spawn', 'map:' + mk, { type: k, boss: a.boss, n: a.boss ? 1 : Math.min(8, a.qty), x: P.pos.x - Math.sin(P.headYaw) * 6, z: P.pos.z - Math.cos(P.headYaw) * 6 })), { bg: '#6a3a8a', fs: 13 }));
      this.btn(500, 330, 248, 40, a.boss ? '👑 Chefes: SIM' : '👑 Chefes: NÃO', () => { a.boss = !a.boss; }, { bg: a.boss ? '#8a6a10' : '#33355a', fs: 15 });
      this.text(20, 392, 'Quantidade de bichos = quantidade escolhida acima (máx. 8). Chefe = 1 por vez.', { fs: 13, b: false, c: '#c7bee7' });
    } else if (a.sub === 'fx') {
      T(108); D(152, 20);
      EFFECTS.forEach((e, i) => this.btn(20 + (i % 3) * 245, 200 + Math.floor(i / 3) * 46, 239, 40, e[1], () => { if (a.tgt === 'me') { admin.selfEffect(e[0], a.dur); if (e[0] === 'heal') emit('adminHeal'); if (e[0] === 'confetti') emit('confetti'); } else done(admin.send('effect', target(), { fx: e[0] }, a.dur)); }, { bg: '#604abd', fs: 15 }));
      this.text(20, 400, 'Voar: gatilho/WASD movem, Espaço sobe, C desce. Os efeitos somem sozinhos no fim da duração.', { fs: 13, b: false, c: '#c7bee7', max: W - 40 });
      this.btn(20, 418, 240, 36, '⏹ Tirar efeitos de mim', () => { admin.effects = {}; }, { bg: '#8a4a4a', fs: 15 });
    } else if (a.sub === 'ev') {
      D(108, 20); this.text(420, 126, 'Eventos valem para todos, em todos os mapas.', { fs: 13, b: false, c: '#c7bee7' });
      EVENTS_ADM.forEach((e, i) => { const y = 152 + Math.floor(i / 2) * 64, x = 20 + (i % 2) * 368, on = admin.eventOn(e[0]); this.btn(x, y, 360, 58, '', () => done(admin.send('event', 'all', { ev: e[0] }, a.dur)), { bg: on ? '#8a6a10' : '#604abd', sel: on }); this.text(x + 14, y + 20, e[1] + (on ? '  (ativo)' : ''), { fs: 18 }); this.text(x + 14, y + 42, e[2], { fs: 13, b: false, c: '#dfe6ff', max: 330 }); });
      this.btn(20, 412, 360, 40, '⏹ Encerrar evento e efeitos de todos', () => done(admin.send('stop', 'all', {}, 1)), { bg: '#8a4a4a', fs: 15 });
    } else if (a.sub === 'pl') {
      const list = Array.from(G.remotes.values()); this.text(20, 118, 'Neste mapa (' + list.length + '):', { fs: 15, c: '#ffd76a' }); const P = this.player;
      list.slice(0, 5).forEach((r, i) => { const y = 132 + i * 44; this.text(24, y + 18, r.meta.name + ' (Nv ' + (r.meta.level || 1) + ')', { fs: 14, max: 120 });
        this.btn(146, y, 76, 36, '⛔ Banir', () => this._ban(r.id, r.meta.name), { bg: '#b04050', fs: 13 }); this.btn(228, y, 96, 36, '➡ Ir até', () => { const p = r.av.root.position; P.teleport(p.x + 1, p.y + 0.2, p.z + 1); this.hide(); }, { bg: '#33355a', fs: 14 });
        this.btn(330, y, 104, 36, '⬅ Puxar', () => done(admin.send('tp', 'p:' + r.id, { map: mk, x: P.pos.x + 1, y: P.pos.y, z: P.pos.z + 1 })), { bg: '#33355a', fs: 14 });
        this.btn(440, y, 104, 36, '🎁 +100', () => done(admin.send('give', 'p:' + r.id, { coins: 100 })), { bg: '#3a9a5a', fs: 14 });
        this.btn(550, y, 96, 36, '❤ Curar', () => done(admin.send('effect', 'p:' + r.id, { fx: 'heal' })), { bg: '#3a9a5a', fs: 14 });
        this.btn(652, y, 96, 36, '🚪 Vila', () => done(admin.send('kick', 'p:' + r.id, {})), { bg: '#8a4a4a', fs: 14 }); });
      const lob = Object.keys(net.lobbyState).filter((k) => k !== net.id).map((k) => Object.assign({ id: k }, net.lobbyState[k][0])); this.text(20, 368, 'Online em outros lugares (' + lob.length + '):', { fs: 15, c: '#ffd76a' });
      lob.slice(0, 2).forEach((p, i) => { const y = 380 + i * 40; this.text(24, y + 16, (p.n || 'Gato') + ' — ' + (MAPS[p.m] ? MAPS[p.m].name : p.m || '?'), { fs: 14, max: 380 }); if (p.m) this.btn(420, y, 150, 34, '➡ Ir para o mapa', () => { this.hide(); this._goMap(p.m); }, { bg: '#33355a', fs: 13 }); this.btn(672, y, 76, 34, '⛔ Banir', () => this._ban(p.id, p.n || 'Gato'), { bg: '#b04050', fs: 13 }); this.btn(578, y, 90, 34, '⬅ Puxar', () => done(admin.send('tp', 'p:' + p.id, { map: mk, x: P.pos.x + 1, y: P.pos.y, z: P.pos.z + 1 })), { bg: '#33355a', fs: 13 }); });
      this.text(20, 470, '"Vila" e "Puxar" dependem do jogo do jogador obedecer. O ⛔ Banir vale no servidor.', { fs: 12, b: false, c: '#c7bee7', max: W - 40 });
    } else if (a.sub === 'rep') {
      const L = admin.reports; if (!L) { this.text(20, 140, 'Carregando denúncias…', { c: '#bfe6ff' }); if (!this._repAsk) { this._repAsk = 1; admin.loadReports(); } return; } this._repAsk = 0;
      this.btn(600, 104, 148, 32, '↻ Atualizar', () => admin.loadReports(), { bg: '#33355a', fs: 14 }); this.text(20, 120, L.length ? L.length + ' denúncia(s) aberta(s)' : 'Nenhuma denúncia aberta. 🎉', { fs: 16, c: '#ffd76a' });
      const off = this.pager(L.length, 4, 470); L.slice(off, off + 4).forEach((r, i) => { const y = 142 + i * 80, gg = this.g; gg.fillStyle = 'rgba(255,255,255,0.06)'; roundRect(gg, 20, y, W - 40, 74, 10); gg.fill();
        const why = { ofensa: 'Xingamento', assedio: 'Assédio', trapaca: 'Trapaça', nome: 'Nome impróprio', spam: 'Spam', outro: 'Outro' }[r.reason] || r.reason;
        this.text(32, y + 16, '🚩 ' + r.target_name + (r.n > 1 ? '  (' + r.n + ' denúncias)' : '') + '  —  ' + why, { fs: 16, c: '#ff9a8a', max: 470 }); this.text(32, y + 38, 'por ' + r.reporter_name + (r.details ? ': ' + r.details : ''), { fs: 13, b: false, max: 470 });
        this.text(32, y + 58, (r.chat && r.chat.length ? '💬 "' + r.chat.slice(-2).join('" "') + '"' : 'sem mensagens no chat'), { fs: 12, b: false, c: '#bfe6ff', max: 470 });
        this.btn(512, y + 8, 116, 58, '⛔ Banir', () => this._ban(r.target, r.target_name), { bg: '#b04050', fs: 15 }); this.btn(634, y + 8, 106, 58, '✔ Resolvida', () => admin.closeReport(r.id), { bg: '#3a9a5a', fs: 14 }); });
    } else if (a.sub === 'ban') {
      const L = admin.bans; if (!L) { this.text(20, 140, 'Carregando…', { c: '#bfe6ff' }); if (!this._banAsk) { this._banAsk = 1; admin.loadBans(); } return; } this._banAsk = 0;
      this.text(20, 120, L.length ? L.length + ' jogador(es) banido(s)' : 'Ninguém banido agora.', { fs: 16, c: '#ffd76a' });
      const off = this.pager(L.length, 6, 470); L.slice(off, off + 6).forEach((b, i) => { const y = 140 + i * 52; this.text(24, y + 14, '⛔ ' + b.name + '  —  ' + (b.reason || 'sem motivo'), { fs: 15, max: 520 }); this.text(24, y + 36, (b.until ? 'até ' + new Date(b.until).toLocaleString() : 'permanente') + ' · por ' + b.by_name, { fs: 12, b: false, c: '#c7bee7', max: 520 });
        this.btn(600, y + 4, 148, 40, '✅ Desbanir', () => admin.unban(b.id).then((e) => S.toast(e || '✅ ' + b.name + ' desbanido', e ? '#ff9a8a' : '#9cf09c')), { bg: '#3a9a5a', fs: 15 }); });
    }
  },
  // ---------- Criador de Mapas ----------
  _report(id, name) { this.rep = { id, name, reason: '' }; this.show('report'); },
  p_report() {
    const R = this.rep || {}; this.text(20, 34, '🚩 Denunciar ' + (R.name || ''), { fs: 24, c: '#ff9a8a' }); this.text(20, 72, 'Escolha o motivo. A denúncia vai para o admin com as últimas mensagens desse jogador.', { fs: 15, b: false, c: '#dfe6ff', max: W - 40 });
    const reasons = [['ofensa', '🤬 Xingamento ou ofensa'], ['assedio', '😠 Assédio ou bullying'], ['trapaca', '🎮 Trapaça ou hack'], ['nome', '🏷 Nome ou visual impróprio'], ['spam', '📢 Spam'], ['outro', '❓ Outro motivo']];
    reasons.forEach((x, i) => this.btn(20 + (i % 2) * 368, 100 + Math.floor(i / 2) * 64, 360, 56, x[1], () => { R.reason = x[0]; }, { sel: R.reason === x[0], bg: '#4a4a6a', fs: 18 }));
    this.btn(20, 310, 360, 50, R.details ? '✏ Detalhes: ' + R.details : '✏ Escrever detalhes (opcional)', () => this.keyboard('Detalhes da denúncia', R.details || '', 120, (t) => { R.details = t; this.show('report'); }, 'report'), { bg: '#33355a', fs: 15 });
    this.btn(388, 310, 360, 50, '🚩 Enviar denúncia', () => { if (!R.reason) { this.msg = 'Escolha um motivo'; return; } const chat = G.chatLog.filter((m) => m.who === R.name).slice(-6).map((m) => String(m.text).slice(0, 80));
      admin.report(R.id, R.reason, R.details || '', G.def.netKey || G.mapId, chat).then((e) => { S.toast(e || '🚩 Denúncia enviada. Obrigado por ajudar!', e ? '#ff9a8a' : '#9cf09c'); }); this.show('social'); }, { off: !R.reason, bg: '#b04050', fs: 18 });
    this.text(20, 392, 'Se alguém te incomodar, você também pode silenciar (🔇) em Social > Jogadores.', { fs: 14, b: false, c: '#c7bee7', max: W - 40 });
    this.btn(20, 440, 200, 44, '◀ Voltar', () => this.show('social'), { bg: '#33355a' });
  },
  _ban(id, name) { this.banT = { id, name, mins: 1440, reason: 'Xingamento' }; this.show('banpick'); },
  p_banpick() {
    const B = this.banT || {}; this.text(20, 34, '⛔ Banir ' + (B.name || ''), { fs: 24, c: '#ff9a8a' });
    this.text(20, 74, 'Motivo:', { fs: 16, c: '#ffd76a' }); ['Xingamento', 'Assédio', 'Trapaça', 'Nome impróprio', 'Spam', 'Outro'].forEach((r, i) => this.btn(20 + (i % 3) * 245, 88 + Math.floor(i / 3) * 50, 238, 42, r, () => { B.reason = r; }, { sel: B.reason === r, bg: '#4a4a6a', fs: 16 }));
    this.text(20, 210, 'Duração:', { fs: 16, c: '#ffd76a' }); [[60, '1 hora'], [1440, '1 dia'], [10080, '7 dias'], [0, 'Permanente']].forEach((d, i) => this.btn(20 + i * 184, 224, 178, 46, d[1], () => { B.mins = d[0]; }, { sel: B.mins === d[0], bg: '#4a4a6a', fs: 17 }));
    this.wrap(20, 296, 'O banimento vale no servidor: a pessoa não consegue entrar, salvar nem aparecer para os outros até o prazo acabar.', W - 40, 20, { fs: 14, b: false, c: '#dfe6ff' });
    this.btn(20, 360, 360, 56, '⛔ Confirmar banimento', () => { admin.ban(B.id, B.mins, B.reason).then((e) => S.toast(e || '⛔ ' + B.name + ' foi banido', e ? '#ff9a8a' : '#ffd76a')); this.show('admin'); }, { bg: '#b04050', fs: 19 });
    this.btn(388, 360, 360, 56, '◀ Cancelar', () => this.show('admin'), { bg: '#33355a', fs: 18 });
  },
  _visit(id, name) { this.hide(); home.visit(G, id, name).then((e) => { if (e) S.toast(e, '#ff9a8a'); }).catch(() => S.toast('Não foi possível abrir a casa', '#ff9a8a')); },
  _goMap(m) { if (!m) return; if (m.indexOf('h_') === 0) { this._visit(m.slice(2)); return; } if (m.indexOf('c_') === 0) { maker.play(G, m.slice(2), false).then((e) => { if (e) S.toast(e, '#ff9a8a'); }).catch(() => S.toast('Não foi possível abrir o mapa', '#ff9a8a')); return; } if (!MAPS[m]) return; if (S.d.maps.indexOf(m) < 0) S.d.maps.push(m); G.travel(m); },
  _mkLoad() { const k = this.mk || (this.mk = { sub: maker.playing && maker.mine ? 'ed' : 'com', sort: 'new', list: null, mine: null, err: '' }); if (!net.online) { k.err = 'Offline: só o rascunho local está disponível.'; return; }
    maker.list(k.sort).then((l) => { k.list = l; k.err = ''; this.dirty = true; }).catch(() => { k.err = 'Comunidade indisponível: o banco ainda não tem as tabelas de mapas (rode supabase/maps.sql).'; k.list = []; this.dirty = true; }); maker.listMine().then((l) => { k.mine = l; this.dirty = true; }).catch(() => { k.mine = []; }); },
  _mkOpen(id, edit) { this.msg = 'Carregando mapa...'; maker.play(G, id, edit).then((e) => { if (e) { this.msg = e; this.dirty = true; } else { this.hide(); if (edit) S.toast('Modo edição: aponte e aperte o gatilho para colocar. Menu > Criar para opções.', '#9cf09c'); else S.toast('Mapa da comunidade: sem recompensas permanentes aqui.', '#bfe6ff'); } }).catch(() => { this.msg = 'Erro ao abrir o mapa'; this.dirty = true; }); },
  p_maker() {
    const k = this.mk || (this._mkLoad(), this.mk), inEd = maker.playing && G.mapId === 'custom';
    [['com', '🌍 Comunidade'], ['mine', '📁 Meus mapas'], ['ed', '🛠 Editor']].forEach((t, i) => this.btn(20 + i * 246, 62, 240, 36, t[1], () => { k.sub = t[0]; this.scroll = 0; this.msg = ''; if (t[0] !== 'ed') this._mkLoad(); }, { sel: k.sub === t[0], bg: '#2a2c4a', fs: 17, off: t[0] === 'ed' && !inEd }));
    if (k.sub === 'ed' && !inEd) k.sub = 'mine';
    if (k.sub === 'com') {
      this.btn(20, 106, 200, 34, k.sort === 'new' ? 'Ordem: mais novos' : 'Ordem: populares', () => { k.sort = k.sort === 'new' ? 'top' : 'new'; k.list = null; this._mkLoad(); }, { bg: '#33355a', fs: 15 });
      this.btn(228, 106, 220, 34, '🔑 Abrir por código', () => this.keyboard('Código do mapa', '', 6, (t) => this._mkOpen(t.toUpperCase(), false), 'maker'), { bg: '#33355a', fs: 15 });
      if (k.err) this.wrap(20, 170, k.err, W - 40, 22, { fs: 16, c: '#ff9a8a', b: false }); else if (!k.list) this.text(20, 170, 'Carregando...', { c: '#c7bee7' }); else if (!k.list.length) this.text(20, 170, 'Nenhum mapa publicado ainda. Seja o primeiro: Meus mapas > Novo mapa.', { fs: 16, c: '#c7bee7', b: false });
      const L = k.list || [], off = this.pager(L.length, 6, 458);
      L.slice(off, off + 6).forEach((m, i) => { const y = 148 + i * 51, g = this.g; g.fillStyle = 'rgba(255,255,255,0.06)'; roundRect(g, 20, y, W - 40, 46, 8); g.fill(); this.text(32, y + 14, m.name, { fs: 17, max: 380 }); this.text(32, y + 34, 'por ' + m.author + '  ·  ▶ ' + m.plays + '  ·  ♥ ' + m.likes + '  ·  ' + m.objects + ' objetos  ·  código ' + m.id, { fs: 13, b: false, c: '#bfe6ff', max: 470 });
        this.btn(W - 250, y + 5, 130, 36, '▶ Jogar', () => this._mkOpen(m.id, false), { bg: '#3a9a5a', fs: 16 }); this.btn(W - 112, y + 5, 82, 36, '♥', () => { maker.like(m.id).then((r) => { m.likes = r.likes; this.dirty = true; }).catch(() => {}); }, { bg: '#b04070', fs: 18 }); });
    } else if (k.sub === 'mine') {
      this.btn(20, 106, 200, 36, '＋ Novo mapa', () => this.keyboard('Nome do mapa', 'Mapa de ' + S.name, 28, (t) => { maker.open(G, maker.blank(t), null, true, true); this.hide(); S.toast('Modo edição: aponte e aperte o gatilho para colocar. Menu > Criar para opções.', '#9cf09c'); }, 'maker'), { bg: '#3a9a5a', fs: 17 });
      const d = maker.draft(); if (d && d.map) this.btn(228, 106, 300, 36, '✎ Continuar rascunho: ' + d.map.name, () => { maker.open(G, d.map, d.id, true, true); this.hide(); }, { bg: '#604abd', fs: 15 });
      const L = k.mine || [], off = this.pager(L.length, 6, 458); if (net.online && !L.length) this.text(20, 180, k.err || 'Você ainda não salvou nenhum mapa no servidor.', { fs: 16, c: '#c7bee7', b: false, max: W - 40 });
      L.slice(off, off + 6).forEach((m, i) => { const y = 150 + i * 51, g = this.g; g.fillStyle = 'rgba(255,255,255,0.06)'; roundRect(g, 20, y, W - 40, 46, 8); g.fill(); this.text(32, y + 14, m.name, { fs: 17, max: 330 }); this.text(32, y + 34, (m.is_public ? '🌍 publicado' : '🔒 privado') + '  ·  código ' + m.id + '  ·  ▶ ' + m.plays + '  ♥ ' + m.likes + '  ·  ' + m.objects + ' objetos', { fs: 13, b: false, c: '#bfe6ff', max: 400 });
        this.btn(W - 330, y + 5, 96, 36, '✎ Editar', () => this._mkOpen(m.id, true), { bg: '#604abd', fs: 15 }); this.btn(W - 228, y + 5, 96, 36, '▶ Jogar', () => this._mkOpen(m.id, false), { bg: '#3a9a5a', fs: 15 }); this.btn(W - 126, y + 5, 96, 36, 'Excluir', () => { maker.remove(m.id).then(() => this._mkLoad()).catch(() => {}); }, { bg: '#8a4a4a', fs: 15 }); });
    } else {
      if (!maker.map) { k.sub = 'mine'; this.dirty = true; return; }
      const m = maker.map, b = maker.brush, can = maker.mine, set = (fn) => () => { fn(); maker.rebuild(); }, cyc = (v, n) => (v + 1) % n;
      this.text(20, 116, m.name + (maker.id ? '  [' + maker.id + ']' : '  [rascunho]') + '  ·  ' + m.objs.length + '/700 objetos  ·  ' + Math.round(JSON.stringify(m).length / 1024) + ' KB' + (can ? '' : '  ·  (somente jogar: mapa de outro autor)'), { fs: 15, c: '#bfe6ff', max: W - 40 });
      if (can) {
        const R = (i, j, label, cb, o) => this.btn(20 + i * 183, 132 + j * 44, 178, 38, label, cb, Object.assign({ bg: '#33355a', fs: 14 }, o || {}));
        R(0, 0, '✏ Nome', () => this.keyboard('Nome do mapa', m.name, 28, (t) => { m.name = t; maker.rebuild(); }, 'maker')); R(1, 0, 'Tamanho: ' + m.size + ' m', set(() => { m.size = m.size >= 200 ? 60 : m.size + 20; })); R(2, 0, 'Céu: ' + SKIES[m.sky].n, set(() => { m.sky = cyc(m.sky, SKIES.length); })); R(3, 0, 'Chão: ' + GROUNDS[m.ground][0], set(() => { m.ground = cyc(m.ground, GROUNDS.length); }));
        R(0, 1, 'Água: ' + (m.water ? m.water + ' m' : 'não'), set(() => { m.water = m.water >= 6 ? 0 : m.water + 1; })); R(1, 1, 'Relevo: ' + ['plano', 'suave', 'médio', 'forte'][m.hills], set(() => { m.hills = cyc(m.hills, 4); })); R(2, 1, 'Música: ' + (MAPS[MOODS[m.mood]] ? MAPS[MOODS[m.mood]].name : MOODS[m.mood]), set(() => { m.mood = cyc(m.mood, MOODS.length); })); R(3, 1, 'Partículas: ' + (AMBS[m.amb] || 'nenhuma'), set(() => { m.amb = cyc(m.amb, AMBS.length); }));
        R(0, 2, maker.tool === 'erase' ? '🧽 Ferramenta: APAGAR' : '🖌 Ferramenta: COLOCAR', () => { maker.tool = maker.tool === 'erase' ? 'place' : 'erase'; }, { bg: maker.tool === 'erase' ? '#b04050' : '#3a9a5a' }); R(1, 2, '↶ Desfazer (' + maker.undo.length + ')', () => maker.undoLast(), { off: !maker.undo.length }); R(2, 2, 'Grade: ' + (b.grid ? 'sim' : 'não'), () => { b.grid = !b.grid; }); R(3, 2, 'Colisão: ' + (b.col ? 'sim' : 'não'), () => { b.col = !b.col; });
        const A = (i, label, cb) => this.btn(20 + i * 91.5, 264, 87, 38, label, cb, { bg: '#2a2c4a', fs: 14 });
        A(0, '⟲ Girar', () => { b.ry -= Math.PI / 12; }); A(1, 'Girar ⟳', () => { b.ry += Math.PI / 12; }); A(2, 'Menor', () => { b.s = Math.max(0.2, b.s / 1.2); }); A(3, 'Maior', () => { b.s = Math.min(6, b.s * 1.2); }); A(4, 'Descer', () => { b.dy -= 0.25; }); A(5, 'Subir', () => { b.dy += 0.25; });
        this.btn(20 + 6 * 91.5, 264, 179, 38, 'Cor', () => { b.color = cyc(b.color, COLORS.length); }, { bg: '#' + ('00000' + COLORS[b.color].toString(16)).slice(-6), fg: b.color < 3 || b.color === 14 ? '#222' : '#fff', fs: 14 });
        this.text(20, 318, 'Pincel: ' + b.key + '  ·  escala ' + b.s.toFixed(2) + '  ·  giro ' + Math.round(b.ry * 57.3) + '°  ·  altura ' + b.dy.toFixed(2), { fs: 14, c: '#9cf09c', max: W - 40 });
        this.btn(20, 334, 360, 46, '🎨 Escolher objeto', () => { this.page = 'mk_pal'; this.scroll = 0; }, { bg: '#604abd', fs: 19 }); this.btn(388, 334, 360, 46, '📁 Importar meu asset (.glb / imagem)', () => { if (G.renderer.xr.isPresenting) { this.msg = 'Saia do VR para escolher um arquivo'; return; } const f = document.getElementById('file'); if (f) f.click(); }, { bg: '#a05cc8', fs: 15 });
        this.btn(20, 392, 178, 44, maker.editing ? '▶ Testar' : '✎ Voltar a editar', () => { maker.setEditing(!maker.editing); this.hide(); }, { bg: '#e8a030', fs: 16 }); this.btn(203, 392, 178, 44, '💾 Salvar (privado)', () => { this.msg = 'Salvando...'; maker.save(false).then((r) => { this.msg = r; this.dirty = true; }); }, { bg: '#33355a', fs: 15 });
        this.btn(386, 392, 178, 44, '🌍 Publicar', () => { this.msg = 'Publicando...'; maker.save(true).then((r) => { this.msg = r; this.dirty = true; }); }, { bg: '#3a9a5a', fs: 16 });
      }
      this.btn(570, 392, 178, 44, '🚪 Sair do mapa', () => { this.hide(); G.travel('village'); }, { bg: '#8a4a4a', fs: 16 });
      this.text(20, 452, 'PC: Z/X girar · -/= escala · PgUp/PgDn altura · G grade · Del apagar · U desfazer. Mapas criados não dão XP/moedas/itens.', { fs: 13, c: '#c7bee7', b: false, max: W - 40 });
    }
  },
  p_mk_pal() {
    const cat = maker.catalog(), k = this.mk; k.cat = k.cat || 'Formas'; this.text(20, 34, '🎨 Escolher objeto', { fs: 22, c: '#ffd76a' });
    CAT_ORDER.forEach((c, i) => this.btn(20 + i * 104, 62, 100, 36, c, () => { k.cat = c; this.scroll = 0; }, { sel: k.cat === c, bg: '#2a2c4a', fs: 13 }));
    const L = k.cat === 'Meus assets' ? maker.myAssets() : cat[k.cat], off = this.pager(L.length, 24, 462);
    if (!L.length) this.text(20, 140, 'Nenhum asset importado. Use "Importar meu asset" no Editor (.glb até 20 mil vértices, ou imagem).', { fs: 15, c: '#c7bee7', b: false, max: W - 40 });
    L.slice(off, off + 24).forEach((it, i) => this.btn(20 + (i % 4) * 183, 108 + Math.floor(i / 4) * 58, 178, 52, it[1], () => { maker.setBrush(it[0]); this.hide(); S.toast('Pincel: ' + it[1], '#9cf09c'); }, { sel: maker.brush.key === it[0], bg: '#33355a', fs: 14 }));
  },
  // ---------- NPC: diálogo, loja, profissão ----------
  p_dialog() {
    const n = this.npc; if (!n) return; this.text(20, 34, n.name, { fs: 26, c: '#ffe9a8' }); this.text(20, 62, n.role + ' — NPC', { fs: 16, c: '#c7bee7', b: false });
    const g = this.g; g.fillStyle = 'rgba(255,255,255,0.08)'; roundRect(g, 20, 82, W - 40, 98, 12); g.fill(); this.wrap(34, 104, '“' + n.lines[this.line % n.lines.length] + '”', W - 70, 24, { fs: 18, b: false });
    this.btn(W - 190, 186, 170, 34, 'Próxima fala ▶', () => { this.line++; play('book', 0.5); }, { bg: '#33355a', fs: 15 });
    let y = 232;
    for (const id of n.quests || []) { const q = QUESTS[id], st = S.questState(id); if (st === 'locked') continue; if (y > 380) break;
      const pr = S.questProgress(id); g.fillStyle = 'rgba(255,255,255,0.06)'; roundRect(g, 20, y, W - 40, 56, 10); g.fill();
      this.text(32, y + 16, (st === 'done' ? '✔ ' : st === 'ready' ? '❓ ' : st === 'open' ? '❗ ' : '… ') + q.title + (st === 'active' || st === 'ready' ? '  (' + pr + '/' + q.goal.n + ')' : ''), { fs: 17, c: st === 'done' ? '#9cf09c' : '#ffd76a' }); this.text(32, y + 39, q.desc + '  → ' + q.xp + ' XP, ' + q.coins + ' 💰', { fs: 14, b: false, max: 540 });
      if (st === 'open') this.btn(W - 170, y + 9, 140, 38, 'Aceitar', () => { S.accept(id); G._npcMarks(); }, { bg: '#3a9a5a', fs: 17 }); else if (st === 'ready') this.btn(W - 170, y + 9, 140, 38, 'Entregar', () => { S.complete(id); G._npcMarks(); emit('saveNow'); }, { bg: '#e8a030', fs: 17 });
      y += 62; }
    let x = 20; if (n.shop === 'smith') { this.btn(W - 340, 440, 160, 50, '🔨 Forja', () => { this.page = 'q_craft'; this.scroll = 0; }, { bg: '#b07020' }); }
    if (n.shop) { this.btn(x, 440, 200, 50, '🛒 Loja', () => { this.page = 'shop'; this.shopSell = false; this.scroll = 0; }, { bg: '#604abd' }); x += 214; }
    if (n.prof) { this.btn(x, 440, 240, 50, '🎓 Escolher profissão', () => { this.page = 'prof'; }, { bg: '#604abd' }); x += 254; }
    if (n.spar) this.text(20, 250, 'Acerte o Mestre dentro do ringue para iniciar o treino. Ele avisa (pisca) antes de atacar: bloqueie ou esquive!', { fs: 15, b: false, max: W - 40 });
    this.btn(W - 170, 440, 150, 50, 'Tchau!', () => this.hide(), { bg: '#33355a' });
  },
  p_shop() {
    const n = this.npc; this.text(20, 34, '🛒 ' + n.name + ' — ' + n.role, { fs: 22, c: '#ffe9a8' }); this.text(W - 80, 80, '💰 ' + S.d.coins, { a: 'right', c: '#ffd76a', fs: 22 });
    this.btn(20, 62, 150, 38, 'Comprar', () => { this.shopSell = false; this.scroll = 0; }, { sel: !this.shopSell, bg: '#33355a' }); this.btn(178, 62, 150, 38, 'Vender', () => { this.shopSell = true; this.scroll = 0; }, { sel: this.shopSell, bg: '#33355a' });
    if (!this.shopSell) {
      SHOPS[n.shop].forEach((o, i) => { const y = 112 + i * 52, inf = S.offerInfo(o); const g = this.g; g.fillStyle = 'rgba(255,255,255,0.06)'; roundRect(g, 20, y, W - 40, 46, 8); g.fill(); this.text(34, y + 23, inf.name, { max: 420 }); this.btn(W - 250, y + 5, 220, 36, inf.owned ? '✔ Você já tem' : inf.locked ? '🔒 Compre o anterior' : 'Comprar — ' + inf.price + ' 💰', () => { this.msg = S.buy(o) || 'Comprado!'; if (o.k === 'hat') emit('saveNow'); }, { off: inf.owned || inf.locked || S.d.coins < inf.price, bg: '#3a9a5a', fs: 16 }); });
    } else {
      const ids = Object.keys(S.d.inv).filter((id) => ITEMS[id] && ITEMS[id].v && ITEMS[id].k !== 'quest'); const off = this.pager(ids.length, 6, 460);
      if (!ids.length) this.text(20, 150, 'Nada para vender.', { c: '#c7bee7' });
      ids.slice(off, off + 6).forEach((id, i) => { const it = ITEMS[id], y = 112 + i * 50, c = S.count(id), pr = S.sellPrice(id); this.text(34, y + 21, it.n + '  x' + c, { c: RARITY[it.r].c, max: 300 }); this.btn(360, y + 3, 170, 36, 'Vender 1 — ' + pr, () => { S.sell(id, 1); }, { bg: '#e8a030', fs: 16 }); this.btn(540, y + 3, 208, 36, 'Vender tudo — ' + pr * c, () => { S.sell(id, c); }, { bg: '#e8a030', fs: 16 }); });
      this.btn(20, 458, 330, 40, 'Vender minérios, gemas e peixes', () => { const v = S.sellAll('ore') + S.sellAll('gem') + S.sellAll('fish'); this.msg = v ? 'Vendido por ' + v + ' moedas' : 'Nada para vender'; }, { bg: '#b07020', fs: 16 });
    }
  },
  p_prof() {
    this.text(20, 34, '🎓 Profissões', { fs: 24, c: '#ffd76a' }); this.text(20, 70, 'Escolha uma. O bônus vale em todos os mapas e pode ser trocado a qualquer momento.', { fs: 15, b: false, c: '#bfe6ff' });
    Object.keys(PROFS).forEach((k, i) => { const p = PROFS[k], y = 92 + i * 78, g = this.g; g.fillStyle = 'rgba(255,255,255,0.06)'; roundRect(g, 20, y, W - 40, 70, 10); g.fill(); this.text(34, y + 22, p.icon + ' ' + p.n, { fs: 21 }); this.text(34, y + 50, p.d, { fs: 15, b: false, max: 520 }); this.btn(W - 190, y + 14, 160, 42, S.d.prof === k ? '✔ Atual' : 'Escolher', () => { S.setProf(k); emit('saveNow'); }, { off: S.d.prof === k, bg: '#3a9a5a' }); });
  },
  // ---------- teclado virtual ----------
  keyboard(title, text, max, cb, back) { this.kb = { title, text: text || '', max, cb, back: back || 'map', shift: false }; this.show('kb'); },
  _kbBack() { const b = this.kb && this.kb.back; if (!b || b === 'close' || !this['p_' + b]) this.hide(); else this.show(b); },
  _kbDone() { const k = this.kb, t = k.text.trim(); if (k.back === 'close') this.hide(); else this.show(k.back); if (t) k.cb(t); },
  p_kb() {
    const k = this.kb, g = this.g; this.text(20, 34, k.title, { fs: 22, c: '#ffd76a' });
    g.fillStyle = '#0e0d1c'; roundRect(g, 20, 62, W - 40, 54, 10); g.fill(); this.text(34, 89, k.text + '▏', { fs: 24, max: W - 70 });
    const rows = ['1234567890', 'qwertyuiop', 'asdfghjklç', 'zxcvbnm,.?', 'áéíóúãõâê!'];
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const ch = k.shift ? r[i].toUpperCase() : r[i]; this.btn(22 + i * 73, 130 + j * 56, 68, 50, ch, () => { if (k.text.length < k.max) k.text += ch; }, { bg: '#33355a', fs: 24 }); } });
    this.btn(22, 412, 120, 50, k.shift ? '⇩ abc' : '⇧ ABC', () => { k.shift = !k.shift; }, { bg: '#2a2c4a' }); this.btn(150, 412, 300, 50, 'espaço', () => { if (k.text.length < k.max) k.text += ' '; }, { bg: '#33355a' });
    this.btn(458, 412, 110, 50, '⌫', () => { k.text = k.text.slice(0, -1); }, { bg: '#8a4a4a' }); this.btn(576, 412, 170, 50, '✔ OK', () => this._kbDone(), { bg: '#3a9a5a' });
    this.text(22, 484, 'No computador você também pode digitar no teclado físico.', { fs: 14, c: '#c7bee7', b: false });
  },

  // ---------- HUD ----------
  drawHud() {
    const g = this.hg, d = S.d; g.clearRect(0, 0, 512, 160); if (!d) return;
    const timing=(G.world?.terror||G.world?.echoes)?.active>=0&&!this.open;
    let y = 94; for (let i = timing?-1:this.toasts.length - 1; i >= ((G.adminLabel || this._ml) ? Math.max(0, this.toasts.length - 2) : 0); i--) { const t = this.toasts[i]; g.font = 'bold 20px "Trebuchet MS",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = t.t; while (s.length > 4 && g.measureText(s).width > 490) s = s.slice(0, -2); const w = g.measureText(s).width + 20; g.fillStyle = 'rgba(49,29,90,0.94)'; roundRect(g, 256 - w / 2, y - 14, w, 28, 9); g.fill(); g.fillStyle = t.c; g.fillText(s, 256, y + 1); y -= 31; }
    g.fillStyle = 'rgba(42,25,82,0.93)'; roundRect(g, 26, 112, 460, 44, 14); g.fill();
    g.textAlign = 'left'; g.font = 'bold 20px "Trebuchet MS",sans-serif'; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText('Nv ' + d.level, 40, 134);
    g.fillStyle = 'rgba(0,0,0,0.5)'; roundRect(g, 100, 127, 110, 14, 7); g.fill(); g.fillStyle = '#67e2ff'; roundRect(g, 100, 127, Math.max(14, 110 * d.xp / S.xpNeed()), 14, 7); g.fill();
    const hp = S.hp / S.maxHp(); g.fillStyle = 'rgba(0,0,0,0.5)'; roundRect(g, 222, 127, 110, 14, 7); g.fill(); g.fillStyle = hp > 0.5 ? '#55e6ad' : hp > 0.25 ? '#e8a030' : '#e05050'; roundRect(g, 222, 127, Math.max(14, 110 * hp), 14, 7); g.fill();
    // Moeda de patinha desenhada na própria textura do HUD.
    const dot = (x,y,r,c) => { g.fillStyle=c; g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fill(); };
    dot(354,134,12,'#ef994e'); dot(354,133,11,'#ffe58d');
    dot(354,136,4,'#b75b49');
    for(const i of [-1,0,1])dot(354+i*5,128+Math.abs(i)*2,2,'#b75b49');
    g.fillStyle='#ffe49a';g.fillText(d.coins,372,134,80);
    g.fillStyle = !net.online ? '#e05050' : net.status === 'online' ? '#55e6ad' : '#e8a030'; g.beginPath(); g.arc(466, 134, 7, 0, 6.3); g.fill();
    if (voice.mic) { g.textAlign = 'left'; g.font = 'bold 20px "Trebuchet MS",sans-serif'; g.fillStyle = voice.level > 0.06 ? '#6fd26f' : '#ffffff'; g.fillText('🎙', 424, 134); this.hudDirty = true; }
    if (rec.on) { g.textAlign = 'left'; g.font = 'bold 20px "Trebuchet MS",sans-serif'; g.fillStyle = '#ff5050'; g.fillText('● REC ' + Math.floor(rec.seconds()) + 's', 30, 14); this.hudDirty = true; }
    if (this._ml) { g.textAlign = 'center'; g.font = 'bold 19px "Trebuchet MS",sans-serif'; const s3 = this._ml, w3 = Math.min(500, g.measureText(s3).width + 20), y3 = G.adminLabel ? 40 : 15; g.fillStyle = infect.myInf ? 'rgba(40,90,10,0.88)' : 'rgba(20,40,20,0.8)'; roundRect(g, 256 - w3 / 2, y3 - 13, w3, 26, 8); g.fill(); g.fillStyle = infect.myInf ? '#c8ff80' : '#e8ffd8'; g.fillText(s3, 256, y3,480); }
    if (G.adminLabel) { g.textAlign = 'center'; g.font = 'bold 18px "Trebuchet MS",sans-serif'; let s2 = G.adminLabel; while (s2.length > 4 && g.measureText(s2).width > 480) s2 = s2.slice(0, -2); const w2 = g.measureText(s2).width + 18; g.fillStyle = 'rgba(120,70,10,0.82)'; roundRect(g, 256 - w2 / 2, 2, w2, 24, 8); g.fill(); g.fillStyle = '#ffe9a8'; g.fillText(s2, 256, 15); }
    if (this.combo > 1) { g.textAlign = 'center'; g.font = 'bold 22px "Trebuchet MS",sans-serif'; g.fillStyle = '#ff9a40'; g.fillText('COMBO x' + this.combo, 256, G.adminLabel ? 40 : 14); }
    const check=G.world?.terror||G.world?.echoes;
    if(timing){
      g.fillStyle='#231b47';roundRect(g,48,58,416,46,14);g.fill();
      g.fillStyle='#786b9c';roundRect(g,62,74,388,14,7);g.fill();
      g.fillStyle='#48ffb9';roundRect(g,62+388*(check.goal-check.margin),70,776*check.margin,22,6);g.fill();
      g.fillStyle=check.delay>.4?'#ff706a':'#fff';roundRect(g,58+388*check.cursor,62,8,38,4);g.fill();
    }
    this.htex.needsUpdate = true;
  }
};
