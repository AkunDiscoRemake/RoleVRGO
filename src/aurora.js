import * as THREE from 'three';
import { chime, play, whoosh } from './assets.js';
import { MAPS, MAP_ORDER, MAP_ICONS, PORTAL_COLORS } from './maps.js';
import { emit, store } from './util.js';

const ROUTE = [
  [0, 26], [-18, 18], [-29, 0], [-20, -22],
  [0, -32], [23, -22], [29, 1], [17, 19], [0, 26]
];
const COLORS = [0x80f5ce, 0x7ab6ff, 0xcf8aff, 0xff9fc3];
const BOOSTS = [[-27, -12], [12, -29], [26, 12]];
const INSIDE = 1.9;
const OUTSIDE = 2.6;
const recordKey = 'auroraBest';
const formatTime = (seconds) => seconds.toFixed(1) + ' s';

function distanceToRoute(x, z) {
  let nearest = Infinity;
  for (let i = 1; i < ROUTE.length; i++) {
    const [ax, az] = ROUTE[i - 1], [bx, bz] = ROUTE[i];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    nearest = Math.min(nearest, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return nearest;
}

function createBeacons(G, add) {
  const count = ROUTE.length - 1;
  const beacons = add(new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(1),
    new THREE.MeshBasicMaterial(),
    count
  ));
  beacons.frustumCulled = false;
  const rings = add(new THREE.InstancedMesh(
    new THREE.RingGeometry(1.68, INSIDE, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
    count
  ));
  rings.frustumCulled = false;
  const marker = new THREE.Object3D();
  const color = new THREE.Color();
  const heights = ROUTE.slice(0, count).map(([x, z]) => G.world.heightAt(x, z));
  ROUTE.slice(0, count).forEach(([x, z], i) => {
    marker.position.set(x, heights[i] + 0.24, z);
    marker.updateMatrix();
    rings.setMatrixAt(i, marker.matrix);
  });
  rings.instanceMatrix.needsUpdate = true;
  return { beacons, rings, marker, heights, color };
}

function drawBeacons(run) {
  const { beacons, rings, marker, color, heights } = run;
  const target = run.next % beacons.count;
  const colorsChanged = run.lastTarget !== target;
  for (let i = 0; i < beacons.count; i++) {
    const [x, z] = ROUTE[i];
    const lit = i === target;
    marker.position.set(x, heights[i] + 1.45 + Math.sin(run.phase * 3 + i) * 0.23, z);
    marker.rotation.set(0.2, run.phase * 0.9 + i, 0.15);
    marker.scale.setScalar(lit ? 0.85 : 0.38);
    marker.updateMatrix();
    beacons.setMatrixAt(i, marker.matrix);
    if (colorsChanged) {
      color.setHex(lit ? 0xffe88a : COLORS[i % COLORS.length]).multiplyScalar(lit ? 1 : 0.48);
      beacons.setColorAt(i, color);
      rings.setColorAt(i, color);
    }
  }
  beacons.instanceMatrix.needsUpdate = true;
  if (colorsChanged) {
    beacons.instanceColor.needsUpdate = rings.instanceColor.needsUpdate = true;
    run.lastTarget = target;
  }
}

function addAurora(add) {
  const positions = [], colors = [], indices = [];
  const shade = new THREE.Color();
  const segments = 32;
  for (let band = 0; band < 3; band++) {
    const offset = positions.length / 3;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments, bend = Math.sin(t * 7 + band);
      const x = (t - 0.5) * 158, y = 24 + band * 5 + bend * 4;
      const z = -55 - band * 9 + Math.cos(t * 6) * 7;
      const fade = Math.sin(Math.PI * t);
      positions.push(x, y, z, x, y + 9 * fade, z - 2);
      shade.setHex(COLORS[band]).multiplyScalar(fade);
      colors.push(shade.r, shade.g, shade.b, 0, 0, 0);
      if (i < segments) {
        const a = offset + i * 2;
        indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  return add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, opacity: 0.7, depthWrite: false,
    side: THREE.DoubleSide, fog: false, blending: THREE.AdditiveBlending
  })));
}

MAPS.aurora = {
  name: 'Cânion da Aurora', size: 104, surface: 'stone',
  sky: [0x5c83ae, 0xd881a5, 0x22294e], skyT: 515,
  fog: 1.3, spawn: [0, 34, 0], noWx: true, noClouds: true,
  build(w, E, random) {
    w.heightFn = (x, z) => {
      const edge = Math.max(0, Math.hypot(x, z) - 37);
      return Math.sin(x * 0.12) * Math.cos(z * 0.15) * 0.62 + edge * edge * 0.032;
    };
    w.buildGround(92, (x, z, y, c) => {
      const d = distanceToRoute(x, z);
      const ripple = Math.sin(x * 0.7 + z * 0.4) * 5;
      if (d < 3.7) {
        c[0] = 122 + ripple; c[1] = 143 + ripple; c[2] = 169 + ripple;
      } else {
        c[0] = 62 + ripple + Math.min(y * 3, 32);
        c[1] = 53 + ripple; c[2] = 88 + ripple * 2;
      }
    });
    for (let i = 0; i < 94; i++) {
      const a = random() * Math.PI * 2, r = 8 + random() * 40;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (distanceToRoute(x, z) < 6 || Math.hypot(x, z - 34) < 10) continue;
      const tall = i % 4 === 0;
      const s = tall ? 3 + random() * 5 : 0.8 + random() * 1.6;
      const color = new THREE.Color(COLORS[i % COLORS.length]);
      w.put('prim/aurora-crystal', x, z, {
        s: [s * 0.68, s * 1.28, s * 0.68], ry: a,
        tint: [color.r, color.g, color.b], col: tall ? 'box' : null
      });
      if (tall) E.lamp(x, w.heightAt(x, z) + s * 1.2, z, COLORS[i % COLORS.length]);
    }
    for (let i = 0; i < ROUTE.length - 1; i++) {
      const [x, z] = ROUTE[i];
      for (const side of [-1, 1]) {
        const px = x + side * 2.5;
        w.put('prim/box', px, z, { s: [0.42, 2.8, 0.42], tint: [0.38, 0.43, 0.62] });
        E.lamp(px, w.heightAt(px, z) + 2.8, z, COLORS[i % COLORS.length]);
      }
    }
    for (const [x, z] of BOOSTS) {
      w.put('prim/cyl', x, z, { s: [2.4, 0.14, 2.4], tint: [0.15, 0.76, 0.85] });
      E.lamp(x, w.heightAt(x, z) + 0.3, z, 0x67f2ff);
    }
    E.sign('Circuito dos Faróis', 0, 3.4, 26);
    E.sign('Siga o farol dourado', 0, 2.8, 30);
    E.sign('Discos azuis dão turbo', 4.2, 1.9, 27);
    E.portal('village', 8, 34);
    E.chest('aurora_crystals', -9, null, -9, 1);
    E.secret('aurora_ridge', 0, w.heightAt(0, -43) + 0.75, -43, 1.8);
  },
  after(G, add) {
    const stored = store.get(recordKey, 0);
    G.auroraRun = {
      ...createBeacons(G, add), sky: addAurora(add),
      next: 0, elapsed: 0, phase: 0, ready: true, result: '', usedBoosts: new Set(),
      best: Number.isFinite(stored) && stored > 0 ? stored : 0
    };
    drawBeacons(G.auroraRun);
  },
  leave(G) {
    G.auroraRun = null;
  },
  tick(dt, G) {
    const run = G.auroraRun, p = G.player.pos;
    run.phase += dt;
    if (run.next) {
      run.elapsed += dt;
      for (let i = 0; i < BOOSTS.length; i++) {
        if (run.usedBoosts.has(i)) continue;
        const [bx, bz] = BOOSTS[i];
        const y = G.world.heightAt(bx, bz);
        if (Math.hypot(p.x - bx, p.z - bz) > 1.3 || Math.abs(p.y - y) > 1) continue;
        run.usedBoosts.add(i);
        G.trackBoost = 2;
        whoosh(0.3);
        G.fx.burst(bx, y + 0.3, bz, 0x67f2ff, 14, 2.8, 1);
      }
    }
    const [x, z] = ROUTE[run.next];
    const distance = Math.hypot(p.x - x, p.z - z);
    if (!run.ready && distance > OUTSIDE) run.ready = true;
    if (run.ready && distance < INSIDE && Math.abs(p.y - G.world.heightAt(x, z)) < 2.4) {
      G.fx.burst(x, G.world.heightAt(x, z) + 1.1, z, 0xffe88a, 18, 3, 1);
      G.player.pulse(0.24, 70);
      if (run.next === ROUTE.length - 1) {
        const record = !run.best || run.elapsed < run.best;
        if (record) {
          run.best = run.elapsed;
          store.set(recordKey, run.best);
        }
        run.result = (record ? 'Novo recorde · ' : 'Volta completa · ') + formatTime(run.elapsed);
        emit('banner', run.result, 3);
        play('win', 0.5);
        run.next = 0;
        run.ready = false;
      } else {
        if (run.next === 0) {
          run.elapsed = 0;
          run.result = '';
          run.usedBoosts.clear();
        }
        chime(run.next % 6, 0.36);
        run.next++;
      }
    }
    const best = run.best ? ' · Melhor: ' + formatTime(run.best) : '';
    G.modeLabel = run.next
      ? 'Farol ' + run.next + '/' + (ROUTE.length - 1) + ' · ' + formatTime(Math.floor(run.elapsed * 5) / 5) + best
      : (run.result || 'Entre no farol dourado para largar') + best;
    run.sky.material.opacity = 0.67 + Math.sin(run.phase * 0.45) * 0.13;
    drawBeacons(run);
  },
  amb() { return { wind: 0.28 }; }
};

MAP_ORDER.push('aurora');
MAP_ICONS.aurora = '🌌';
PORTAL_COLORS.aurora = 0x83edcf;
