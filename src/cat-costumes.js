
import * as THREE from 'three';

// Silhuetas do desenho da comunidade. O gato está virado para -Z.
const BODY = [0, 0, 0];
const INK = [33, 23, 49];
const IVORY = [252, 235, 215];

function panel(b, outline, z, color, part = 0, pivot = BODY, depth = .035, bevel = .008) {
  const path = new THREE.Shape();
  outline.forEach(([x, y], i) => { if (i) path.lineTo(x, y); else path.moveTo(x, y); });
  path.closePath();
  const geo = new THREE.ExtrudeGeometry(path, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 4, steps: 1 });
  geo.translate(0, 0, z);
  b.add(geo, color, part, pivot);
}

function line(b, points, radius, color, part = 0, pivot = BODY) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  b.add(new THREE.TubeGeometry(curve, Math.max(4, points.length * 2), radius, 5, false), color, part, pivot);
}

function diamond(b, x, y, z, w, h, color, part = 0, pivot = BODY) {
  panel(b, [[x-w,y],[x,y-h],[x+w,y],[x,y+h]], z, color, part, pivot, .014, .004);
}

function spiral(b, x, y, z, side, color, part = 0, pivot = BODY, size = .041) {
  const path = [];
  for (let i = 0; i < 10; i++) {
    const t = i / 9, a = t * Math.PI * 1.69, r = size * (.24 + .76 * t);
    path.push([x + side * Math.cos(a) * r, y + Math.sin(a) * r, z + .006 * t]);
  }
  line(b, path, .0045, color, part, pivot);
}

function stripedPoint(b, base, middle, tip, radius, main, band, neck) {
  const curve = new THREE.CatmullRomCurve3([base, middle, tip].map((p) => new THREE.Vector3(...p)));
  const length = 18, sides = 9;
  const geometry = new THREE.TubeGeometry(curve, length, radius, sides);
  const positions = geometry.attributes.position;
  const palette = [];
  for (let i = 0; i <= length; i++) {
    const t = i / length;
    const center = curve.getPointAt(t);
    const taper = .035 + .965 * Math.pow(1 - t, .86);
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j;
      positions.setXYZ(k, center.x + (positions.getX(k)-center.x)*taper,
        center.y + (positions.getY(k)-center.y)*taper, center.z + (positions.getZ(k)-center.z)*taper);
      palette.push(i > 15 || i % 5 === 2 || i % 5 === 3 ? band : main);
    }
  }
  geometry.computeVertexNormals();
  let k = 0;
  b.add(geometry, () => palette[k++], 1, neck);
}

function crown(b, neck, gold, bright, tall) {
  const tip = tall ? 1.57 : 1.49;
  panel(b, [[-.124,1.286],[-.155,1.425],[-.076,1.371],[0,tip],
    [.076,1.371],[.155,1.425],[.124,1.286]], -.196, gold, 1, neck, .072, .011);
  b.oval(.126,.023,.050,0,1.303,-.175,bright,1,neck,0,12);
  diamond(b, 0,1.374,-.214,.025,.036,bright,5,neck);
}

function cheekFlares(b, neck, cloth, trim, reach) {
  for (const s of [-1, 1]) {
    panel(b, [[s*.154,1.147],[s*(reach-.047),1.106],[s*reach,1.031],
      [s*.262,1.038],[s*(reach-.016),.95],[s*.255,.957],
      [s*.302,.861],[s*.197,.912],[s*.155,.976]], -.030, cloth, 1, neck, .102, .013);
    line(b, [[s*.194,1.115,-.041],[s*(reach-.046),1.061,-.048],[s*.248,1.045,-.051]], .006, trim, 1, neck);
  }
}

function orb(b, x, y, z, dark, light, trim) {
  b.oval(.069,.072,.063,x,y,z,(vx,vy) => vx - x + (vy - y) * .36 > .005 ? dark : light,0,BODY,0,12);
  const ring = new THREE.TorusGeometry(.078,.006,5,18);
  ring.rotateY(x < 0 ? .52 : -.52);
  ring.rotateX(.22); ring.translate(x,y,z); b.add(ring,trim,0,BODY);
}

function robe(b, color, lapel, trim, longSleeves) {
  // Abertura dupla, pontas viradas e bordas bordadas como no desenho.
  b.rounded(.431,.403,.336,.043,0,.520,.010,color);
  for (const s of [-1, 1]) {
    panel(b, [[s*.051,.697],[s*.203,.711],[s*.266,.578],[s*.222,.411],
      [s*(longSleeves?.284:.23),longSleeves?.272:.339],[s*.076,.315],[s*.048,.502]],
      -.170, color, 0, BODY, .056, .012);
    panel(b, [[s*.044,.704],[s*.156,.705],[s*.112,.596],[s*.082,.362],
      [s*.042,.340],[s*.035,.571]], -.185,lapel,0,BODY,.028,.007);
    line(b, [[s*.082,.676,-.199],[s*.055,.549,-.204],[s*.059,.369,-.201]], .006,trim);
    b.oval(.075,longSleeves?.247:.194,.087,s*.258,longSleeves?.410:.451,.027,color,0,BODY,-s*.14,12);
    b.oval(.076,.037,.09,s*.283,longSleeves?.182:.276,.035,lapel,0,BODY,-s*.14,10);
  }
}

function leggings(b, color, accent, scallops) {
  for (const s of [-1, 1]) {
    const p = s < 0 ? 2 : 3, hip = [s*.105,.34,0];
    b.rounded(.177,.29,.190,.029,s*.116,.186,-.004,color,p,hip);
    if (scallops) {
      for (let i = 0; i < 3; i++) {
        const x = s*.116, y = .27 - i*.074;
        line(b, [[x-.067,y,-.105],[x-.037,y-.015,-.112],[x,y-.036,-.114],[x+.035,y-.016,-.112],[x+.066,y,-.106]], .006,accent,p,hip);
      }
    } else {
      for (let i = 0; i < 4; i++) {
        const ring = new THREE.TorusGeometry(.095,.006,5,14);
        ring.rotateX(Math.PI/2); ring.scale(1,1,1.06); ring.translate(s*.116,.30-i*.061,-.004);
        b.add(ring,accent,p,hip);
      }
    }
    b.oval(.092,.055,.136,s*.120,.059,-.063,color,p,hip,0,12);
  }
}

function insignia(b, chars, color) {
  const glyph = {
    A: [[[-1,0],[0,2],[1,0]],[[-.56,.87],[.56,.87]]],
    D: [[[-.85,0],[-.85,2],[.28,2],[.9,1.55],[.9,.45],[.28,0],[-.85,0]]],
    M: [[[-.94,0],[-.94,2],[0,.87],[.94,2],[.94,0]]],
    1: [[[-.55,1.55],[.18,2],[.18,0]],[[-.55,0],[.85,0]]],
    0: [[[-.58,0],[-.9,.42],[-.9,1.58],[-.58,2],[.58,2],[.9,1.58],[.9,.42],[.58,0],[-.58,0]]]
  };
  for (let i = 0; i < chars.length; i++) {
    const centered = chars === '100' ? (i - 1) * .035 : 0;
    const yPos = chars === '100' ? .564 : .591 - i * .065;
    for (const track of glyph[chars[i]]) {
      for (let j = 1; j < track.length; j++) {
        const [ax,ay] = track[j-1], [bx,by] = track[j];
        // O texto é visto pelo lado -Z.
        const a = new THREE.Vector3(-centered-.012*ax,yPos+.013*ay,-.229);
        const c = new THREE.Vector3(-centered-.012*bx,yPos+.013*by,-.229);
        const delta = c.clone().sub(a);
        const g = new THREE.CylinderGeometry(.0035,.0035,delta.length(),5);
        g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()));
        const middle = a.add(c).multiplyScalar(.5); g.translate(middle.x,middle.y,middle.z);
        b.add(g,color,0,BODY);
      }
    }
  }
}

export function buildSpecialCostume(b, skin, neck, rgb) {
  const cloth = rgb(skin.cloth), trim = rgb(skin.trim), glow = rgb(skin.glow);
  const astral = skin.id === 'astral', lunar = skin.id === 'lua-vip';
  b.accW = 2;
  robe(b, cloth, astral ? [91,77,137] : lunar ? [136,53,118] : [91,36,81], trim, !lunar);
  leggings(b, astral ? [63,53,103] : lunar ? [101,45,97] : [59,37,67], trim, !astral && !lunar);
  insignia(b, astral ? '100' : 'ADM', IVORY);
  cheekFlares(b, neck, cloth, trim, astral ? .364 : .385);
  orb(b,-.445,.571,-.070,cloth,glow,trim);
  orb(b,.445,.571,-.070,cloth,glow,trim);

  if (astral) {
    for (const s of [-1,1]) {
      stripedPoint(b,[s*.175,1.164,.012],[s*.275,1.298,.007],[s*.410,1.484,.020],.104,cloth,trim,neck);
      spiral(b,s*.252,1.082,-.168,s,glow,1,neck,.051);
      spiral(b,s*.146,.472,-.219,s,trim);
      panel(b,[[s*.017,1.09],[s*.131,1.144],[s*.182,1.107],[s*.120,1.070],[s*.039,1.068]],-.215,cloth,1,neck,.026,.005);
      diamond(b,s*.150,.650,-.223,.027,.035,glow);
    }
    diamond(b,0,1.099,-.246,.034,.047,glow,5,neck);
  } else if (lunar) {
    crown(b,neck,trim,glow,false);
    stripedPoint(b,[.176,1.144,-.029],[.265,1.283,-.056],[.379,1.434,-.079],.139,cloth,trim,neck);
    panel(b,[[.233,1.089],[.069,1.122],[.061,.953],[.107,.898],[.222,.937]],-.274,cloth,1,neck,.075,.014);
    line(b,[[.219,1.075,-.292],[.151,1.089,-.303],[.076,1.107,-.286]],.009,trim,1,neck);
    diamond(b,.155,.998,-.298,.039,.050,trim,1,neck);
    panel(b,[[-.045,1.022],[-.149,1.047],[-.183,1.021],[-.146,1.005],[-.17,.975],[-.11,.98]],
      -.238,INK,1,neck,.024,.005);
    diamond(b,-.106,1.006,-.26,.013,.022,glow,5,neck);
    for (const s of [-1,1]) {
      diamond(b,s*.171,.675,-.213,.033,.043,glow);
      spiral(b,s*.172,.454,-.224,s,trim);
    }
  } else {
    crown(b,neck,trim,glow,true);
    // Máscara redonda por cima do rosto e dentes gráficos do VIP da direita.
    b.oval(.241,.199,.066,0,1.003,-.258,[146,72,129],1,neck,0,20);
    b.oval(.226,.181,.061,0,1.006,-.276,[230,160,203],1,neck,0,20);
    for (const s of [-1,1]) {
      panel(b,[[s*.038,1.016],[s*.101,1.114],[s*.177,1.006]],-.351,INK,1,neck,.024,.007);
      panel(b,[[s*.058,1.026],[s*.102,1.084],[s*.151,1.022]],-.361,glow,5,neck,.012,.002);
      spiral(b,s*.177,.978,-.335,s,trim,1,neck,.029);
      spiral(b,s*.152,.511,-.221,s,glow,0,BODY,.062);
      b.oval(.078,.045,.103,s*.249,.666,.049,trim,0,BODY,s*.14,10);
    }
    panel(b,[[-.168,.972],[-.127,.939],[-.064,.964],[0,.942],[.07,.961],[.138,.941],
      [.17,.976],[.154,.895],[.085,.872],[0,.865],[-.078,.871],[-.147,.900]],-.347,INK,1,neck,.024,.009);
    for (let i = 0; i < 7; i++) {
      const x = (i-3) * .04;
      panel(b,[[x-.019,.946],[x+.020,.943],[x,.906+(i%2)*.013]],-.365,IVORY,1,neck,.012,.002);
      if (i % 2 === 0) panel(b,[[x-.016,.881],[x+.016,.882],[x,.909]],-.359,IVORY,1,neck,.012,.002);
    }
  }
  b.accW = 0;
}

