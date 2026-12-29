// Yorkilly • designs by Jeny. Y up, +Z forward. One opaque mesh per actor.
// "parts" optionally records index spans and local pivots for the editable GLBs.
import * as T from 'three'

const sides = [-1, 1],
  turn = 2 * Math.PI
const ink = 0x321927,
  coffee = 0x57302b,
  chestnut = 0x9b4a27,
  caramel = 0xd18441,
  toast = 0xf2b368,
  butter = 0xffda91,
  cream = 0xffedc1,
  white = 0xfff8e7,
  gold = 0xffbb42,
  sun = 0xfff092,
  charcoal = 0x30212a
const shade = (k, f) => [16, 8, 0].reduce((c, b) => c + (Math.min(255, Math.round(((k >> b) & 255) * f)) << b), 0)
const signed = (v, n) => Math.sign(v) * Math.pow(Math.abs(v), n)
const V = T.Vector3

function sculpt(parts) {
  const pos = [],
    rgb = [],
    ix = []
  let transform = new T.Matrix4()
  function part(name, x, y, z, draw, angle = 0) {
    const a = ix.length,
      v = pos.length / 3
    transform.makeRotationZ(angle).setPosition(x, y, z)
    draw()
    if (parts) parts.push({ name, pivot: [x, y, z], first: a, count: ix.length - a, base: v, length: pos.length / 3 - v })
    transform.identity()
  }
  function point(x, y, z, k) {
    const a = new V(x, y, z).applyMatrix4(transform)
    pos.push(a.x, a.y, a.z)
    rgb.push(k >> 16, (k >> 8) & 255, k & 255)
    return pos.length / 3 - 1
  }
  function bridge(lo, hi, n) {
    for (let j = 0; j < n; j++) {
      const a = lo + j,
        b = lo + ((j + 1) % n),
        step = hi - lo
      ix.push(a, b, a + step, b, b + step, a + step)
    }
  }
  function caps(lo, hi, n) {
    for (let j = 1; j < n - 1; j++) ix.push(lo, lo + j + 1, lo + j, hi, hi + j, hi + j + 1)
  }
  // Stacked cross sections, from foot to crown. A row can override hue or deform a hem.
  function loft(k, rows, n = 14, power = 1, warp) {
    const base = pos.length / 3
    rows.forEach(([y, rx, rz, x = 0, z = 0, col = k], r) => {
      for (let j = 0; j < n; j++) {
        const a = (turn * j) / n,
          dx = signed(Math.sin(a), power),
          dz = signed(Math.cos(a), power)
        const pt = [x + dx * rx, y, z + dz * rz, shade(col, 0.94 + 0.06 * dz)]
        if (warp) warp(pt, r, a, dx, dz)
        point(...pt)
      }
      if (r) bridge(base + (r - 1) * n, base + r * n, n)
    })
    caps(base, base + (rows.length - 1) * n, n)
  }
  // Parallel transport of a tapered, optionally flattened profile. Last coordinate is color.
  function path(k, knots, n = 7, flat = 1, steps = 1, axis = [0, 0, 1]) {
    const curve = new T.CatmullRomCurve3(knots.map((p) => new V(...p)))
    const base = pos.length / 3,
      N = steps * (knots.length - 1)
    let b = new V(...axis)
    for (let j = 0; j <= N; j++) {
      const p = curve.getPoint(j / N),
        t = curve.getTangent(j / N)
      if (Math.abs(t.dot(b)) > 0.999) b = Math.abs(t.y) < 0.8 ? new V(0, 1, 0) : new V(1, 0, 0)
      const u = new V().crossVectors(t, b).normalize()
      b.crossVectors(u, t).normalize()
      const m = Math.min(knots.length - 2, Math.floor(j / steps)),
        q = j / steps - m
      const r = knots[m][3] * (1 - q) + knots[m + 1][3] * q
      const col = knots[Math.round(j / steps)][4] ?? k
      for (let h = 0; h < n; h++) {
        const a = (turn * h) / n
        const v = p
          .clone()
          .addScaledVector(u, Math.sin(a) * r)
          .addScaledVector(b, Math.cos(a) * r * flat)
        point(v.x, v.y, v.z, shade(col, 0.94 + 0.06 * Math.cos(a)))
      }
      if (j) bridge(base + (j - 1) * n, base + j * n, n)
    }
    caps(base, base + N * n, n)
  }
  // Small domed inlays, pad stitching and buttons.
  function bead(k, x, y, z, w, h = w, d = w, a = 0, n = 8) {
    const base = pos.length / 3
    for (let row = 0; row < 5; row++) {
      const lat = (row - 2) * 0.69
      for (let i = 0; i < n; i++) {
        const X = w * Math.sin((turn * i) / n) * Math.cos(lat),
          Y = h * Math.sin(lat)
        point(
          x + X * Math.cos(a) - Y * Math.sin(a),
          y + Y * Math.cos(a) + X * Math.sin(a),
          z + d * Math.cos(lat) * Math.cos((turn * i) / n),
          shade(k, 0.94 + 0.04 * row)
        )
      }
      if (row) bridge(base + (row - 1) * n, base + row * n, n)
    }
    caps(base, base + 4 * n, n)
  }
  // Raised cutwork. Wind mirrored outlines consistently, bevel the edge and follow the depth of the face.
  function badge(k, loop, z, thick = 0.02, bevel = 0.85, edge = shade(k, 0.63)) {
    let poly = loop.map(([x, y]) => new T.Vector2(x, y))
    if (T.ShapeUtils.isClockWise(poly)) poly.reverse()
    const center = poly.reduce((a, p) => a.add(p), new T.Vector2()).multiplyScalar(1 / poly.length)
    const base = pos.length / 3,
      n = poly.length
    for (const [scale, d, col] of [
      [1, -thick, edge],
      [1, 0, edge],
      [bevel, thick * 0.48, k]
    ]) {
      for (const v of poly) {
        const { x, y } = center.clone().lerp(v, scale)
        point(x, y, (typeof z === 'function' ? z(x, y) : z) + d, col)
      }
    }
    bridge(base, base + n, n)
    bridge(base + n, base + 2 * n, n)
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(poly, [])) {
      ix.push(base + c, base + b, base + a, base + 2 * n + a, base + 2 * n + b, base + 2 * n + c)
    }
  }
  function star(x, y, w, h, depth, k = gold, inset = 0.34) {
    badge(
      k,
      [
        [x, y + h],
        [x + inset * w, y + h * 0.27],
        [x + w, y],
        [x + inset * w, y - h * 0.26],
        [x, y - h],
        [x - inset * w, y - h * 0.26],
        [x - w, y],
        [x - w * inset, y + h * 0.27]
      ],
      depth,
      0.018,
      0.74
    )
  }
  function finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new T.Uint8BufferAttribute(rgb, 3, true))
    g.setIndex(ix)
    g.computeVertexNormals()
    g.computeBoundingBox()
    g.computeBoundingSphere()
    return g
  }
  return { loft, path, bead, badge, star, part, finish }
}

const mirror = (s, pts) => pts.map(([x, ...v]) => [s * x, ...v])

function grin({ badge }, width, y, z, h) {
  const face = (x) => z - 0.62 * x * x
  const rim = [
    [-1, 0.58],
    [-0.73, 0.29],
    [-0.36, 0.38],
    [0, 0.26],
    [0.49, 0.44],
    [0.78, 0.35],
    [1, 0.62],
    [0.88, -0.27],
    [0.51, -0.56],
    [0, -0.68],
    [-0.61, -0.51],
    [-0.9, -0.25]
  ]
  const shape = (points) => points.map(([u, v]) => [u * width, y + v * h])
  badge(ink, shape(rim), face, 0.024, 0.88)
  const enamel = [
    [-0.9, 0.36],
    [-0.57, 0.24],
    [-0.37, 0.27],
    [-0.18, 0.16],
    [0, 0.21],
    [0.32, 0.26],
    [0.52, 0.32],
    [0.77, 0.25],
    [0.93, 0.42],
    [0.79, -0.08],
    [0.54, -0.39],
    [0.29, -0.45],
    [0, -0.5],
    [-0.57, -0.36],
    [-0.81, -0.15]
  ]
  badge(white, shape(enamel), (x) => face(x) + 0.019, 0.012, 0.91, cream)
  badge(
    ink,
    shape([
      [-0.79, 0.17],
      [-0.49, -0.1],
      [-0.31, 0.12],
      [0, -0.17],
      [0.23, 0.12],
      [0.49, -0.06],
      [0.78, 0.17],
      [0.5, -0.22],
      [0.24, -0.04],
      [0, -0.33],
      [-0.32, -0.04],
      [-0.49, -0.22]
    ]),
    (x) => face(x) + 0.034,
    0.005,
    1
  )
}

// A tuft is drawn out of the cheek, rather than pointing radially away from the head.
function mane(m, s, k, pale) {
  const { path } = m
  path(
    shade(k, 0.76),
    mirror(s, [
      [0.26, -0.09, -0.09, 0.12],
      [0.409, -0.12, -0.12, 0.131],
      [0.54, -0.11, -0.12, 0.082],
      [0.67, -0.034, -0.1, 0.004]
    ]),
    9,
    0.97,
    2
  )
  path(
    k,
    mirror(s, [
      [0.22, -0.016, 0.02, 0.134],
      [0.395, 0.01, 0.043, 0.119],
      [0.52, 0.038, 0.032, 0.065],
      [0.605, 0.128, 0.002, 0.004]
    ]),
    9,
    1.04,
    2
  )
  path(
    k,
    mirror(s, [
      [0.265, -0.126, 0.073, 0.116],
      [0.39, -0.174, 0.076, 0.098],
      [0.501, -0.237, 0.046, 0.043],
      [0.58, -0.23, 0.027, 0.004]
    ]),
    8,
    1.05,
    2
  )
  path(
    pale,
    mirror(s, [
      [0.219, -0.145, 0.173, 0.094],
      [0.321, -0.158, 0.169, 0.093],
      [0.39, -0.127, 0.163, 0.049],
      [0.45, -0.074, 0.122, 0.003]
    ]),
    8,
    0.86,
    2
  )
}
function tuftEar(m, s, k, flop = 0) {
  const { loft, path, badge } = m
  loft(
    k,
    [
      [0.151, 0.17, 0.123, 0.262 * s, -0.013, shade(k, 0.6)],
      [0.254, 0.159, 0.125, 0.291 * s, -0.009],
      [0.393, 0.12, 0.091, (0.34 + flop * 0.37) * s, -0.03],
      [0.53, 0.064, 0.043, (0.404 + flop * 0.62) * s, -0.059],
      [0.604, 0.027, 0.023, (0.45 + flop) * s, -0.046],
      [0.625, 0.006, 0.008, (0.47 + flop) * s, -0.027]
    ],
    12
  )
  badge(
    shade(k, 0.49),
    mirror(s, [
      [0.19, 0.24],
      [0.284, 0.398],
      [0.438 + flop, 0.574],
      [0.417 + flop * 0.47, 0.394],
      [0.393, 0.249],
      [0.306, 0.201]
    ]),
    (_, y) => 0.116 - (y - 0.24) * 0.39,
    0.016,
    0.81
  )
  badge(
    cream,
    mirror(s, [
      [0.238, 0.268],
      [0.316, 0.399],
      [0.419 + flop, 0.529],
      [0.386 + flop * 0.4, 0.353],
      [0.344, 0.26]
    ]),
    (_, y) => 0.135 - (y - 0.24) * 0.4,
    0.014,
    0.76,
    0xe49e75
  )
  path(
    cream,
    mirror(s, [
      [0.309, 0.233, 0.125, 0.067],
      [0.339, 0.309, 0.115, 0.048],
      [0.385 + flop * 0.4, 0.366, 0.078, 0.003]
    ]),
    7,
    0.54,
    2
  )
}
function paw(m, x, y, z, s, k, pad, scale = 1, angle = 0) {
  const { part, loft, bead } = m
  part(
    s > 0 ? 'Pata.R' : 'Pata.L',
    x,
    y,
    z,
    () => {
      const u = scale
      loft(
        k,
        [
          [-0.146, 0.055, 0.052],
          [-0.119, 0.121, 0.096],
          [-0.04, 0.147, 0.125],
          [0.043, 0.144, 0.119],
          [0.106, 0.117, 0.089],
          [0.119, 0.069, 0.062]
        ].map((row) => row.map((v) => v * u)),
        12,
        0.88
      )
      for (let i = -1; i <= 1; i++) {
        bead(k, i * 0.083 * u, (0.082 - 0.019 * Math.abs(i)) * u, 0.033 * u, 0.067 * u, 0.082 * u, 0.085 * u, -i * 0.31)
        bead(pad, i * 0.078 * u, (0.086 - 0.017 * Math.abs(i)) * u, 0.114 * u, 0.029 * u, 0.036 * u, 0.017 * u, -i * 0.31, 6)
      }
      bead(pad, 0, -0.038 * u, 0.121 * u, 0.068 * u, 0.045 * u, 0.016 * u)
      for (const j of sides) bead(pad, j * 0.03 * u, -0.021 * u, 0.119 * u, 0.032 * u, 0.036 * u, 0.016 * u, 0, 6)
    },
    angle
  )
}

function steven(m) {
  const { part, loft, path, badge, star, bead } = m
  part(
    'Cabeca',
    0,
    1.784,
    0.01,
    () => {
      loft(
        caramel,
        [
          [-0.339, 0.12, 0.162, 0, 0.115, chestnut],
          [-0.297, 0.228, 0.251, 0, 0.087, chestnut],
          [-0.243, 0.295, 0.292, 0, 0.063],
          [-0.188, 0.35, 0.309, 0, 0.049],
          [-0.058, 0.416, 0.362],
          [0.082, 0.408, 0.35],
          [0.193, 0.357, 0.3, 0, -0.02],
          [0.244, 0.281, 0.235, 0, -0.026, toast],
          [0.28, 0.126, 0.127, 0, -0.04, toast]
        ],
        22,
        0.81
      )
      for (const s of sides) {
        mane(m, s, caramel, toast)
        tuftEar(m, s, caramel)
        path(
          chestnut,
          mirror(s, [
            [0.405, 0.538, -0.042, 0.056],
            [0.458, 0.608, -0.025, 0.043],
            [0.509, 0.643, 0.016, 0.026],
            [0.565, 0.64, 0.043, 0.003]
          ]),
          8,
          0.77,
          2
        )
        path(
          toast,
          mirror(s, [
            [0.25, 0.091, 0.174, 0.116],
            [0.363, 0.116, 0.151, 0.085],
            [0.448, 0.18, 0.122, 0.005]
          ]),
          8,
          0.73,
          2
        )
        // Light muzzle and two dark brush marks extending back from the eye.
        bead(butter, s * 0.104, -0.125, 0.311, 0.148, 0.082, 0.063, -s * 0.15, 12)
        for (let j = 0; j < 2; j++)
          path(
            chestnut,
            mirror(s, [
              [0.31, -0.043 - j * 0.045, 0.251, 0.021],
              [0.381, -0.019 - j * 0.045, 0.199, 0.016],
              [0.439, 0.013 - j * 0.045, 0.157, 0.003]
            ]),
            6,
            0.7
          )
      }
      path(
        toast,
        [
          [-0.172, 0.2, -0.063, 0.07],
          [-0.097, 0.248, 0.083, 0.073],
          [-0.011, 0.236, 0.173, 0.046],
          [0.067, 0.178, 0.27, 0.004]
        ],
        8,
        0.55,
        2
      )
      const face = (x) => 0.371 - 0.85 * x * x
      // The short, half-lidded left eye and the asymmetrical solar mask are deliberately different.
      badge(
        ink,
        [
          [-0.348, 0.092],
          [-0.074, 0.116],
          [-0.064, 0.004],
          [-0.121, -0.078],
          [-0.199, -0.095],
          [-0.273, -0.068],
          [-0.308, -0.015]
        ],
        face,
        0.038,
        0.85
      )
      badge(
        cream,
        [
          [-0.308, 0.081],
          [-0.092, 0.098],
          [-0.086, 0.006],
          [-0.13, -0.059],
          [-0.196, -0.075],
          [-0.254, -0.049]
        ],
        (x) => face(x) + 0.031,
        0.016,
        0.86,
        butter
      )
      bead(0xb76025, -0.162, 0.013, 0.404, 0.043, 0.079, 0.016, -0.14, 10)
      bead(ink, -0.154, 0.01, 0.42, 0.019, 0.063, 0.009, -0.14)
      bead(white, -0.17, 0.041, 0.432, 0.014, 0.016, 0.007, 0, 6)
      path(
        coffee,
        [
          [-0.045, 0.066, 0.389, 0.009],
          [-0.109, 0.101, 0.41, 0.045],
          [-0.234, 0.121, 0.37, 0.055],
          [-0.334, 0.144, 0.281, 0.036],
          [-0.436, 0.198, 0.215, 0.004]
        ],
        9,
        0.8,
        2
      )
      const flare = [
        [0.154, 0.296],
        [0.246, 0.191],
        [0.329, 0.202],
        [0.312, 0.109],
        [0.427, 0.017],
        [0.293, -0.021],
        [0.284, -0.139],
        [0.195, -0.104],
        [0.13, -0.157],
        [0.073, -0.065],
        [-0.023, -0.042],
        [0.015, 0.064],
        [-0.008, 0.154],
        [0.104, 0.162]
      ]
      badge(gold, flare, (x) => 0.414 - 0.83 * x * x, 0.055, 0.84, chestnut)
      star(0.16, 0.054, 0.176, 0.2, 0.456, sun, 0.51)
      star(0.16, 0.054, 0.093, 0.124, 0.476, white, 0.3)
      badge(
        ink,
        [
          [-0.053, -0.074],
          [-0.029, -0.055],
          [0.047, -0.067],
          [0.002, -0.111]
        ],
        0.4,
        0.025,
        0.74
      )
      grin(m, 0.24, -0.202, 0.371, 0.139)
      // Highlights along the nape and layered locks at the rear.
      for (const s of sides)
        path(
          chestnut,
          mirror(s, [
            [0.101, 0.162, -0.257, 0.07],
            [0.163, 0.082, -0.34, 0.052],
            [0.245, 0.019, -0.339, 0.006]
          ]),
          8,
          0.48,
          2
        )
      path(
        toast,
        [
          [0.068, 0.213, -0.143, 0.072],
          [0.032, 0.093, -0.348, 0.066],
          [-0.024, -0.004, -0.367, 0.042],
          [-0.078, -0.065, -0.349, 0.005]
        ],
        8,
        0.5,
        2
      )
    },
    -0.045
  )
  part('Colete', 0, 0, 0, () => {
    loft(
      0x794c32,
      [
        [0.787, 0.226, 0.158],
        [0.831, 0.269, 0.18],
        [0.904, 0.261, 0.183],
        [1.12, 0.237, 0.194],
        [1.291, 0.272, 0.211],
        [1.38, 0.289, 0.187],
        [1.432, 0.201, 0.134],
        [1.48, 0.139, 0.108]
      ],
      18,
      0.75,
      (p, r, a, dx, dz) => {
        if (r < 2) p[1] += (r ? 0.04 : 0.071) * Math.pow(Math.abs(dz), 8)
        if (dz < -0.2) p[3] = shade(p[3], 0.77)
      }
    )
    loft(
      cream,
      [
        [1.323, 0.184, 0.15],
        [1.393, 0.212, 0.177],
        [1.515, 0.14, 0.122]
      ],
      14
    )
    badge(
      cream,
      [
        [-0.171, 1.422],
        [0.177, 1.422],
        [0.005, 1.096]
      ],
      0.198,
      0.033,
      0.93
    )
    for (const s of sides) {
      badge(
        0x9e603b,
        mirror(s, [
          [0.188, 1.462],
          [0.264, 1.361],
          [0.17, 1.322],
          [0.201, 1.27],
          [0.004, 1.061]
        ]),
        (x) => 0.213 - 0.7 * x * x,
        0.029,
        0.87
      )
      badge(
        white,
        mirror(s, [
          [0.048, 1.512],
          [0.17, 1.459],
          [0.121, 1.349],
          [0.008, 1.414]
        ]),
        0.221,
        0.034,
        0.8
      )
      path(
        gold,
        mirror(s, [
          [0.006, 1.072, 0.23, 0.008],
          [0.097, 1.277, 0.224, 0.009],
          [0.184, 1.451, 0.181, 0.007]
        ]),
        6
      )
      path(
        chestnut,
        mirror(s, [
          [0.003, 0.887, 0.192, 0.015],
          [0.16, 0.818, 0.172, 0.016],
          [0.251, 0.813, 0.091, 0.012]
        ]),
        7
      )
    }
    badge(
      charcoal,
      [
        [-0.024, 1.376],
        [-0.045, 1.237],
        [0, 1.154],
        [0.046, 1.237],
        [0.024, 1.376]
      ],
      0.245,
      0.022
    )
    badge(
      ink,
      [
        [0, 1.461],
        [0.068, 1.4],
        [0, 1.325],
        [-0.068, 1.4]
      ],
      0.25,
      0.028
    )
    star(0, 1.398, 0.042, 0.05, 0.273)
    for (const y of [0.926, 1.026]) bead(gold, 0, y, 0.187, 0.018, 0.018, 0.011)
    path(
      gold,
      [
        [0.019, 1.021, 0.198, 0.006],
        [0.088, 0.97, 0.201, 0.006],
        [0.163, 0.963, 0.173, 0.006],
        [0.226, 1.044, 0.139, 0.006]
      ],
      6,
      1,
      3
    )
    badge(
      coffee,
      [
        [0.128, 1.093],
        [0.24, 1.11],
        [0.23, 1.074],
        [0.133, 1.054]
      ],
      (x) => 0.232 - 1.48 * x * x,
      0.017
    )
    path(
      ink,
      [
        [-0.225, 1.012, -0.102, 0.027],
        [0, 1.016, -0.176, 0.027],
        [0.225, 1.012, -0.102, 0.027]
      ],
      8,
      0.48,
      4
    )
    bead(gold, 0, 1.014, -0.195, 0.054, 0.04, 0.014)
    bead(0x45262a, 0, 1.242, -0.194, 0.11, 0.142, 0.026)
    star(0, 1.25, 0.085, 0.121, -0.218, gold)
  })
  for (const s of sides) {
    part(s > 0 ? 'Perna.R' : 'Perna.L', s * 0.133, 0, 0, () => {
      loft(
        0x483134,
        [
          [0.118, 0.138, 0.14, 0.016 * s],
          [0.155, 0.153, 0.163, 0.022 * s],
          [0.201, 0.137, 0.155, 0.016 * s],
          [0.247, 0.142, 0.156, 0.014 * s],
          [0.487, 0.117, 0.134, 0.01 * s, -0.019],
          [0.557, 0.126, 0.138, 0.01 * s, -0.016],
          [0.73, 0.126, 0.153],
          [0.88, 0.133, 0.147]
        ],
        12,
        0.72
      )
      path(
        0x805541,
        mirror(s, [
          [0.157, 0.157, 0, 0.009],
          [0.13, 0.497, 0, 0.009],
          [0.129, 0.797, 0, 0.009]
        ]),
        6,
        1,
        2
      )
      loft(
        coffee,
        [
          [0.003, 0.139, 0.194, 0.026 * s, 0.057, ink],
          [0.035, 0.154, 0.207, 0.026 * s, 0.057, ink],
          [0.052, 0.151, 0.209, 0.026 * s, 0.062, chestnut],
          [0.102, 0.145, 0.187, 0.022 * s, 0.048],
          [0.144, 0.126, 0.131, 0.021 * s, 0.002],
          [0.191, 0.111, 0.122]
        ],
        14,
        0.76
      )
      path(
        0xb77447,
        mirror(s, [
          [-0.086, 0.108, 0.147, 0.012],
          [0.021, 0.134, 0.173, 0.013],
          [0.133, 0.108, 0.147, 0.012]
        ]),
        6,
        1,
        2
      )
    })
    paw(m, 0.5 * s, s > 0 ? 1.018 : 1.141, 0.121, s, toast, 0x743c2c, 0.99, -s * 0.27)
  }
  part('Cauda', 0, 0.774, -0.12, () => {
    path(
      caramel,
      [
        [0, 0, 0, 0.082, chestnut],
        [0.183, -0.116, -0.172, 0.122],
        [0.384, -0.293, -0.272, 0.205],
        [0.613, -0.343, -0.276, 0.243, toast],
        [0.827, -0.288, -0.229, 0.216],
        [1.027, -0.166, -0.139, 0.137],
        [1.144, 0.006, -0.047, 0.065, chestnut],
        [1.18, 0.21, 0.025, 0.004, chestnut]
      ],
      12,
      0.88,
      2
    )
    path(
      toast,
      [
        [0.433, -0.316, -0.248, 0.157],
        [0.694, -0.173, -0.221, 0.166],
        [0.865, -0.058, -0.18, 0.087],
        [0.905, 0.026, -0.137, 0.048],
        [0.895, 0.118, -0.11, 0.003]
      ],
      10,
      0.82,
      2
    )
    path(
      chestnut,
      [
        [0.373, -0.353, -0.209, 0.106],
        [0.57, -0.522, -0.179, 0.143],
        [0.784, -0.621, -0.151, 0.076],
        [0.993, -0.605, -0.128, 0.005]
      ],
      9,
      0.87,
      2
    )
    path(
      caramel,
      [
        [0.349, -0.323, -0.169, 0.108],
        [0.537, -0.476, -0.092, 0.135],
        [0.714, -0.524, -0.063, 0.069],
        [0.84, -0.492, -0.051, 0.004]
      ],
      9,
      0.71,
      2
    )
  })
}

function specter(m) {
  const { part, loft, path, badge, star, bead } = m
  const robe = 0x907c5d,
    warm = 0xb69a6f,
    dusk = 0x513d41
  part('Manto', 0, 0, 0, () => {
    // Scalloped edge and deep flutes, one continuous bell-shaped cloak.
    loft(
      robe,
      [
        [0.018, 0.66, 0.421, 0, -0.016, dusk],
        [0.075, 0.65, 0.425, 0, 0, 0x695449],
        [0.185, 0.425, 0.316],
        [0.357, 0.312, 0.232],
        [0.644, 0.252, 0.224],
        [0.844, 0.279, 0.234],
        [0.96, 0.358, 0.239, 0, 0, warm],
        [1.032, 0.293, 0.194, 0, 0, dusk],
        [1.183, 0.151, 0.139]
      ],
      48,
      1,
      (v, r, a, dx, dz) => {
        const f = (1 + Math.cos(8 * a + r * 0.19)) / 2
        if (r < 4) {
          const gain = [0.48, 0.39, 0.23, 0.15][r] * (f - 0.38)
          v[0] *= 1 + gain
          v[2] *= 1 + gain
          v[1] += (1 - f) * (0.161 - r * 0.038)
        }
        v[3] = shade(v[3], 0.72 + 0.37 * f)
      }
    )
    for (const s of sides) {
      path(
        robe,
        mirror(s, [
          [0.213, 0.889, 0.026, 0.13, dusk],
          [0.302, 0.801, 0.023, 0.137],
          [0.364, 0.616, 0.083, 0.134],
          [0.453, 0.38, 0.131, 0.108],
          [0.51, 0.246, 0.187, 0.064],
          [0.592, 0.194, 0.261, 0.003, dusk]
        ]),
        10,
        0.86,
        2
      )
      path(
        warm,
        mirror(s, [
          [0.113, 1.035, 0.132, 0.094],
          [0.281, 0.957, 0.137, 0.086],
          [0.404, 0.874, 0.176, 0.005]
        ]),
        8,
        0.54,
        2
      )
      path(
        dusk,
        mirror(s, [
          [0.395, 0.409, 0.208, 0.042],
          [0.456, 0.316, 0.26, 0.034],
          [0.466, 0.213, 0.317, 0.004]
        ]),
        7,
        0.8,
        2
      )
    }
    badge(
      dusk,
      [
        [0, 0.644],
        [0.169, 0.934],
        [0, 1.027],
        [-0.17, 0.93]
      ],
      0.238,
      0.07
    )
    star(0, 0.87, 0.074, 0.124, 0.267, lightGold)
    path(
      warm,
      [
        [-0.303, 0.926, -0.107, 0.041],
        [0, 0.777, -0.236, 0.047],
        [0.303, 0.926, -0.107, 0.041]
      ],
      7,
      0.84,
      4
    )
    for (const s of sides)
      path(
        warm,
        mirror(s, [
          [0.247, 0.19, -0.154, 0.082],
          [0.42, 0.131, -0.299, 0.082],
          [0.655, 0.136, -0.481, 0.053],
          [0.756, 0.23, -0.566, 0.004]
        ]),
        7,
        0.9,
        2
      )
  })
  part(
    'Capuz',
    0,
    1.285,
    0,
    () => {
      loft(
        robe,
        [
          [-0.271, 0.155, 0.187, 0, 0.091, dusk],
          [-0.215, 0.303, 0.273, 0, 0.078],
          [-0.087, 0.366, 0.321, 0, 0.045],
          [0.139, 0.403, 0.311, 0, -0.05],
          [0.345, 0.409, 0.283, 0.015, -0.083],
          [0.413, 0.319, 0.231, 0.026, -0.115, warm],
          [0.439, 0.165, 0.121, 0.056, -0.134]
        ],
        18,
        0.72
      )
      path(
        robe,
        [
          [0.031, 0.248, -0.199, 0.156],
          [0.065, 0.276, -0.375, 0.147],
          [0.107, 0.201, -0.51, 0.109],
          [0.199, 0.038, -0.585, 0.065],
          [0.261, 0.025, -0.621, 0.004]
        ],
        9,
        0.92,
        2,
        [0, 1, 0]
      )
      for (const s of sides) {
        path(
          robe,
          mirror(s, [
            [0.167, -0.124, 0.062, 0.114, dusk],
            [0.344, -0.114, 0.07, 0.152],
            [0.485, -0.062, 0.046, 0.087],
            [0.635, 0.012, -0.006, 0.004, warm]
          ]),
          10,
          1,
          2
        )
        path(
          dusk,
          mirror(s, [
            [0.219, -0.163, 0.084, 0.081],
            [0.371, -0.187, 0.071, 0.076],
            [0.511, -0.258, 0.002, 0.004]
          ]),
          7,
          0.74,
          2
        )
      }
      const mask = [
        [-0.376, 0.133],
        [-0.27, 0.183],
        [-0.214, 0.306],
        [-0.112, 0.267],
        [-0.02, 0.365],
        [0.128, 0.306],
        [0.228, 0.31],
        [0.257, 0.193],
        [0.367, 0.139],
        [0.296, 0.078],
        [0.32, -0.055],
        [0.184, -0.08],
        [0, -0.039],
        [-0.306, -0.083],
        [-0.276, 0.026]
      ]
      badge(0xffdf93, mask, (x, y) => 0.37 - 0.54 * x * x - 0.39 * y, 0.057, 0.89, 0x60382d)
      for (const s of sides) {
        path(
          coffee,
          mirror(s, [
            [0.056, 0.004, 0.402, 0.006],
            [0.109, 0.104, 0.361, 0.02],
            [0.15, 0.158, 0.332, 0.018],
            [0.202, 0.114, 0.332, 0.016],
            [0.245, 0.026, 0.36, 0.005]
          ]),
          6,
          0.7,
          2
        )
        for (let j = 0; j < 2; j++)
          path(
            0xe8904e,
            mirror(s, [
              [0.17 + 0.036 * j, 0.003, 0.393, 0.009],
              [0.193 + 0.036 * j, -0.026, 0.401, 0.006]
            ]),
            5
          )
      }
      grin(m, 0.257, -0.152, 0.347, 0.144)
      bead(warm, 0, -0.056, 0.37, 0.06, 0.032, 0.045)
    },
    0.049
  )
}

const lightGold = 0xffe789
function stinger(m) {
  const { part, loft, path, badge, star, bead } = m
  const bronze = 0x967051,
    dark = 0x584039,
    rim = 0xd5a66a
  part('Carapaca', 0, 0, 0, () => {
    loft(
      bronze,
      [
        [0.147, 0.263, 0.37, 0, 0, dark],
        [0.21, 0.37, 0.527],
        [0.374, 0.423, 0.552],
        [0.521, 0.399, 0.491],
        [0.666, 0.312, 0.425],
        [0.716, 0.143, 0.243]
      ],
      16,
      0.83
    )
    for (let i = 0; i < 3; i++) {
      const z = 0.23 - 0.246 * i
      path(
        i === 1 ? rim : bronze,
        [
          [-0.398, 0.397, z, 0.084, dark],
          [-0.291, 0.623, z, 0.159],
          [-0.012, 0.69, z - 0.042, 0.17],
          [0.291, 0.623, z, 0.159],
          [0.398, 0.397, z, 0.084, dark]
        ],
        8,
        0.96,
        2
      )
    }
    for (const s of sides)
      for (let j = 0; j < 3; j++) {
        const z = 0.322 - j * 0.335,
          x = 0.49 - 0.043 * Math.abs(j - 1)
        path(
          dark,
          mirror(s, [
            [0.245, 0.365, z, 0.082],
            [x, 0.309, z, 0.092, bronze],
            [x + 0.036, 0.155, z + 0.047, 0.068],
            [x + 0.099, 0.016, z + 0.148, 0.012, cream]
          ]),
          7,
          0.94,
          2
        )
        if (!j)
          path(
            rim,
            mirror(s, [
              [0.265, 0.335, 0.36, 0.11],
              [0.411, 0.382, 0.436, 0.066],
              [0.522, 0.487, 0.562, 0.004]
            ]),
            7,
            0.83,
            2
          )
      }
  })
  part('Mascara', 0, 0.409, 0.43, () => {
    loft(
      dark,
      [
        [-0.238, 0.134, 0.125],
        [-0.181, 0.277, 0.149],
        [-0.012, 0.316, 0.206],
        [0.167, 0.235, 0.147],
        [0.274, 0.143, 0.092]
      ],
      12,
      0.8
    )
    const shield = [
      [0, 0.381],
      [0.18, 0.204],
      [0.34, 0.177],
      [0.27, 0.015],
      [0.294, -0.163],
      [0.098, -0.124],
      [0, -0.249],
      [-0.118, -0.12],
      [-0.31, -0.142],
      [-0.26, 0.021],
      [-0.327, 0.17],
      [-0.172, 0.19]
    ]
    badge(0xe6b772, shield, (x) => 0.212 - 0.66 * x * x, 0.053, 0.84, coffee)
    star(0, 0.038, 0.285, 0.306, 0.249, ink, 0.42)
    star(0, 0.038, 0.218, 0.24, 0.264, lightGold, 0.51)
    star(0, 0.038, 0.073, 0.161, 0.278, white, 0.23)
    for (const s of sides) {
      path(
        cream,
        mirror(s, [
          [0.189, -0.103, 0.13, 0.05],
          [0.176, -0.194, 0.184, 0.036],
          [0.112, -0.24, 0.199, 0.004]
        ]),
        7,
        0.8,
        2
      )
      bead(ink, s * 0.191, 0.104, 0.198, 0.028, 0.022, 0.021)
    }
  })
  part('Cauda', 0, 0.452, -0.372, () => {
    // Heavy hooked tail curves up out of the abdomen and forward, clear of the mask.
    const spine = [
      [0, 0.006, 0, 0.197],
      [0.116, 0.244, -0.242, 0.24],
      [0.205, 0.597, -0.19, 0.253],
      [0.224, 0.84, 0.083, 0.233],
      [0.173, 0.938, 0.392, 0.193],
      [0.065, 0.92, 0.696, 0.143]
    ]
    path(
      dark,
      spine.map(([x, y, z, r]) => [x, y, z, r * 0.71]),
      11,
      1,
      3,
      [1, 0, 0]
    )
    for (let i = 0; i < spine.length - 1; i++) {
      const a = spine[i],
        b = spine[i + 1]
      const band = (t, k, col) => [...a.map((v, j) => (v + (b[j] - v) * t) * (j === 3 ? k : 1)), col]
      path(
        bronze,
        [
          band(-0.08, 0.88, dark),
          band(0.17, 1.08, bronze),
          band(0.62, 1.06, i === 3 ? rim : bronze),
          band(0.76, 1.03, rim),
          band(1.1, 0.86, dark)
        ],
        10,
        1,
        1,
        [1, 0, 0]
      )
    }
    path(
      cream,
      [
        [0.068, 0.925, 0.674, 0.127, coffee],
        [0.043, 0.911, 0.826, 0.139, gold],
        [-0.012, 0.888, 0.981, 0.096],
        [-0.122, 0.842, 1.177, 0.058],
        [-0.27, 0.74, 1.432, 0.004]
      ],
      9,
      0.92,
      2,
      [1, 0, 0]
    )
  })
}

const fabrics = [
  [0x9352d4, 0x432157, 0xd59bff, 0x70435d],
  [0xecac3d, 0x64352c, 0xffda78, 0x976536],
  [0x6857cb, 0x342760, 0x6fdb83, 0x288975]
]
function puppet(m, i) {
  const { part, path, loft, badge, bead, star } = m
  const [cloth, velvet, accent, patch] = fabrics[i]
  const tilt = [-0.117, 0.094, -0.065][i],
    flip = i === 1 ? -1 : 1
  const height = (s) => 1.387 + s * [0.092, -0.064, 0.13][i]
  const painted = (p, r, a, dx, dz) => {
    if ((dx * flip > 0.04 && r >= 3) || (dx * flip < -0.32 && r < 2)) p[3] = shade(patch, 0.93 + 0.06 * dz)
  }
  part('Tronco', 0, 0, 0, () => {
    loft(
      cloth,
      [
        [0.757, 0.274, 0.157],
        [0.849, 0.249, 0.167],
        [1.047, 0.192, 0.15],
        [1.196, 0.223, 0.176],
        [1.306, 0.288, 0.18],
        [1.401, 0.176, 0.116]
      ],
      14,
      0.84,
      painted
    )
    loft(
      velvet,
      [
        [1.064, 0.32, 0.203],
        [1.282, 0.334, 0.214],
        [1.378, 0.249, 0.194],
        [1.47, 0.187, 0.147, 0, 0, accent]
      ],
      20,
      0.95,
      (p, r, a) => {
        if (!r) p[1] += 0.077 * Math.cos(10 * a) + 0.031 * Math.sin(a * 3)
      }
    )
    path(
      patch,
      [
        [-0.264, 1.33, 0.102, 0.047],
        [0, 1.255, 0.216, 0.069],
        [0.264, 1.33, 0.102, 0.047]
      ],
      8,
      0.7,
      3
    )
    if (i === 0) {
      // A crescent clasp, a ribbon rosette, and a sprig mark the three fabrics.
      path(
        gold,
        [
          [0.04, 1.299, 0.268, 0.003],
          [-0.032, 1.281, 0.272, 0.021],
          [-0.061, 1.233, 0.276, 0.029],
          [-0.03, 1.18, 0.272, 0.022],
          [0.04, 1.171, 0.27, 0.004]
        ],
        7,
        0.8,
        2
      )
      star(0.03, 1.233, 0.036, 0.051, 0.277)
    } else if (i === 1) {
      for (const s of sides)
        path(
          0xa22e32,
          mirror(s, [
            [0, 1.254, 0.271, 0.035],
            [0.103, 1.264, 0.26, 0.077],
            [0.143, 1.286, 0.238, 0.056]
          ]),
          8,
          0.62
        )
      bead(gold, 0, 1.251, 0.289, 0.051, 0.051, 0.029)
    } else {
      for (const s of sides)
        path(
          accent,
          mirror(s, [
            [0, 1.209, 0.27, 0.01],
            [0.067, 1.246, 0.282, 0.042],
            [0.108, 1.311, 0.251, 0.004]
          ]),
          7,
          0.54,
          2
        )
      badge(
        cream,
        [
          [0, 1.244],
          [0.034, 1.19],
          [0, 1.136],
          [-0.034, 1.19]
        ],
        0.278,
        0.023
      )
    }
    loft(
      velvet,
      [
        [0.745, 0.275, 0.164],
        [0.771, 0.281, 0.177, 0, 0, patch],
        [0.804, 0.279, 0.176]
      ],
      16,
      0.77
    )
    for (let j = 0; j < 3; j++)
      path(
        cream,
        [
          [-0.041, 0.81 + 0.07 * j, 0.17, 0.007],
          [0.038, 0.835 + 0.07 * j, 0.173, 0.007]
        ],
        5
      )
  })
  for (const s of sides) {
    const alt = s === flip
    part(s === 1 ? 'Perna.R' : 'Perna.L', s * 0.127, 0, 0, () => {
      loft(
        alt ? cloth : patch,
        [
          [0.076, 0.121, 0.14, 0.038 * s],
          [0.157, 0.139, 0.159, 0.028 * s],
          [0.293, 0.115, 0.134, 0.019 * s],
          [0.407, 0.12, 0.122, 0.013 * s, 0, alt ? patch : cloth],
          [0.465, 0.115, 0.115, 0.014 * s, 0, velvet],
          [0.505, 0.11, 0.108, 0.008 * s, 0, accent],
          [0.621, 0.113, 0.12],
          [0.793, 0.122, 0.126]
        ],
        11,
        0.76
      )
      loft(
        alt ? velvet : cloth,
        [
          [0.005, 0.128, 0.171, 0.042 * s, 0.028, velvet],
          [0.043, 0.143, 0.199, 0.042 * s, 0.045],
          [0.102, 0.139, 0.184, 0.041 * s, 0.034],
          [0.147, 0.131, 0.125, 0.021 * s, 0.002]
        ],
        10,
        0.73
      )
      badge(
        alt ? patch : accent,
        mirror(s, [
          [-0.075, 0.317],
          [0.02, 0.348],
          [0.103, 0.275],
          [0.066, 0.181],
          [-0.051, 0.199]
        ]),
        0.147,
        0.017
      )
      for (let j = -1; j <= 1; j++)
        path(
          cream,
          [
            [0.048 * j, 0.451, 0.116, 0.007],
            [0.048 * j + 0.02, 0.487, 0.111, 0.007]
          ],
          5
        )
    })
    paw(m, 0.52 * s, height(s), 0.088, s, alt ? patch : cloth, velvet, 0.82, s * 0.27)
  }
  part(
    'Cabeca',
    0,
    1.72,
    0.021,
    () => {
      loft(
        cloth,
        [
          [-0.314, 0.166, 0.164, 0, 0.02, velvet],
          [-0.245, 0.293, 0.226, 0, 0.019],
          [-0.127, 0.371, 0.277],
          [0.019, 0.387, 0.302],
          [0.143, 0.35, 0.256],
          [0.231, 0.299, 0.19],
          [0.267, 0.171, 0.127]
        ],
        16,
        0.79,
        painted
      )
      for (const s of sides) {
        const clothSide = s === flip ? patch : cloth
        const bend = (i === 1 ? 0.011 : i === 2 ? 0.107 : 0.064) * (flip === s ? -1 : 1)
        path(
          clothSide,
          mirror(s, [
            [0.217, 0.173, 0, 0.153, velvet],
            [0.27, 0.304, -0.019, 0.142],
            [0.324, 0.448, -0.046, 0.086],
            [0.405 + bend, 0.526, -0.051, 0.041],
            [0.478 + bend, 0.524, -0.016, 0.006]
          ]),
          9,
          0.76,
          2
        )
        path(
          s === flip ? accent : velvet,
          mirror(s, [
            [0.26, 0.263, 0.095, 0.049],
            [0.281, 0.314, 0.089, 0.058],
            [0.326, 0.418, 0.036, 0.032],
            [0.378 + bend * 0.52, 0.486, -0.002, 0.004]
          ]),
          7,
          0.39,
          2
        )
        for (let j = 0; j < 2; j++)
          path(
            clothSide,
            mirror(s, [
              [0.25, -0.054 - j * 0.097, 0.016, 0.106],
              [0.381, -0.06 - j * 0.097, 0.051, 0.078],
              [0.558 - j * 0.043, 0.04 - j * 0.292, 0.047, 0.004]
            ]),
            8,
            0.94,
            2
          )
      }
      // One mismatched button and one embroidered shut eye.
      const s = flip
      // Curved thread follows the domed cheek.
      for (let j = 0; j < 3; j++)
        path(
          accent,
          mirror(s, [
            [0.243 + 0.022 * j, -0.069 + 0.01 * j, 0.234 - 0.019 * j, 0.009],
            [0.268 + 0.022 * j, -0.038 + 0.01 * j, 0.223 - 0.02 * j, 0.009]
          ]),
          5
        )
      bead(ink, -s * 0.158, 0.036, 0.281, 0.14, 0.142, 0.048, 0, 12)
      bead(accent, -s * 0.158, 0.036, 0.314, 0.117, 0.118, 0.038, 0, 12)
      bead(velvet, -s * 0.158, 0.036, 0.339, 0.088, 0.089, 0.021)
      for (const d of sides) {
        path(
          white,
          mirror(s, [
            [-0.204, 0.039 - d * 0.046, 0.36, 0.013],
            [-0.112, 0.039 + d * 0.046, 0.361, 0.013]
          ]),
          6
        )
        path(
          ink,
          mirror(s, [
            [0.072, 0.032 - 0.068 * d, 0.299, 0.018],
            [0.149, 0.043, 0.319, 0.022],
            [0.241, 0.052 + 0.088 * d, 0.267, 0.016]
          ]),
          7
        )
      }
      for (let j = 0; j < 5; j++) {
        const y = 0.087 + 0.035 * j
        path(
          cream,
          [
            [-0.044 + 0.008 * j, y, 0.313 - 1.35 * y * y - 0.007, 0.009],
            [-0.009 + 0.008 * j, y + 0.01, 0.328 - 1.73 * y * y, 0.009],
            [0.025 + 0.009 * j, y + 0.016, 0.303 - 1.78 * y * y, 0.009]
          ],
          5
        )
      }
      bead(ink, 0, -0.058, 0.304, 0.048, 0.031, 0.027)
      path(
        ink,
        [
          [-0.197, -0.111, 0.252, 0.011],
          [-0.088, -0.151, 0.269, 0.011],
          [0.006, -0.163, 0.271, 0.011],
          [0.117, -0.145, 0.267, 0.011],
          [0.23, -0.071, 0.235, 0.01]
        ],
        6,
        1,
        2
      )
      for (let j = -2; j < 3; j++) {
        const x = 0.062 * j,
          y = -0.164 + 1.19 * x * x
        path(
          ink,
          [
            [x - 0.013, y - 0.027, 0.266 - x * x * 0.37, 0.008],
            [x + 0.014, y + 0.028, 0.283 - x * x * 0.56, 0.008]
          ],
          5
        )
      }
      // Repaired seam behind the head.
      for (let j = -2; j <= 2; j++)
        path(
          cream,
          [
            [-0.047, j * 0.065, -0.299 + (j > 0 ? 1.94 : 2.2) * (j * 0.065) ** 2, 0.008],
            [0.001, j * 0.065, -0.312 + (j > 0 ? 2.51 : 1.97) * (j * 0.065) ** 2, 0.008],
            [0.04, j * 0.065 + 0.015, -0.294 + (j > 0 ? 2.64 : 2.01) * (j * 0.065) ** 2, 0.008]
          ],
          5
        )
    },
    tilt
  )
  part('Cauda', 0, 0.771, -0.067, () => {
    const s = i === 1 ? -1 : 1
    path(
      cloth,
      mirror(s, [
        [0, 0, 0, 0.069],
        [0.211, -0.221, -0.239, 0.082],
        [0.37, -0.457, -0.19, 0.085, velvet],
        [0.535, -0.51, -0.17, 0.097, patch],
        [0.681, -0.43, -0.174, 0.088, accent],
        [0.686, -0.26, -0.16, 0.048, patch],
        [0.637, -0.197, -0.16, 0.006, velvet]
      ]),
      8,
      0.91,
      2
    )
  })
  part('Controle', 0, 2.451, 0, () => {
    const a = -tilt * 0.86
    path(
      0xa06941,
      [
        [-0.647, -a * 0.647, 0, 0.046],
        [-0.612, -a * 0.612, 0, 0.075, gold],
        [-0.553, -a * 0.553, 0, 0.059],
        [0.553, a * 0.553, 0, 0.059],
        [0.612, a * 0.612, 0, 0.075, gold],
        [0.647, a * 0.647, 0, 0.046]
      ],
      8,
      0.89
    )
    path(
      0x77472b,
      [
        [0, 0, -0.304, 0.047],
        [0, 0, 0.304, 0.047]
      ],
      7,
      1,
      1,
      [0, 1, 0]
    )
    for (const s of sides) {
      path(
        butter,
        [
          [s * 0.586, s * a * 0.586, 0, 0.009],
          [s * 0.52, height(s) - 2.38, 0.083, 0.009]
        ],
        5
      )
      path(
        butter,
        [
          [s * 0.19, s * a * 0.19, 0, 0.008],
          [s * 0.198, -0.534, -0.046, 0.008]
        ],
        5
      )
      // Outboard leg strings bow out around the hands.
      path(
        0xd5a668,
        [
          [s * 0.608, s * a * 0.608, 0, 0.007],
          [s * 0.714, -1.1, -0.09, 0.007],
          [s * 0.592, -1.706, -0.108, 0.007],
          [s * 0.184, -2.033, -0.055, 0.007]
        ],
        5,
        1,
        3
      )
    }
  })
}
export function figure(i, parts) {
  const m = sculpt(parts)
  if (i === 0) steven(m)
  else if (i === 1) specter(m)
  else if (i === 2) stinger(m)
  else puppet(m, i - 3)
  return m.finish()
}
