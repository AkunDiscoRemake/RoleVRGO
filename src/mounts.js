import {travel,trails,rank} from './rider.js';
import { buildRig } from './rideVisual.js';
export { buildRig };
import { S } from './state.js';
import { emit } from './util.js';
import { play, boing } from './assets.js';

// Montarias: o gato monta num bicho/veículo que anda mais rápido (alguns voam). Os outros jogadores
// veem a sua montaria (vai no "meta" da rede). Compradas com moedas; o Dragãozinho exige nível 20.
export const MOUNTS = [
  { id: 'none', n: 'A pé', d: 'Sem montaria' },
  { id: 'gatao', n: 'Gatão', price: 600, speed: 1.7, h: 1.2, kind: 'cat', scale: 1.9, look: { fur: '#e8c27a', fur2: '#f5f1e8', pattern: 1, eyes: '#58c26a', hat: 0 }, d: '+70% de velocidade' },
  { id: 'skate', n: 'Skate Aero', price: 1200, speed: 2.1, h: 0.16, kind: 'skate', d: '+110% de velocidade, com luz neon' },
  { id: 'tigre', n: 'Tigre', price: 1800, speed: 1.95, h: 1.3, kind: 'cat', scale: 2.05, look: { fur: '#f08a2a', fur2: '#f5f1e8', pattern: 3, eyes: '#e0b030', hat: 0 }, d: '+95% de velocidade' },
  { id: 'pantera', n: 'Pantera Neon', price: 3500, speed: 2.15, h: 1.3, kind: 'cat', scale: 2.05, look: { fur: '#22222a', fur2: '#3cf0ff', pattern: 5, eyes: '#3cf0ff', hat: 0, laser: 2 }, d: '+115% de velocidade e olhos de laser' },
  { id: 'nuvem', n: 'Nuvem Voadora', price: 4500, speed: 1.6, h: 0.45, kind: 'cloud', fly: true, d: 'VOA! Espaço sobe, C desce (no VR: aponte e segure o gatilho)' },
  { id: 'dragao', n: 'Dragãozinho', price: 9000, level: 20, speed: 2.05, h: 1.0, kind: 'dragon', fly: true, d: 'VOA rápido! Precisa do nível 20' },
  {id:'luna',n:'Coelho Lunar',price:850,speed:1.8,h:1.14,kind:'cat',scale:1.8,look:{fur:0xe7c1ff,fur2:0xfff7f9,eyes:0x9855ed},d:'+80% · saltos altos'},
  {id:'cometa',n:'Cometa Disco',price:2300,speed:2.12,h:.29,kind:'disc',d:'+112% · disco orbital'},
  {id:'arraia',n:'Arraia Boreal',price:5800,speed:1.86,h:.52,kind:'ray',fly:true,d:'Voo · asas ondulantes'},
  {id:'fenix',n:'Fênix Solar',price:11500,level:25,speed:2.12,h:1,kind:'dragon',fly:true,d:'Voo · plumagem de fogo'}
];
export const MOUNT_BY = {}; for (const m of MOUNTS) MOUNT_BY[m.id] = m;

export const mounts = {
  odometer:{}, rig: null, rigId: '', rented: null, G: null,
  init(G) { this.G = G; },
  owned(id) { return id === 'none' || (S.d.mounts || []).indexOf(id) >= 0; },
  // montaria atual (null = a pé). Na Infecção Nuclear não vale montar.
  cur() { const G = this.G; if (G && (G.mapId === 'nuke' || G.mapId === 'granny' || G.mapId === 'terror')) return null; const id = this.rented || S.d.mount; const m = MOUNT_BY[id]; return m && m.id !== 'none' && (this.rented || this.owned(id)) ? m : null; },
  height() { const m = this.cur(); return m ? m.h : 0; },
  flying() { const m = this.cur(); return !!(m && m.fly); },
  buy(id) { const m = MOUNT_BY[id]; if (!m || id === 'none') return ''; S.d.mounts = S.d.mounts || ['none'];
    if (S.d.mounts.indexOf(id) < 0) { if (m.level && S.d.level < m.level) return 'Precisa do nível ' + m.level; const pr = S.buyPrice ? S.buyPrice(m.price) : m.price; if (S.d.coins < pr) return 'Faltam ' + (pr - S.d.coins) + ' moedas'; S.d.coins -= pr; S.d.mounts.push(id); emit('coins'); play('coin', 0.7); S.toast('🐎 Nova montaria: ' + m.n + '!', '#ffd76a'); }
    return this.ride(id); },
  ride(id) { if (!this.owned(id)) return 'Você ainda não tem essa montaria'; this.rented = null; S.d.mount = id; S.touch(); emit('meta'); emit('mount'); if (id !== 'none') { boing(0.5); S.toast('🐎 Montado: ' + MOUNT_BY[id].n, '#9cf09c'); } return ''; },
  dismount() { this.rented = null; S.d.mount = 'none'; S.touch(); emit('meta'); emit('mount'); },
  toggle() { if (this.cur()) { this.last = S.d.mount; this.dismount(); S.toast('🚶 Desmontou', '#bfe6ff'); } else { const id = this.last && this.owned(this.last) ? this.last : (S.d.mounts || []).filter((x) => x !== 'none').pop(); if (id) this.ride(id); else S.toast('Você ainda não tem montaria (Menu rápido > 🐾 > Montarias)', '#ff9a8a'); } },
  rent(id) { if (this.cur()) return; this.rented = id; emit('meta'); emit('mount'); boing(0.5); S.toast('🐎 Montaria emprestada: ' + MOUNT_BY[id].n + ' (só neste mapa)', '#9cf09c'); },
  // por quadro: monta/atualiza o visual seu e dos outros jogadores
  update(dt) {
    const G = this.G, P = G.player, m = this.cur(), id = m ? m.id : '';
    travel(G,m,dt,this.odometer);
    if (id !== this.rigId) { if (this.rig) this.rig.dispose(); this.rig = id ? buildRig(m,true) : null; this.rigId = id; if (this.rig) G.scene.add(this.rig.root); }
    if (this.rig) { this.rig.root.position.copy(P.pos); this.rig.root.rotation.y = P.bodyYaw; const pick=S.d.rider?.trail; this.rig.trail(pick && trails[pick] && pick<=rank(id)?trails[pick][1]:null); this.rig.update(dt, P.speed, !P.grounded && (m.fly || P.vel.y > 1)); if (m.fly && !P.grounded && P.speed > 1 && Math.random() < 0.3) G.fx.streak(P.pos.x, P.pos.y + 0.3, P.pos.z, 0, -0.5, 0, m.kind === 'dragon' ? 0x80ff90 : 0xffffff, 0.5); }
    G.remotes.forEach((r) => { const rm = MOUNT_BY[r.meta && r.meta.mount] || null, rid = rm && rm.id !== 'none' && G.mapId !== 'nuke' && G.mapId !== 'granny' && G.mapId !== 'terror' ? rm.id : '';
      if (rid !== (r.mountId || '')) { if (r.mountRig) r.mountRig.dispose(); r.mountRig = rid ? buildRig(rm) : null; r.mountId = rid; r.mountH = rid ? rm.h : 0; if (r.mountRig) G.scene.add(r.mountRig.root); }
      if (r.mountRig) { const p = r.av.root.position; r.mountRig.root.visible = r.av.root.visible; r.mountRig.root.position.set(p.x, p.y - r.mountH, p.z); r.mountRig.root.rotation.y = r.av.root.rotation.y; if (r.near) r.mountRig.update(dt, r.av.speed, !r.av.grounded); } });
  },
  drop(r) { if (r && r.mountRig) { r.mountRig.dispose(); r.mountRig = null; r.mountId = ''; } }
};
