import * as THREE from 'three';
import { chime, play } from './assets.js';
import { S } from './state.js';
import { emit } from './util.js';

const TARGET_RADIUS = 1.65;
const GOLD = 0xffe68b;

export function startChallenge(G, event, now, practice = false) {
  stopChallenge(G);
  const rules = event.ev.challenge;
  const key = 'challenge:' + event.block;
  const done = !practice && S.chestOpen(key);
  const run = G.eventChallenge = {
    rules, event: event.ev, key, practice, done, count: 0, held: 0, deadline: null,
    endsAt: practice ? Infinity : now + event.left * 1000,
    points: [], mesh: null, marker: new THREE.Object3D(), color: new THREE.Color()
  };
  if (done) return;
  run.points = rules.points.map(([x, z]) => ({ x, z, y: G.world.floorAt(x, 90, z), done: false }));
  run.mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.75), new THREE.MeshBasicMaterial(), run.points.length);
  run.mesh.frustumCulled = false;
  G.scene.add(run.mesh);
  drawTargets(run, G.time);
  S.toast(event.ev.n + ' · ' + event.ev.d, '#ffe68b');
  emit('event');
}

export function stopChallenge(G) {
  const run = G.eventChallenge;
  if (!run) return;
  if (run.mesh) {
    G.scene.remove(run.mesh);
    run.mesh.geometry.dispose();
    run.mesh.material.dispose();
    run.mesh.dispose();
  }
  G.eventChallenge = null;
  emit('event');
}

function drawTargets(run, time) {
  const { mesh, marker, color, rules } = run;
  if (!mesh) return;
  run.points.forEach((p, i) => {
    const next = !rules.ordered || i === run.count;
    marker.position.set(p.x, p.y + 1.2 + Math.sin(time * 3 + i) * 0.18, p.z);
    marker.rotation.set(0.25, time * 1.4 + i, 0);
    marker.scale.setScalar(p.done ? 0 : next ? 1 : 0.42);
    marker.updateMatrix();
    mesh.setMatrixAt(i, marker.matrix);
    mesh.setColorAt(i, color.setHex(rules.ordered && next ? GOLD : rules.color));
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.needsUpdate = true;
}

export function updateChallenge(G, dt, now) {
  const run = G.eventChallenge;
  if (!run) return;
  if (now >= run.endsAt) { stopChallenge(G); return; }
  if (run.done) return;
  const { rules, points } = run, pos = G.player.pos;
  if (run.deadline && now >= run.deadline) {
    for (const p of points) p.done = false;
    run.count = 0;
    run.deadline = null;
    S.toast('Tempo esgotado. Volte ao primeiro marcador.', '#ffba95');
    emit('event');
  }
  const i = points.findIndex((p, index) => !p.done && (!rules.ordered || index === run.count)
    && Math.hypot(p.x - pos.x, p.z - pos.z) < TARGET_RADIUS && Math.abs(p.y - pos.y) < 1.6);
  if (i !== run.holdTarget) { run.held = 0; run.holdTarget = i; }
  if (i >= 0 && (run.held += dt) >= (rules.hold || 0)) {
    const p = points[i];
    p.done = true;
    run.count++;
    if (run.count === 1 && rules.limit) run.deadline = now + rules.limit * 1000;
    chime(i % 6, 0.36);
    G.fx.burst(p.x, p.y + 1, p.z, rules.color, 16, 3);
    G.player.pulse(0.25, 60);
    if (run.count === points.length) {
      run.done = true;
      if (!run.practice && !S.sandbox && !S.chestOpen(run.key)) {
        S.markChest(run.key);
        S.addXp(rules.xp);
        S.addCoins(rules.coins);
        S.stat('event');
        emit('saveNow');
      }
      emit('banner', run.practice ? 'Treino concluído!' : 'Evento concluído!', 3);
      if (!run.practice) S.toast('+' + rules.xp + ' XP · +' + rules.coins + ' 💰', '#ffe68b');
      play('win', 0.55);
    }
    emit('event');
  }
  const timer = run.deadline && !run.done ? ' · ' + Math.ceil((run.deadline - now) / 1000) + ' s' : '';
  run.status = run.event.n + ' · ' + run.count + '/' + points.length + timer;
  drawTargets(run, G.time);
}
