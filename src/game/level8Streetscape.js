// level8Streetscape.js — Soweto street look for Level 8: rows of matchbox houses
// facing the road, sand-and-grass yards, boundary walls, pavements with kerbs,
// street lights and trees. Everything merges into one mesh per material so a
// whole street costs ~35 draw calls on a phone.

import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {
  canvasTexture,
  concreteTexture,
  corrugatedPaint,
  faceBrickTexture,
  grime,
  makeRand,
} from './level8Township.js'

/** Faded plaster colours seen on Soweto houses (cream, salmon, butter, mint, sky, peach). */
const WALL_TINTS = [0xe8dcc2, 0xdba28c, 0xe5cd8e, 0xbfcfab, 0xafc4d3, 0xeee9df, 0xd9b79c, 0xcdb9a5]
/** Rusted red, faded red, zinc grey, brown, blue-grey and ochre roofs. */
const ROOF_TINTS = [0x9a4a33, 0xb35a42, 0x8e9397, 0x705646, 0x6a8288, 0xa86a3e]
const DOOR_TINTS = [0x5a3a22, 0x2e3134, 0x7a2e24, 0x2d4a5e]

/** Road-facing lot size: 10 m of street frontage, 12 m deep. */
export const LOT_FRONTAGE = 10
export const LOT_DEPTH = 12

// ---------------------------------------------------------------------------
// Textures
// ---------------------------------------------------------------------------

function plasterTexture() {
  const rand = makeRand(201)
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f3f1ec'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 60; i++) {
      const v = 215 + rand() * 40
      ctx.fillStyle = `rgba(${v}, ${v - 4}, ${v - 10}, 0.35)`
      ctx.beginPath()
      ctx.ellipse(rand() * w, rand() * h, 6 + rand() * 30, 4 + rand() * 20, rand() * 3, 0, Math.PI * 2)
      ctx.fill()
    }
    // rising damp along the bottom
    const damp = ctx.createLinearGradient(0, h * 0.72, 0, h)
    damp.addColorStop(0, 'rgba(120, 100, 80, 0)')
    damp.addColorStop(1, 'rgba(110, 88, 66, 0.55)')
    ctx.fillStyle = damp
    ctx.fillRect(0, h * 0.72, w, h * 0.28)
    ctx.strokeStyle = 'rgba(80, 70, 60, 0.35)'
    ctx.lineWidth = 1
    for (let i = 0; i < 5; i++) {
      let x = rand() * w
      let y = rand() * h
      ctx.beginPath()
      ctx.moveTo(x, y)
      for (let k = 0; k < 5; k++) {
        x += (rand() - 0.5) * 18
        y += 4 + rand() * 10
        ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
    grime(ctx, w, h, rand, { streaks: 6, bottom: 0.12 })
  })
}

function sandTexture() {
  const rand = makeRand(303)
  return canvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#a88f6c'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = `rgba(${120 + rand() * 40}, ${98 + rand() * 30}, ${70 + rand() * 20}, 0.35)`
        ctx.beginPath()
        ctx.ellipse(rand() * w, rand() * h, 10 + rand() * 40, 6 + rand() * 24, rand() * 3, 0, Math.PI * 2)
        ctx.fill()
      }
      for (let i = 0; i < 1600; i++) {
        const v = rand()
        ctx.fillStyle = v > 0.5 ? 'rgba(230,215,190,0.35)' : 'rgba(70,55,40,0.3)'
        ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2)
      }
    },
    { repeat: [1, 1] }
  )
}

function grassTexture() {
  const rand = makeRand(404)
  return canvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#5f6b37'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 30; i++) {
        // dry winter-veld patches
        ctx.fillStyle = `rgba(${150 + rand() * 40}, ${135 + rand() * 30}, ${80 + rand() * 20}, 0.35)`
        ctx.beginPath()
        ctx.ellipse(rand() * w, rand() * h, 8 + rand() * 30, 6 + rand() * 20, rand() * 3, 0, Math.PI * 2)
        ctx.fill()
      }
      for (let i = 0; i < 2600; i++) {
        const g = 80 + rand() * 70
        ctx.strokeStyle = `rgba(${g * 0.75}, ${g}, ${g * 0.45}, 0.55)`
        const x = rand() * w
        const y = rand() * h
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + (rand() - 0.5) * 3, y - 3 - rand() * 5)
        ctx.stroke()
      }
    },
    { repeat: [1, 1] }
  )
}

function pavingTexture() {
  const rand = makeRand(505)
  return canvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#9d988f'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 900; i++) {
        const v = 120 + rand() * 60
        ctx.fillStyle = `rgba(${v}, ${v - 2}, ${v - 8}, 0.4)`
        ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2)
      }
      // 1 m concrete slabs
      ctx.strokeStyle = 'rgba(50, 48, 44, 0.55)'
      ctx.lineWidth = 2
      for (let y = 0; y <= h; y += 128) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(w, y)
        ctx.stroke()
      }
      for (let x = 0; x <= w; x += 128) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, h)
        ctx.stroke()
      }
      // cracks + dirt
      ctx.strokeStyle = 'rgba(40, 36, 30, 0.4)'
      ctx.lineWidth = 1
      for (let i = 0; i < 4; i++) {
        let x = rand() * w
        let y = rand() * h
        ctx.beginPath()
        ctx.moveTo(x, y)
        for (let k = 0; k < 4; k++) {
          x += (rand() - 0.5) * 30
          y += (rand() - 0.5) * 30
          ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = 'rgba(110, 90, 60, 0.25)'
        ctx.beginPath()
        ctx.ellipse(rand() * w, rand() * h, 8 + rand() * 20, 5 + rand() * 12, 0, 0, Math.PI * 2)
        ctx.fill()
      }
    },
    { repeat: [1, 1] }
  )
}

/** Steel palisade fence with spiked tops; transparent gaps via alphaTest. */
function palisadeTexture() {
  return canvasTexture(
    128,
    128,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = '#ffffff'
      const pitch = w / 7
      for (let i = 0; i < 7; i++) {
        const x = i * pitch + pitch * 0.3
        const bw = pitch * 0.4
        ctx.fillRect(x, 14, bw, h - 14)
        ctx.beginPath()
        ctx.moveTo(x - 1, 14)
        ctx.lineTo(x + bw / 2, 0)
        ctx.lineTo(x + bw + 1, 14)
        ctx.fill()
      }
      ctx.fillRect(0, 26, w, 6)
      ctx.fillRect(0, h - 22, w, 6)
    },
    { repeat: [1, 1] }
  )
}

/**
 * 2×2 atlas of potholes on a transparent background: alligator cracking, a sunken
 * ring, a broken hole full of rubble and dirt. Cell 3 is filled with rainwater.
 */
function potholeAtlasTexture() {
  const rand = makeRand(909)
  return canvasTexture(1024, 1024, (ctx) => {
    ctx.clearRect(0, 0, 1024, 1024)
    for (let cell = 0; cell < 4; cell++) {
      const ox = (cell % 2) * 512
      const oy = Math.floor(cell / 2) * 512
      const cx = ox + 256
      const cy = oy + 256
      const wet = cell === 3
      ctx.save()
      ctx.beginPath()
      ctx.rect(ox, oy, 512, 512)
      ctx.clip()

      // sunken, darker asphalt around the hole
      const ring = ctx.createRadialGradient(cx, cy, 60, cx, cy, 230)
      ring.addColorStop(0, 'rgba(38, 36, 33, 0.55)')
      ring.addColorStop(0.55, 'rgba(45, 43, 40, 0.25)')
      ring.addColorStop(1, 'rgba(45, 43, 40, 0)')
      ctx.fillStyle = ring
      ctx.fillRect(ox, oy, 512, 512)

      // alligator cracking spreading outwards
      for (let i = 0; i < 26; i++) {
        let a = rand() * Math.PI * 2
        let r = 70 + rand() * 50
        let x = cx + Math.cos(a) * r
        let y = cy + Math.sin(a) * r
        ctx.beginPath()
        ctx.moveTo(x, y)
        const steps = 4 + ((rand() * 6) | 0)
        for (let k = 0; k < steps; k++) {
          a += (rand() - 0.5) * 1.1
          const len = 14 + rand() * 30
          x += Math.cos(a) * len
          y += Math.sin(a) * len
          ctx.lineTo(x, y)
        }
        const fade = 0.35 + rand() * 0.45
        ctx.strokeStyle = `rgba(18, 16, 14, ${fade})`
        ctx.lineWidth = 1.2 + rand() * 2.4
        ctx.stroke()
      }

      // the hole: irregular broken outline
      const pts = []
      const n = 16
      const base = 92 + rand() * 30
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2
        const r = base * (0.72 + rand() * 0.45)
        pts.push([cx + Math.cos(a) * r * 1.15, cy + Math.sin(a) * r * 0.9])
      }
      const outline = () => {
        ctx.beginPath()
        pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
        ctx.closePath()
      }
      outline()
      ctx.fillStyle = '#26221e'
      ctx.fill()
      ctx.save()
      outline()
      ctx.clip()
      if (wet) {
        const water = ctx.createLinearGradient(cx - 120, cy - 120, cx + 120, cy + 120)
        water.addColorStop(0, '#6f8494')
        water.addColorStop(0.5, '#3a4a55')
        water.addColorStop(1, '#25313a')
        ctx.fillStyle = water
        ctx.fillRect(cx - 200, cy - 200, 400, 400)
        ctx.strokeStyle = 'rgba(210, 225, 235, 0.35)'
        ctx.lineWidth = 2
        for (let i = 0; i < 4; i++) {
          ctx.beginPath()
          ctx.ellipse(cx + (rand() - 0.5) * 60, cy + (rand() - 0.5) * 40, 14 + i * 16, 8 + i * 9, 0, 0, Math.PI * 2)
          ctx.stroke()
        }
      } else {
        // dirt and broken asphalt chunks
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = `rgba(${120 + rand() * 40}, ${88 + rand() * 25}, ${52 + rand() * 20}, 0.55)`
          ctx.beginPath()
          ctx.ellipse(cx + (rand() - 0.5) * 160, cy + (rand() - 0.5) * 120, 14 + rand() * 30, 10 + rand() * 18, rand() * 3, 0, Math.PI * 2)
          ctx.fill()
        }
        for (let i = 0; i < 16; i++) {
          const x = cx + (rand() - 0.5) * 170
          const y = cy + (rand() - 0.5) * 130
          const s = 12 + rand() * 24
          const v = 55 + rand() * 50
          ctx.beginPath()
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * Math.PI * 2 + rand() * 0.6
            const rr = s * (0.6 + rand() * 0.5)
            const px = x + Math.cos(a) * rr
            const py = y + Math.sin(a) * rr
            if (k) ctx.lineTo(px, py)
            else ctx.moveTo(px, py)
          }
          ctx.closePath()
          ctx.fillStyle = `rgb(${v}, ${v - 3}, ${v - 6})`
          ctx.fill()
          ctx.strokeStyle = 'rgba(190, 186, 176, 0.45)'
          ctx.lineWidth = 1.5
          ctx.stroke()
        }
      }
      // inner shadow under the broken lip
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)'
      ctx.lineWidth = 16
      outline()
      ctx.stroke()
      ctx.restore()
      // broken, lighter asphalt lip
      ctx.lineWidth = 5
      for (let i = 0; i < n; i++) {
        if (rand() < 0.3) continue
        const [x0, y0] = pts[i]
        const [x1, y1] = pts[(i + 1) % n]
        ctx.strokeStyle = `rgba(${150 + rand() * 40}, ${146 + rand() * 40}, ${138 + rand() * 40}, 0.7)`
        ctx.beginPath()
        ctx.moveTo(x0, y0)
        ctx.lineTo(x1, y1)
        ctx.stroke()
      }
      ctx.restore()
    }
  })
}

// ---------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------

function flat(g) {
  let out = g
  if (g.index) {
    out = g.toNonIndexed()
    g.dispose()
  }
  for (const name of Object.keys(out.attributes)) {
    if (name !== 'position' && name !== 'normal' && name !== 'uv') out.deleteAttribute(name)
  }
  return out
}

function bx(w, h, d, x, y, z) {
  return new THREE.BoxGeometry(w, h, d).translate(x, y, z)
}

function scaleUV(g, su, sv) {
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv)
  return g
}

/** Flat ground quad lying on XZ, UVs scaled so 1 texture tile = `tile` metres. */
function groundQuad(w, d, x, y, z, tile = 4) {
  const g = new THREE.PlaneGeometry(w, d)
  scaleUV(g, w / tile, d / tile)
  g.rotateX(-Math.PI / 2)
  g.translate(x, y, z)
  return g
}

/** Irregular blob (grass patch) on XZ. */
function patchGeo(rx, rz, x, y, z, rand) {
  const g = new THREE.CircleGeometry(1, 14)
  const p = g.attributes.position
  for (let i = 1; i < p.count; i++) {
    const k = 0.72 + rand() * 0.42
    p.setXY(i, p.getX(i) * k, p.getY(i) * k)
  }
  g.scale(rx, rz, 1)
  scaleUV(g, rx / 2, rz / 2)
  g.rotateX(-Math.PI / 2)
  g.translate(x, y, z)
  return g
}

/**
 * Hip (or gable) roof, eaves at y = 0. `a` = half-width (x), `b` = half-depth (z), a ≥ b.
 * Corrugation runs down the slope.
 */
function roofGeo(a, b, rise, gable) {
  const L = gable ? a : Math.max(0.05, a - b)
  const c0 = [-a, 0, -b]
  const c1 = [a, 0, -b]
  const c2 = [a, 0, b]
  const c3 = [-a, 0, b]
  const r0 = [-L, rise, 0]
  const r1 = [L, rise, 0]
  const pos = []
  const uv = []
  const side = (tri) => {
    for (const v of tri) {
      pos.push(...v)
      uv.push(v[0] * 0.3, (b - Math.abs(v[2])) * 0.3 + v[1] * 0.3)
    }
  }
  const end = (tri) => {
    for (const v of tri) {
      pos.push(...v)
      uv.push(v[2] * 0.3, (a - Math.abs(v[0])) * 0.3)
    }
  }
  side([c3, c2, r1])
  side([c3, r1, r0])
  side([c1, c0, r0])
  side([c1, r0, r1])
  if (!gable) {
    end([c2, c1, r1])
    end([c0, c3, r0])
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}

/** Triangular gable wall infill on both short ends of a house. */
function gableEndsGeo(hw, hd, rise) {
  const pos = []
  const uv = []
  const push = (v) => {
    pos.push(...v)
    uv.push(v[2] * 0.25 + 0.5, v[1] * 0.25)
  }
  // +x end: winding gives +x normal
  for (const v of [[hw, 0, hd], [hw, 0, -hd], [hw, rise, 0]]) push(v)
  for (const v of [[-hw, 0, -hd], [-hw, 0, hd], [-hw, rise, 0]]) push(v)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}

// ---------------------------------------------------------------------------
// Builder
// ---------------------------------------------------------------------------

/**
 * @param {{ rand: () => number, addSolid: (x: number, z: number, hw: number, hd: number, h: number) => void }} opts
 */
export function createStreetscape({ rand, addSolid }) {
  const textures = []
  const tex = (t) => {
    textures.push(t)
    return t
  }
  const plaster = tex(plasterTexture())
  const roofTex = tex(corrugatedPaint('#d6d6d6', 61))
  roofTex.wrapS = roofTex.wrapT = THREE.RepeatWrapping
  const zincTex = tex(corrugatedPaint('#8b8f91', 62))
  zincTex.wrapS = zincTex.wrapT = THREE.RepeatWrapping
  const brickTex = tex(faceBrickTexture())
  const concTex = tex(concreteTexture(71))
  const sandTex = tex(sandTexture())
  const grassTex = tex(grassTexture())
  const paveTex = tex(pavingTexture())
  const palTex = tex(palisadeTexture())

  const m = {
    walls: WALL_TINTS.map((color) => new THREE.MeshStandardMaterial({ color, map: plaster, roughness: 0.93 })),
    brick: new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.92 }),
    roofs: ROOF_TINTS.map(
      (color) =>
        new THREE.MeshStandardMaterial({
          color,
          map: roofTex,
          roughness: 0.55,
          metalness: 0.35,
          side: THREE.DoubleSide,
        })
    ),
    trim: new THREE.MeshStandardMaterial({ color: 0xe9e5dc, roughness: 0.6 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x2a3640, roughness: 0.12, metalness: 0.35 }),
    doors: DOOR_TINTS.map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.7 })),
    steel: new THREE.MeshStandardMaterial({ color: 0x34383b, roughness: 0.5, metalness: 0.5 }),
    concrete: new THREE.MeshStandardMaterial({ map: concTex, roughness: 0.95 }),
    precast: new THREE.MeshStandardMaterial({ color: 0xc7c1b6, map: concTex, roughness: 0.95 }),
    palisade: new THREE.MeshStandardMaterial({
      color: 0x3f474b,
      map: palTex,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      roughness: 0.5,
      metalness: 0.45,
    }),
    zinc: new THREE.MeshStandardMaterial({
      map: zincTex,
      roughness: 0.6,
      metalness: 0.4,
      side: THREE.DoubleSide,
    }),
    sand: new THREE.MeshStandardMaterial({ map: sandTex, roughness: 1 }),
    grass: new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 }),
    paving: new THREE.MeshStandardMaterial({ map: paveTex, roughness: 0.95 }),
    kerb: new THREE.MeshStandardMaterial({ color: 0xb4afa6, map: concTex, roughness: 0.9 }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 1 }),
    leaves: [0x3d5a2b, 0x506b33, 0x5d6e2f].map(
      (color) => new THREE.MeshStandardMaterial({ color, roughness: 1 })
    ),
    tank: new THREE.MeshStandardMaterial({ color: 0x2f4a33, roughness: 0.6 }),
    bulb: new THREE.MeshStandardMaterial({ color: 0xfff2c4, emissive: 0xffd27a, emissiveIntensity: 1.1 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xf6f2e0, emissive: 0xfff0c8, emissiveIntensity: 0.9 }),
    pole: new THREE.MeshStandardMaterial({ color: 0x8d9297, roughness: 0.45, metalness: 0.6 }),
    clothes: [0xc9473a, 0x3679b3, 0xe9c44c, 0xe5ddd0].map(
      (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, side: THREE.DoubleSide })
    ),
    line: new THREE.MeshStandardMaterial({ color: 0x383b3c, roughness: 0.8 }),
  }
  const pick = (arr) => arr[(rand() * arr.length) | 0]

  /** @type {Map<THREE.Material, THREE.BufferGeometry[]>} */
  const buckets = new Map()
  const emit = (mat, geo, matrix) => {
    const g = flat(geo)
    if (matrix) g.applyMatrix4(matrix)
    if (!buckets.has(mat)) buckets.set(mat, [])
    buckets.get(mat).push(g)
  }

  const tmpV = new THREE.Vector3()
  /** Local AABB → world collider. Only quarter-turn rotations are used. */
  const solid = (matrix, ry, lx, lz, hw, hd, h) => {
    tmpV.set(lx, 0, lz).applyMatrix4(matrix)
    const quarter = Math.abs(Math.sin(ry)) > 0.5
    addSolid(tmpV.x, tmpV.z, quarter ? hd : hw, quarter ? hw : hd, h)
  }

  const frame = (x, z, ry) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z)

  /** Matchbox house, front facing local +Z, centred on the origin. Returns the door x. */
  const house = (M, ry, { w, d, h }) => {
    const brick = rand() < 0.22
    const wallMat = brick ? m.brick : pick(m.walls)
    emit(wallMat, bx(w, h, d, 0, h / 2, 0), M)
    emit(m.concrete, bx(w + 0.1, 0.32, d + 0.1, 0, 0.16, 0), M)

    const gable = rand() < 0.3
    const rise = 1.0 + rand() * 0.5
    const o = 0.38
    emit(pick(m.roofs), roofGeo(w / 2 + o, d / 2 + o, rise, gable).translate(0, h, 0), M)
    if (gable) emit(wallMat, gableEndsGeo(w / 2, d / 2, rise).translate(0, h, 0), M)
    // fascia board along the front eave
    emit(m.trim, bx(w + 2 * o, 0.16, 0.04, 0, h - 0.02, d / 2 + o), M)

    const F = d / 2
    const doorX = (rand() < 0.5 ? -1 : 1) * w * (0.1 + rand() * 0.14)
    emit(pick(m.doors), bx(0.9, 2.05, 0.06, doorX, 1.03, F + 0.03), M)
    emit(m.trim, bx(1.06, 2.15, 0.04, doorX, 1.075, F + 0.015), M)
    if (rand() < 0.5) {
      // steel security gate in front of the door
      for (let i = 0; i < 5; i++) emit(m.steel, bx(0.025, 2.0, 0.025, doorX - 0.36 + i * 0.18, 1.03, F + 0.09), M)
    }
    emit(m.concrete, bx(1.9, 0.16, 1.1, doorX, 0.08, F + 0.55), M)
    emit(m.bulb, bx(0.14, 0.14, 0.1, doorX, 2.35, F + 0.06), M)

    const bars = rand() < 0.65
    const xs = [-w / 2 + 1.25, w / 2 - 1.25, 0].filter((x) => Math.abs(x - doorX) > 1.35)
    for (const wx of xs.slice(0, w > 8 ? 3 : 2)) {
      emit(m.trim, bx(1.36, 1.12, 0.05, wx, 1.55, F + 0.025), M)
      emit(m.glass, bx(1.2, 0.96, 0.04, wx, 1.55, F + 0.04), M)
      emit(m.trim, bx(0.05, 0.96, 0.05, wx, 1.55, F + 0.05), M)
      emit(m.concrete, bx(1.45, 0.07, 0.16, wx, 0.96, F + 0.07), M)
      if (bars) for (let i = 0; i < 6; i++) emit(m.steel, bx(0.022, 0.96, 0.022, wx - 0.55 + i * 0.22, 1.55, F + 0.09), M)
    }
    for (const sx of [-1, 1]) {
      emit(m.trim, bx(0.05, 1.0, 1.1, sx * (w / 2 + 0.02), 1.55, -d * 0.1), M)
      emit(m.glass, bx(0.04, 0.86, 0.96, sx * (w / 2 + 0.04), 1.55, -d * 0.1), M)
    }
    if (rand() < 0.25) {
      const dish = new THREE.CylinderGeometry(0.34, 0.3, 0.05, 10).rotateX(-1.0).translate(w * 0.3, h + 0.45, F + 0.1)
      emit(m.trim, dish, M)
      emit(m.steel, bx(0.04, 0.5, 0.04, w * 0.3, h + 0.15, F + 0.05), M)
    }
    solid(M, ry, 0, 0, w / 2, d / 2, h)
    return doorX
  }

  const tree = (M, ry, x, z) => {
    const th = 2.2 + rand() * 1.2
    emit(m.trunk, new THREE.CylinderGeometry(0.1, 0.17, th, 6).translate(x, th / 2, z), M)
    const leaf = pick(m.leaves)
    for (let i = 0; i < 3; i++) {
      const r = 1.1 + rand() * 0.8
      const g = new THREE.IcosahedronGeometry(r, 1).scale(1, 0.72, 1)
      g.translate(x + (rand() - 0.5) * 1.4, th + 0.4 + rand() * 0.9, z + (rand() - 0.5) * 1.4)
      emit(leaf, g, M)
    }
    solid(M, ry, x, z, 0.2, 0.2, th)
  }

  const jojo = (M, ry, x, z) => {
    emit(m.concrete, bx(1.5, 0.5, 1.5, x, 0.25, z), M)
    emit(m.tank, new THREE.CylinderGeometry(0.62, 0.68, 1.5, 12).translate(x, 1.25, z), M)
    emit(m.tank, new THREE.CylinderGeometry(0.2, 0.2, 0.12, 8).translate(x, 2.06, z), M)
    solid(M, ry, x, z, 0.75, 0.75, 2)
  }

  const washingLine = (M, x0, x1, z) => {
    emit(m.line, bx(0.07, 1.9, 0.07, x0, 0.95, z), M)
    emit(m.line, bx(0.07, 1.9, 0.07, x1, 0.95, z), M)
    emit(m.line, bx(x1 - x0, 0.03, 0.03, (x0 + x1) / 2, 1.86, z), M)
    const n = Math.max(2, Math.floor((x1 - x0) / 0.7))
    for (let i = 0; i < n; i++) {
      const cx = x0 + 0.35 + i * ((x1 - x0 - 0.7) / Math.max(1, n - 1))
      const ch = 0.45 + rand() * 0.35
      emit(pick(m.clothes), new THREE.PlaneGeometry(0.42, ch).translate(cx, 1.84 - ch / 2, z), M)
    }
  }

  /** Grass patches scattered over a local rectangle. */
  const grassPatches = (M, x0, x1, z0, z1, count) => {
    for (let i = 0; i < count; i++) {
      const rx = 0.7 + rand() * 1.6
      const rz = 0.6 + rand() * 1.3
      const x = x0 + rx + rand() * Math.max(0.01, x1 - x0 - 2 * rx)
      const z = z0 + rz + rand() * Math.max(0.01, z1 - z0 - 2 * rz)
      emit(m.grass, patchGeo(rx, rz, x, 0.036, z, rand), M)
    }
  }

  /** Front boundary with a gate gap, plus one side wall. Lot-local: front at z = +D/2. */
  const boundary = (M, ry, gateX, kind) => {
    const L = LOT_FRONTAGE
    const D = LOT_DEPTH
    const zf = D / 2 - 0.1
    const gx = Math.max(-L / 2 + 1, Math.min(L / 2 - 1, gateX))
    const segs = [
      [-L / 2, gx - 0.75],
      [gx + 0.75, L / 2],
    ].filter(([a, b]) => b - a > 0.2)
    for (const [a, b] of segs) {
      const len = b - a
      const cx = (a + b) / 2
      if (kind === 'brick') {
        emit(m.brick, bx(len, 1.1, 0.22, cx, 0.55, zf), M)
        emit(m.concrete, bx(len + 0.04, 0.08, 0.28, cx, 1.14, zf), M)
        emit(m.brick, bx(0.36, 1.35, 0.36, a + 0.18, 0.675, zf), M)
        emit(m.brick, bx(0.36, 1.35, 0.36, b - 0.18, 0.675, zf), M)
      } else if (kind === 'precast') {
        emit(m.precast, bx(len, 1.7, 0.08, cx, 0.85, zf), M)
        for (let p = a; p <= b + 0.01; p += Math.max(0.5, len / Math.ceil(len / 2))) {
          emit(m.precast, bx(0.16, 1.8, 0.16, p, 0.9, zf), M)
        }
      } else if (kind === 'palisade') {
        const g = new THREE.PlaneGeometry(len, 1.8)
        scaleUV(g, len, 1)
        emit(m.palisade, g.translate(cx, 0.9, zf), M)
        emit(m.steel, bx(0.08, 1.85, 0.08, a + 0.04, 0.925, zf), M)
        emit(m.steel, bx(0.08, 1.85, 0.08, b - 0.04, 0.925, zf), M)
      } else if (kind === 'zinc') {
        const g = new THREE.PlaneGeometry(len, 1.8)
        scaleUV(g, len / 2, 1)
        emit(m.zinc, g.translate(cx, 0.9, zf), M)
        emit(m.trunk, bx(0.09, 1.9, 0.09, a + 0.05, 0.95, zf - 0.06), M)
        emit(m.trunk, bx(0.09, 1.9, 0.09, b - 0.05, 0.95, zf - 0.06), M)
      }
      if (kind !== 'none') solid(M, ry, cx, zf, len / 2, 0.12, 1.5)
    }
    if (kind === 'brick' || kind === 'precast') {
      const mat = kind === 'brick' ? m.brick : m.precast
      emit(mat, bx(0.18, 1.2, D - 0.4, -L / 2 + 0.09, 0.6, -0.2), M)
      solid(M, ry, -L / 2 + 0.09, -0.2, 0.12, (D - 0.4) / 2, 1.2)
    }
  }

  const porchSpots = []

  /**
   * A road-facing plot. (cx, cz) is the plot centre; ry turns plot-local +Z toward the road.
   * Plot-local: frontage along X (LOT_FRONTAGE), depth along Z (LOT_DEPTH), front at +Z.
   */
  const addLot = (cx, cz, ry) => {
    const L = LOT_FRONTAGE
    const D = LOT_DEPTH
    const M = frame(cx, cz, ry)
    const lawn = rand() < 0.22
    emit(lawn ? m.grass : m.sand, groundQuad(L - 0.05, D, 0, 0.026, 0), M)
    if (!lawn && rand() < 0.75) grassPatches(M, -L / 2, L / 2, -D / 2, D / 2, 1 + ((rand() * 3) | 0))
    // verge between the wall and the pavement
    emit(rand() < 0.7 ? m.grass : m.sand, groundQuad(L, 1.5, 0, 0.03, D / 2 + 0.75), M)

    const w = 6.6 + rand() * 1.9
    const d = Math.min(w - 0.4, 5.6 + rand() * 1.4)
    const h = 2.7 + rand() * 0.5
    const yf = Math.min(3.6 + rand() * 1.4, D - d - 0.6)
    const hz = D / 2 - yf - d / 2
    const hx = (rand() - 0.5) * (L - w - 1.4)
    const HM = M.clone().multiply(new THREE.Matrix4().makeTranslation(hx, 0, hz))
    const doorX = house(HM, ry, { w, d, h })
    tmpV.set(hx + doorX, 2.35, hz + d / 2 + 0.6).applyMatrix4(M)
    porchSpots.push({ x: tmpV.x, z: tmpV.z })

    const r = rand()
    const kind = r < 0.3 ? 'brick' : r < 0.5 ? 'precast' : r < 0.72 ? 'palisade' : r < 0.86 ? 'zinc' : 'none'
    boundary(M, ry, hx + doorX, kind)

    const front = D / 2 - 0.6
    const extras = rand()
    if (extras < 0.38) {
      const side = hx + doorX > 0 ? -1 : 1
      tree(M, ry, side * (L / 2 - 1.2), front - 1.2)
    } else if (extras < 0.6) {
      washingLine(M, -L / 2 + 0.8, -L / 2 + 0.8 + Math.min(3.4, L - 2), front - 1.6)
    }
    if (rand() < 0.3) {
      const sx = hx + w / 2 + 0.95 < L / 2 - 0.5 ? hx + w / 2 + 0.85 : hx - w / 2 - 0.85
      if (Math.abs(sx) < L / 2 - 0.6) jojo(M, ry, sx, hz - d * 0.2)
    }
  }

  /** Back-street house (no road frontage): house + sand/grass yard in front. Front faces +Z. */
  const addBackHouse = (x, z, w, d, h) => {
    const M = frame(x, z, 0)
    const dd = Math.min(d, w - 0.4)
    emit(m.sand, groundQuad(w + 4, dd + 7, 0, 0.022, 1.2), M)
    if (rand() < 0.7) grassPatches(M, -w / 2 - 1.5, w / 2 + 1.5, dd / 2, dd / 2 + 4.5, 1 + ((rand() * 2) | 0))
    house(M, 0, { w, d: dd, h })
    if (rand() < 0.25) tree(M, 0, (rand() < 0.5 ? -1 : 1) * (w / 2 + 1.3), dd / 2 + 2.2)
    else if (rand() < 0.3) jojo(M, 0, w / 2 + 0.9, -dd * 0.2)
    // backyard shack (a rented "backroom") behind about half the houses
    if (dd <= 7.6 && rand() < 0.5) {
      const sw = 2.6 + rand() * 0.6
      const sd = 2.0 + rand() * 0.4
      const sx = (rand() < 0.5 ? -1 : 1) * Math.max(0, w / 2 - sw / 2 - 0.2)
      const sz = -dd / 2 - sd / 2 - 0.35
      shackAt(M.clone().multiply(new THREE.Matrix4().makeTranslation(sx, 0, sz)), 0, sw, sd, 2.0 + rand() * 0.3)
    }
  }

  /** Pavement + kerb strip. Axis 'z': runs along z at x = cx. Axis 'x': runs along x at z = cz. */
  /**
   * Pothole decal on the road plus loose asphalt chunks in dry ones.
   * `size` is the width of the cracked patch (the hole itself is ~40% of it).
   */
  const addPothole = (x, z, size, rot, wet) => {
    if (!m.pothole) {
      const t = tex(potholeAtlasTexture())
      m.pothole = new THREE.MeshStandardMaterial({
        map: t,
        transparent: true,
        depthWrite: false,
        roughness: 0.9,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
      m.rubble = new THREE.MeshStandardMaterial({ color: 0x3b3935, roughness: 0.95 })
    }
    const cell = wet ? 3 : (rand() * 3) | 0
    const u0 = (cell % 2) * 0.5
    const v0 = 0.5 - Math.floor(cell / 2) * 0.5
    const g = new THREE.PlaneGeometry(size, size)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * 0.5, v0 + uv.getY(i) * 0.5)
    g.rotateX(-Math.PI / 2)
    g.rotateY(rot)
    g.translate(x, 0.07, z)
    emit(m.pothole, g, null)
    if (!wet) {
      const chunks = 3 + ((rand() * 3) | 0)
      for (let i = 0; i < chunks; i++) {
        const r = 0.05 + rand() * 0.07
        const c = new THREE.DodecahedronGeometry(r, 0).scale(1.2, 0.5, 1)
        c.rotateY(rand() * Math.PI)
        c.translate(x + (rand() - 0.5) * size * 0.3, 0.06 + r * 0.25, z + (rand() - 0.5) * size * 0.25)
        emit(m.rubble, c, null)
      }
    }
  }

  /**
   * Speed hump across a road: smooth cos² profile, asphalt with worn yellow paint
   * blocks. axis 'z' = across a north–south road (line at z); 'x' = across an
   * east–west street (line at x). `w` = road width, `len` = hump length, `h` = height.
   */
  const addSpeedBump = ({ x, z, axis, w, len = 1.9, h = 0.1 }) => {
    if (!m.bump) {
      const rand2 = makeRand(1212)
      const t = tex(
        canvasTexture(
          256,
          128,
          (ctx, cw, ch) => {
            ctx.fillStyle = '#3f3b36'
            ctx.fillRect(0, 0, cw, ch)
            for (let i = 0; i < 700; i++) {
              const v = 50 + rand2() * 40
              ctx.fillStyle = `rgba(${v}, ${v - 3}, ${v - 6}, 0.5)`
              ctx.fillRect(rand2() * cw, rand2() * ch, 1 + rand2() * 2, 1 + rand2() * 2)
            }
            // one yellow block per tile = alternating yellow / asphalt stripes across the road
            ctx.fillStyle = '#e2b62c'
            ctx.fillRect(8, 6, cw / 2 - 16, ch - 12)
            // tyre wear: dark scuffs and chipped paint
            for (let i = 0; i < 260; i++) {
              ctx.fillStyle = `rgba(55, 50, 45, ${0.35 + rand2() * 0.5})`
              ctx.fillRect(rand2() * cw, rand2() * ch, 2 + rand2() * 7, 1 + rand2() * 4)
            }
            const fade = ctx.createLinearGradient(0, 0, 0, ch)
            fade.addColorStop(0, 'rgba(63,59,54,0.6)')
            fade.addColorStop(0.3, 'rgba(63,59,54,0)')
            fade.addColorStop(0.7, 'rgba(63,59,54,0)')
            fade.addColorStop(1, 'rgba(63,59,54,0.6)')
            ctx.fillStyle = fade
            ctx.fillRect(0, 0, cw, ch)
          },
          { repeat: [1, 1] }
        )
      )
      m.bump = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 })
    }
    // PlaneGeometry: x = across the road, y = direction of travel; lift z by the profile
    const g = new THREE.PlaneGeometry(w, len, 1, 14)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const k = Math.cos((Math.PI * p.getY(i)) / len)
      p.setZ(i, h * k * k)
    }
    scaleUV(g, w / 1.2, 1)
    g.rotateX(-Math.PI / 2)
    if (axis === 'x') g.rotateY(Math.PI / 2)
    g.translate(x, 0.05, z)
    g.computeVertexNormals()
    emit(m.bump, g, null)
  }

  /** Shared textures/materials for stop signs and the painted STOP on the road. */
  let stopKit = null
  const stopMats = () => {
    if (stopKit) return stopKit
    // red octagon, white border, white STOP (transparent around the octagon)
    const face = tex(
      canvasTexture(256, 256, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h)
        const oct = (r, color) => {
          ctx.fillStyle = color
          ctx.beginPath()
          for (let i = 0; i < 8; i++) {
            const a = Math.PI / 8 + (i * Math.PI) / 4
            const px = w / 2 + Math.cos(a) * r
            const py = h / 2 + Math.sin(a) * r
            if (i) ctx.lineTo(px, py)
            else ctx.moveTo(px, py)
          }
          ctx.closePath()
          ctx.fill()
        }
        oct(126, '#f4f1ea')
        oct(114, '#c4161c')
        ctx.fillStyle = '#f4f1ea'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.font = 'bold 86px Arial, Helvetica, sans-serif'
        ctx.fillText('STOP', w / 2, h / 2 + 4)
      })
    )
    const back = tex(
      canvasTexture(256, 256, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h)
        ctx.fillStyle = '#9a9fa3'
        ctx.beginPath()
        for (let i = 0; i < 8; i++) {
          const a = Math.PI / 8 + (i * Math.PI) / 4
          ctx.lineTo(w / 2 + Math.cos(a) * 126, h / 2 + Math.sin(a) * 126)
        }
        ctx.closePath()
        ctx.fill()
      })
    )
    // painted STOP on the road surface
    const roadText = tex(
      canvasTexture(512, 192, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h)
        ctx.fillStyle = 'rgba(244, 241, 234, 0.92)'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.font = 'bold 170px Arial, Helvetica, sans-serif'
        ctx.fillText('STOP', w / 2, h / 2 + 8)
      })
    )
    stopKit = {
      face: new THREE.MeshStandardMaterial({ map: face, alphaTest: 0.5, roughness: 0.5, emissive: 0x330000, emissiveIntensity: 0.4 }),
      back: new THREE.MeshStandardMaterial({ map: back, alphaTest: 0.5, roughness: 0.6, metalness: 0.4 }),
      roadText: new THREE.MeshStandardMaterial({ map: roadText, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }),
      line: new THREE.MeshStandardMaterial({ color: 0xf0ede4, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }),
    }
    return stopKit
  }

  /** SA stop sign on a pole; `ry` turns the red face toward the traffic it controls. */
  const addStopSign = (x, z, ry) => {
    const K = stopMats()
    const M = frame(x, z, ry)
    emit(m.pole, new THREE.CylinderGeometry(0.035, 0.04, 2.55, 8).translate(0, 0.075 + 1.275, -0.03), M)
    emit(K.face, new THREE.PlaneGeometry(0.75, 0.75).translate(0, 2.25, 0.0), M)
    emit(K.back, new THREE.PlaneGeometry(0.75, 0.75).rotateY(Math.PI).translate(0, 2.25, -0.01), M)
    addSolid(x, z, 0.1, 0.1, 2.6)
  }

  /**
   * Stop line + painted STOP across one approach lane. (x, z) = centre of the stop line;
   * `ry` = direction the traffic is driving (local +Z toward the junction); `laneW` = lane width.
   */
  const addStopMarking = (x, z, ry, laneW) => {
    const K = stopMats()
    const M = frame(x, z, ry)
    emit(K.line, new THREE.PlaneGeometry(laneW, 0.4).rotateX(-Math.PI / 2).translate(0, 0.058, 0), M)
    // the word reads correctly for a driver approaching (bottom of the letters nearest them)
    emit(K.roadText, new THREE.PlaneGeometry(Math.min(laneW - 0.6, 3.4), 1.3).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0.057, -2.6), M)
  }

  const addPavement = (axis, c, from, to, kerbAt) => {
    const len = to - from
    if (len < 0.5) return
    const mid = (from + to) / 2
    const W = 2.5
    if (axis === 'z') {
      emit(m.paving, groundQuad(W, len, c, 0.075, mid, 1), null)
      emit(m.kerb, bx(0.2, 0.15, len, kerbAt, 0.075, mid), null)
    } else {
      emit(m.paving, groundQuad(len, W, mid, 0.075, c, 1), null)
      emit(m.kerb, bx(len, 0.15, 0.2, mid, 0.075, kerbAt), null)
    }
  }

  /** Street light on the pavement; `dir` = ±1 points the arm over the road (x axis). */
  const addStreetLight = (x, z, dir) => {
    emit(m.pole, new THREE.CylinderGeometry(0.07, 0.11, 7.5, 8).translate(x, 3.75, z), null)
    emit(m.pole, bx(1.8, 0.08, 0.08, x + dir * 0.9, 7.4, z), null)
    emit(m.pole, bx(0.6, 0.14, 0.3, x + dir * 1.8, 7.32, z), null)
    emit(m.lamp, bx(0.5, 0.04, 0.24, x + dir * 1.8, 7.24, z), null)
    addSolid(x, z, 0.12, 0.12, 7.5)
  }

  // -------------------------------------------------------------------------
  // Informal shacks, litter and dumping
  // -------------------------------------------------------------------------

  let junk = null
  const junkMats = () => {
    if (junk) return junk
    const sheet = (color, seed) => {
      const t = tex(corrugatedPaint(color, seed))
      t.wrapS = t.wrapT = THREE.RepeatWrapping
      return new THREE.MeshStandardMaterial({ map: t, roughness: 0.62, metalness: 0.35, side: THREE.DoubleSide })
    }
    const solid = (color, roughness = 0.8, extra = {}) =>
      new THREE.MeshStandardMaterial({ color, roughness, ...extra })
    junk = {
      sheets: [m.zinc, sheet('#7d4a30', 211), sheet('#4f6f8f', 212), sheet('#9a9a8a', 213), sheet('#6d7f58', 214)],
      plastic: solid(0xc9d6dc, 0.4, { side: THREE.DoubleSide }),
      plank: solid(0x7a6248, 0.95),
      tyre: solid(0x151515, 0.95),
      brick: solid(0x9a4a33, 0.9),
      pipe: solid(0x2b2b2b, 0.6, { metalness: 0.4 }),
      bags: [solid(0x151515, 0.35), solid(0xe8e8e2, 0.45), solid(0x3a6ea5, 0.45), solid(0x2f6b3a, 0.45)],
      cans: [solid(0xb3261e, 0.35, { metalness: 0.6 }), solid(0xb8bcbf, 0.3, { metalness: 0.8 }), solid(0x2a4fa0, 0.35, { metalness: 0.6 })],
      glass: [solid(0x4a2a10, 0.2), solid(0x1f5a2a, 0.2)],
      paper: [solid(0xe9e4d4, 0.9, { side: THREE.DoubleSide }), solid(0xf2c230, 0.6, { side: THREE.DoubleSide }), solid(0xd62e2e, 0.6, { side: THREE.DoubleSide }), solid(0x2e7dd6, 0.6, { side: THREE.DoubleSide })],
      cardboard: solid(0xa47a4a, 0.95),
      mound: solid(0x5c4a36, 1),
    }
    return junk
  }

  /** One piece of litter lying at (x, z); `y` is the surface height there. */
  const addLitter = (x, z, y = 0.03, M = null) => {
    const J = junkMats()
    const r = rand()
    const spin = rand() * Math.PI * 2
    if (r < 0.3) {
      // plastic bag, crumpled
      const s = 0.1 + rand() * 0.13
      emit(pick(J.bags), new THREE.IcosahedronGeometry(s, 0).scale(1.2, 0.55, 1).rotateY(spin).translate(x, y + s * 0.4, z), M)
    } else if (r < 0.5) {
      // can on its side
      emit(pick(J.cans), new THREE.CylinderGeometry(0.033, 0.033, 0.12, 8).rotateZ(Math.PI / 2).rotateY(spin).translate(x, y + 0.033, z), M)
    } else if (r < 0.62) {
      // empty bottle
      emit(pick(J.glass), new THREE.CylinderGeometry(0.03, 0.038, 0.25, 7).rotateZ(Math.PI / 2).rotateY(spin).translate(x, y + 0.035, z), M)
    } else if (r < 0.9) {
      // paper, chip packet, sweet wrapper
      const w = 0.12 + rand() * 0.25
      const g = new THREE.PlaneGeometry(w, w * (0.6 + rand() * 0.6)).rotateX(-Math.PI / 2 + (rand() - 0.5) * 0.3)
      emit(pick(J.paper), g.rotateY(spin).translate(x, y + 0.012, z), M)
    } else {
      // flattened cardboard
      emit(J.cardboard, new THREE.BoxGeometry(0.4 + rand() * 0.3, 0.02, 0.3 + rand() * 0.2).rotateY(spin).translate(x, y + 0.01, z), M)
    }
  }

  /** Scatter `n` litter pieces in a world rectangle. */
  const scatterLitter = (minX, maxX, minZ, maxZ, n, y = 0.03) => {
    for (let i = 0; i < n; i++) addLitter(minX + rand() * (maxX - minX), minZ + rand() * (maxZ - minZ), y)
  }

  /** Illegal dumping heap: dirt mound, black bags, boxes, a tyre, planks, loose litter. */
  const addDumpHeap = (x, z) => {
    const J = junkMats()
    emit(J.mound, new THREE.SphereGeometry(1.3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.2, 0.35, 1).translate(x, 0, z), null)
    const bags = 8 + ((rand() * 6) | 0)
    for (let i = 0; i < bags; i++) {
      const a = rand() * Math.PI * 2
      const rr = rand() * 1.1
      const s = 0.22 + rand() * 0.18
      emit(pick(J.bags), new THREE.IcosahedronGeometry(s, 0).scale(1, 0.75, 1).translate(x + Math.cos(a) * rr, 0.25 + rand() * 0.35, z + Math.sin(a) * rr), null)
    }
    for (let i = 0; i < 3; i++) {
      const b = new THREE.BoxGeometry(0.4 + rand() * 0.3, 0.3 + rand() * 0.2, 0.35 + rand() * 0.2)
      emit(J.cardboard, b.rotateY(rand() * 3).rotateZ((rand() - 0.5) * 0.6).translate(x + (rand() - 0.5) * 1.8, 0.3, z + (rand() - 0.5) * 1.6), null)
    }
    emit(J.tyre, new THREE.TorusGeometry(0.3, 0.11, 6, 12).rotateX(Math.PI / 2 - 0.3).translate(x + 1.1, 0.2, z - 0.6), null)
    for (let i = 0; i < 2; i++) {
      emit(J.plank, new THREE.BoxGeometry(1.6, 0.04, 0.15).rotateY(rand() * 3).rotateZ(0.25).translate(x + (rand() - 0.5) * 1.4, 0.45, z + (rand() - 0.5) * 1.2), null)
    }
    for (let i = 0; i < 12; i++) addLitter(x + (rand() - 0.5) * 4.5, z + (rand() - 0.5) * 4.5, 0.03)
    addSolid(x, z, 1.2, 1.1, 0.8)
  }

  /**
   * Corrugated-iron shack, front facing local +Z: patchwork sheets, sloping roof held down
   * with tyres and bricks, a door and a small window. Returns nothing; adds a collider.
   */
  const shackAt = (M, ry, w, d, h) => {
    const J = junkMats()
    const main = pick(J.sheets)
    const wallG = new THREE.BoxGeometry(w, h, d)
    scaleUV(wallG, w / 2, 1)
    emit(main, wallG.translate(0, h / 2, 0), M)
    // patchwork: odd sheets nailed over the walls
    const patches = 1 + ((rand() * 3) | 0)
    for (let i = 0; i < patches; i++) {
      const mat = pick(J.sheets)
      const pw = 0.8 + rand() * 1.1
      const ph = 0.7 + rand() * (h - 0.9)
      const side = (rand() * 4) | 0
      const py = 0.2 + ph / 2 + rand() * (h - ph - 0.2)
      const g = new THREE.BoxGeometry(side < 2 ? pw : 0.02, ph, side < 2 ? 0.02 : pw)
      const off = side === 0 ? [(rand() - 0.5) * (w - pw), py, d / 2 + 0.012]
        : side === 1 ? [(rand() - 0.5) * (w - pw), py, -d / 2 - 0.012]
          : side === 2 ? [w / 2 + 0.012, py, (rand() - 0.5) * (d - pw)]
            : [-w / 2 - 0.012, py, (rand() - 0.5) * (d - pw)]
      emit(mat, g.translate(...off), M)
    }
    // roof: single sheet sloping to the back, held down with tyres / bricks
    const roofG = new THREE.BoxGeometry(w + 0.45, 0.04, d + 0.45)
    scaleUV(roofG, (w + 0.45) / 2, 1)
    emit(pick(J.sheets), roofG.rotateX(0.09).translate(0, h + 0.06, 0), M)
    if (rand() < 0.7) {
      emit(J.tyre, new THREE.TorusGeometry(0.26, 0.1, 6, 12).rotateX(Math.PI / 2).translate((rand() - 0.5) * (w - 0.8), h + 0.17, (rand() - 0.5) * (d - 0.8)), M)
    }
    for (let i = 0; i < 2; i++) {
      emit(J.brick, bx(0.22, 0.08, 0.11, (rand() - 0.5) * (w - 0.5), h + 0.12, (rand() - 0.5) * (d - 0.5)), M)
    }
    // door, small window (glass or plastic sheeting), sometimes a stove pipe
    const doorX = (rand() - 0.5) * (w - 1.2)
    emit(rand() < 0.5 ? pick(m.doors) : J.plank, bx(0.8, 1.8, 0.04, doorX, 0.9, d / 2 + 0.03), M)
    const winX = doorX > 0 ? doorX - 1.1 : doorX + 1.1
    if (Math.abs(winX) < w / 2 - 0.35) {
      emit(rand() < 0.5 ? m.glass : J.plastic, bx(0.6, 0.5, 0.03, winX, 1.4, d / 2 + 0.03), M)
      emit(J.plank, bx(0.7, 0.05, 0.05, winX, 1.13, d / 2 + 0.05), M)
    }
    if (rand() < 0.3) emit(J.pipe, new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6).translate(w / 2 - 0.35, h + 0.45, -d / 2 + 0.35), M)
    // a concrete block step and some litter by the door
    emit(m.concrete, bx(0.6, 0.15, 0.35, doorX, 0.075, d / 2 + 0.25), M)
    solid(M, ry, 0, 0, w / 2, d / 2, h)
  }

  /** Free-standing shack with a little sand yard, maybe a washing line and some litter. */
  const addShack = (x, z, ry) => {
    const M = frame(x, z, ry)
    const w = 2.8 + rand() * 1.5
    const d = 2.4 + rand() * 1.0
    const h = 2.05 + rand() * 0.35
    emit(m.sand, groundQuad(w + 2, d + 2.4, 0, 0.018, 0.4), M)
    shackAt(M, ry, w, d, h)
    if (rand() < 0.25) washingLine(M, -w / 2, -w / 2 + Math.min(2.6, w), d / 2 + 1.1)
    const n = 2 + ((rand() * 4) | 0)
    for (let i = 0; i < n; i++) addLitter((rand() - 0.5) * (w + 1.5), d / 2 + 0.4 + rand() * 1.2, 0.03, M)
  }

  const build = (group) => {
    for (const [mat, geos] of buckets) {
      if (!geos.length) continue
      const merged = mergeGeometries(geos, false)
      for (const g of geos) g.dispose()
      if (!merged) continue
      const mesh = new THREE.Mesh(merged, mat)
      const isGround = mat === m.sand || mat === m.grass || mat === m.paving || mat === m.pothole
      mesh.castShadow = !isGround
      mesh.receiveShadow = true
      group.add(mesh)
    }
    buckets.clear()
  }

  return {
    addLot,
    addBackHouse,
    addShack,
    addDumpHeap,
    addLitter,
    scatterLitter,
    addPavement,
    addPothole,
    addSpeedBump,
    addStopSign,
    addStopMarking,
    addStreetLight,
    build,
    porchSpots,
    dispose() {
      for (const t of textures) t.dispose()
    },
  }
}
