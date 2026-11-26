// level8Township.js — Kasi life for Level 8: container spazas, a face-brick tavern,
// a bread truck on its delivery run, and street dogs that bark at you.
//
// Every prop has a procedural stand-in. Export a Blender model as GLB into
// public/Level8Assets/ with the file name in TOWNSHIP_MODEL_FILES and it replaces
// the stand-in automatically (see docs/level8-blender-guide.md).

import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { clone as skeletonClone } from 'three/addons/utils/SkeletonUtils.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { disposeObject3D } from './threeDispose.js'

const ASSET_DIR = '/Level8Assets'
const AUDIO_DIR = '/game audio/level8'
const DRACO = 'https://www.gstatic.com/draco/versioned/decoders/1.5.7/'

/** Drop-in Blender exports. Front of the model faces Blender -Y (three.js +Z). */
export const TOWNSHIP_MODEL_FILES = {
  spaza: 'SpazaContainer.glb',
  gcwali: 'GcwaliShop.glb',
  tavern: 'Tavern.glb',
  breadTruck: 'BreadTruck.glb',
  breadCrate: 'BreadCrate.glb',
  dog: 'Dog.glb',
}

/** Optional real recordings; synthesized sounds play when these are missing. */
export const TOWNSHIP_AUDIO_FILES = {
  bark: 'dog-bark.mp3',
  tavern: 'tavern-music.mp3',
}

/** Real-world size in metres (largest horizontal side). Used only if a GLB is far off scale. */
const EXPECTED_SIZE = {
  spaza: 6.1,
  gcwali: 8,
  tavern: 11,
  breadTruck: 6.6,
  breadCrate: 0.65,
  dog: 0.95,
}

/**
 * ry rotates the model's front (+Z) toward the street.
 * style: 'container' (shipping container, optional `canopy`), 'brick' (small plastered or
 * face-brick shop with a painted wall), 'shack' (zinc shack with a painted board).
 */
export const TOWNSHIP_SPAZAS = [
  // mid-block
  { id: 'spawn', x: -21, z: 104, ry: Math.PI / 2, style: 'container', name: "MAMA THANDI'S", wall: '#2f6db5' },
  { id: 'lane', x: 46, z: -62.6, ry: 0, style: 'container', name: 'SIZWE TUCKSHOP', wall: '#a8392b' },
  { id: 'school', x: -58, z: 4, ry: Math.PI, style: 'container', name: 'KASI CORNER', wall: '#3f7a3a' },
  // one on every street corner where a side street meets Vilakazi Ridge
  {
    id: 'clinic-n', x: 18, z: 50.7, ry: Math.PI, style: 'brick', name: "BRA JOE'S SPAZA",
    wall: '#e2d3a8', signBg: '#c62828', signFg: '#fff3c4', sub: 'COLD DRINKS · KOTA · AIRTIME',
  },
  {
    id: 'clinic-s', x: 18, z: 29.8, ry: 0, style: 'container', canopy: true, name: 'UBUNTU MINI MARKET',
    wall: '#c98a1f', signBg: '#1d3f8a', signFg: '#ffffff', sub: 'GROCERIES · ELECTRICITY · DATA',
  },
  {
    id: 'lane-n', x: 18, z: -41.5, ry: Math.PI, style: 'shack', name: "NOMSA'S TUCKSHOP",
    wall: '#8b8f91', signBg: '#fdf6e3', signFg: '#2e7d32', sub: 'AMAGWINYA · BREAD · SWEETS',
  },
  {
    id: 'lane-s', x: 18, z: -62.7, ry: 0, style: 'brick', name: 'MAKHOSI GENERAL DEALER',
    wall: '#9fc3c9', signBg: '#14365c', signFg: '#ffd23f', sub: 'MAIZE MEAL · PARAFFIN · GAS',
  },
  {
    id: 'hani-n', x: -18, z: 82.2, ry: Math.PI, style: 'container', canopy: true, name: 'KOTA KING',
    wall: '#6b3fa0', signBg: '#ffd23f', signFg: '#5a1e8c', sub: 'KOTA · CHIPS · RUSSIANS',
  },
  {
    id: 'hani-s', x: -18, z: 59.5, ry: 0, style: 'shack', name: 'SIYAKHULA SPAZA',
    wall: '#7c6a58', signBg: '#b71c1c', signFg: '#ffffff', sub: 'AIRTIME · LOOSIES · ICE',
  },
  {
    id: 'school-n', x: -17, z: 3.7, ry: Math.PI, style: 'brick', brick: true, name: 'EKHAYA CONVENIENCE',
    wall: '#c4553c', signBg: '#f4efe2', signFg: '#1b5e20', sub: 'OPEN 6AM–10PM · CASH ONLY',
  },
  {
    id: 'school-s', x: -18, z: -19.2, ry: 0, style: 'container', name: 'ZOLA CORNER SHOP',
    wall: '#1f7a7a', signBg: '#f4efe2', signFg: '#0f5c5c', sub: 'BREAD · MILK · AIRTIME',
  },
]

/**
 * GCWALI SA refill shops (from the reference photo) along Vilakazi Ridge, facing the road.
 * The first is straight ahead of the start; none sit on a corner.
 */
export const TOWNSHIP_GCWALIS = [
  { x: 18.5, z: 72, ry: -Math.PI / 2 },
  { x: -18.5, z: 30, ry: Math.PI / 2 },
  { x: 18.5, z: -14, ry: -Math.PI / 2 },
]

/** The tall lit GCWALI billboard on top of / behind each shop. */
const GCWALI_BILLBOARD = true

export const TOWNSHIP_TAVERN = { x: 32, z: 55, ry: Math.PI, name: 'EKASI TAVERN' }

/**
 * More taverns, modelled on reference photos:
 * 'plaster' — long flat-roofed plastered tavern, black-painted dado, price posters,
 *             recessed entrance with pillars, security gates and steps.
 * 'shackbar' — small painted bar with a zinc veranda on wooden poles, hand-painted
 *              "WELCOME TO …" board and plastic chairs out front.
 */
export const TOWNSHIP_EXTRA_TAVERNS = [
  { id: 'zodwa', style: 'plaster', x: -40, z: 86, ry: Math.PI, name: "MAMA ZODWA'S TAVERN" },
  { id: 'khaya', style: 'shackbar', x: -19.5, z: -48, ry: Math.PI / 2, name: 'KHAYA BAR' },
]

/** Plastic chairs outside the shack bar (bar-local x, z, yaw) — the crowd seats people on some. */
export const SHACKBAR_CHAIRS = [
  { x: -1.6, z: 3.9, yaw: Math.PI },
  { x: -0.2, z: 4.9, yaw: 0.2 },
  { x: 1.0, z: 3.7, yaw: Math.PI - 0.15 },
  { x: 2.1, z: 4.8, yaw: -0.25 },
  { x: -3.0, z: 4.4, yaw: Math.PI / 2 },
]

/** Bar-local spot of the shack bar's front table, and the plaster tavern's doorway. */
export const SHACKBAR_TABLE = { x: 0.2, z: 4.3 }
export const PLASTER_DOOR = { x: 3.3, z: 2.45 }

/** Bread truck drives Spaza Lane in the left (westbound) lane and stops at the spaza door. */
const TRUCK_LANE_Z = -49
const TRUCK_START_X = 56
const TRUCK_STOP_X = 28
const TRUCK_END_X = 19
const TRUCK_HALF_LEN = 3.3
const TRUCK_HALF_WIDTH = 1.2
const TRUCK_SPEED = 5
const TRUCK_REVERSE_SPEED = 3.2
const TRUCK_WHEEL_R = 0.45
const BREAD_DROP_SPOTS = [
  { x: 26.6, z: -44.6 },
  { x: 27.4, z: -44.6 },
  { x: 28.2, z: -44.6 },
  { x: 27.0, z: -44.6, stack: 1 },
  { x: 27.8, z: -44.6, stack: 1 },
]

export const TOWNSHIP_DOGS = [
  { x: 10.8, z: 96, coat: 0 },
  { x: -10.8, z: 42, coat: 1 },
  { x: 19, z: -44.6, coat: 2 },
  { x: -10.8, z: -58, coat: 3 },
  { x: -30, z: -88, coat: 4, friendly: true },
]

const DOG_COATS = [
  { base: 0xb07a45, patch: 0xe8d6b8 },
  { base: 0x2b2522, patch: 0xd9cbb5 },
  { base: 0xd2b48c, patch: 0x8a5a33 },
  { base: 0x6b4a32, patch: 0x1f1a17 },
  { base: 0xc9a06a, patch: 0xf3ead9 },
]

// ---------------------------------------------------------------------------
// Textures — hand-painted, weathered canvases instead of flat colours.
// ---------------------------------------------------------------------------

export function makeRand(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function canvasTexture(w, h, draw, { repeat = null } = {}) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 2
  if (repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(repeat[0], repeat[1])
  }
  return tex
}

export function grime(ctx, w, h, rand, { streaks = 18, bottom = 0.35 } = {}) {
  for (let i = 0; i < streaks; i++) {
    const x = rand() * w
    const len = h * (0.2 + rand() * 0.6)
    const grad = ctx.createLinearGradient(0, 0, 0, len)
    grad.addColorStop(0, `rgba(110, 58, 24, ${0.25 + rand() * 0.35})`)
    grad.addColorStop(1, 'rgba(110, 58, 24, 0)')
    ctx.fillStyle = grad
    ctx.fillRect(x, 0, 2 + rand() * 5, len)
  }
  const dirt = ctx.createLinearGradient(0, h * (1 - bottom), 0, h)
  dirt.addColorStop(0, 'rgba(60, 44, 30, 0)')
  dirt.addColorStop(1, 'rgba(60, 44, 30, 0.55)')
  ctx.fillStyle = dirt
  ctx.fillRect(0, h * (1 - bottom), w, h * bottom)
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = `rgba(30, 25, 20, ${rand() * 0.12})`
    ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 3, 1 + rand() * 3)
  }
}

export function corrugatedPaint(color, seed) {
  const rand = makeRand(seed)
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = color
    ctx.fillRect(0, 0, w, h)
    for (let x = 0; x < w; x++) {
      const s = Math.sin((x / w) * Math.PI * 16)
      ctx.fillStyle = s > 0 ? `rgba(255,255,255,${s * 0.12})` : `rgba(0,0,0,${-s * 0.22})`
      ctx.fillRect(x, 0, 1, h)
    }
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = `rgba(150, 80, 40, ${0.2 + rand() * 0.25})`
      ctx.beginPath()
      ctx.ellipse(rand() * w, rand() * h, 6 + rand() * 18, 4 + rand() * 10, 0, 0, Math.PI * 2)
      ctx.fill()
    }
    grime(ctx, w, h, rand)
  })
}

function zincTexture(seed) {
  return corrugatedPaint('#8a8e90', seed)
}

export function faceBrickTexture() {
  const rand = makeRand(77)
  return canvasTexture(
    512,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#9b9183'
      ctx.fillRect(0, 0, w, h)
      const bw = 64
      const bh = 21
      for (let row = 0; row * bh < h; row++) {
        const off = row % 2 ? bw / 2 : 0
        for (let col = -1; col * bw < w; col++) {
          const r = 120 + rand() * 50
          const g = 58 + rand() * 25
          const b = 38 + rand() * 18
          ctx.fillStyle = `rgb(${r | 0}, ${g | 0}, ${b | 0})`
          ctx.fillRect(col * bw + off + 2, row * bh + 2, bw - 4, bh - 4)
        }
      }
      grime(ctx, w, h, rand, { streaks: 8, bottom: 0.25 })
    },
    { repeat: [3, 1.4] }
  )
}

export function concreteTexture(seed) {
  const rand = makeRand(seed)
  return canvasTexture(
    128,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#8f8b84'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 900; i++) {
        const v = 110 + rand() * 60
        ctx.fillStyle = `rgba(${v}, ${v}, ${v - 6}, 0.35)`
        ctx.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2)
      }
      ctx.strokeStyle = 'rgba(40,40,40,0.35)'
      ctx.beginPath()
      ctx.moveTo(rand() * w, 0)
      ctx.lineTo(rand() * w, h)
      ctx.stroke()
    },
    { repeat: [4, 2] }
  )
}

/** Hand-painted signboard: slightly crooked letters, faded paint, rust at the edges. */
function paintedSign(title, sub, { bg, fg, accent = fg, seed = 1 }) {
  const rand = makeRand(seed)
  return canvasTexture(1024, 256, (ctx, w, h) => {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = accent
    ctx.lineWidth = 10
    ctx.strokeRect(14, 14, w - 28, h - 28)
    ctx.save()
    ctx.translate(w / 2, h * 0.42)
    ctx.rotate((rand() - 0.5) * 0.03)
    ctx.fillStyle = fg
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    let size = 110
    ctx.font = `900 ${size}px Impact, "Arial Black", sans-serif`
    while (ctx.measureText(title).width > w * 0.86 && size > 40) {
      size -= 6
      ctx.font = `900 ${size}px Impact, "Arial Black", sans-serif`
    }
    ctx.fillText(title, 0, 0)
    ctx.restore()
    if (sub) {
      ctx.fillStyle = accent
      ctx.textAlign = 'center'
      ctx.font = 'bold 40px "Arial Narrow", Arial, sans-serif'
      ctx.fillText(sub, w / 2, h * 0.8)
    }
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = `rgba(255,255,255,${rand() * 0.18})`
      ctx.fillRect(rand() * w, rand() * h, 2 + rand() * 8, 1 + rand() * 2)
    }
    grime(ctx, w, h, rand, { streaks: 10, bottom: 0.2 })
  })
}

function chalkBoardTexture(lines) {
  return canvasTexture(256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#1f2a22'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#f3f0e6'
    ctx.textAlign = 'center'
    ctx.font = 'bold 30px "Comic Sans MS", "Segoe Print", sans-serif'
    lines.forEach((line, i) => ctx.fillText(line, w / 2, 52 + i * 50))
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'
    for (let i = 0; i < 30; i++) {
      ctx.beginPath()
      const y = Math.random() * h
      ctx.moveTo(Math.random() * w, y)
      ctx.lineTo(Math.random() * w, y + 6)
      ctx.stroke()
    }
  })
}

function breadPanelTexture() {
  const rand = makeRand(9)
  return canvasTexture(1024, 384, (ctx, w, h) => {
    ctx.fillStyle = '#f4f1ea'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#7a3e12'
    ctx.fillRect(0, h * 0.72, w, h * 0.28)
    ctx.fillStyle = '#e0a03a'
    ctx.fillRect(0, h * 0.68, w, h * 0.05)
    // loaf
    ctx.fillStyle = '#b8732f'
    ctx.beginPath()
    ctx.ellipse(w * 0.17, h * 0.42, 120, 70, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#d99b55'
    ctx.beginPath()
    ctx.ellipse(w * 0.17, h * 0.36, 108, 45, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#8a4f1c'
    ctx.lineWidth = 6
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath()
      ctx.moveTo(w * 0.17 + i * 38 - 14, h * 0.3)
      ctx.lineTo(w * 0.17 + i * 38 + 14, h * 0.42)
      ctx.stroke()
    }
    ctx.fillStyle = '#7a3e12'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.font = '900 112px Impact, "Arial Black", sans-serif'
    ctx.fillText('FRESH BREAD', w * 0.33, h * 0.3)
    ctx.font = 'bold 42px Arial, sans-serif'
    ctx.fillStyle = '#3d2a1a'
    ctx.fillText('Baked daily in Soweto', w * 0.34, h * 0.52)
    ctx.fillStyle = '#f4f1ea'
    ctx.font = 'bold 40px Arial, sans-serif'
    ctx.fillText('White · Brown · Amagwinya · Delivered to your spaza', w * 0.04, h * 0.86)
    grime(ctx, w, h, rand, { streaks: 4, bottom: 0.18 })
  })
}

function rollerDoorTexture() {
  return canvasTexture(128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#c9ccce'
    ctx.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 8) {
      ctx.fillStyle = 'rgba(0,0,0,0.25)'
      ctx.fillRect(0, y, w, 2)
      ctx.fillStyle = 'rgba(255,255,255,0.25)'
      ctx.fillRect(0, y + 2, w, 1)
    }
    ctx.fillStyle = 'rgba(60,45,30,0.4)'
    ctx.fillRect(0, h - 30, w, 30)
  })
}

// ---------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------

function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
  m.position.set(x, y, z)
  return m
}

function cyl(rt, rb, h, seg, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat)
  m.position.set(x, y, z)
  return m
}

function plane(w, h, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat)
  m.position.set(x, y, z)
  return m
}

/**
 * Merge every static mesh under `root` into one mesh per material.
 * A tavern built from ~120 boxes becomes ~10 draw calls — matters on phones.
 */
export function bakeStatic(root) {
  root.updateMatrixWorld(true)
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert()
  const buckets = new Map()
  const rel = new THREE.Matrix4()
  root.traverse((o) => {
    if (!o.isMesh) return
    rel.multiplyMatrices(inv, o.matrixWorld)
    let g = o.geometry.clone()
    g.applyMatrix4(rel)
    for (const name of Object.keys(g.attributes)) {
      if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name)
    }
    if (g.index) {
      const flat = g.toNonIndexed()
      g.dispose()
      g = flat
    }
    if (!buckets.has(o.material)) buckets.set(o.material, [])
    buckets.get(o.material).push(g)
    o.geometry.dispose()
  })
  const out = new THREE.Group()
  for (const [mat, geos] of buckets) {
    const merged = mergeGeometries(geos, false)
    for (const g of geos) g.dispose()
    if (!merged) continue
    const mesh = new THREE.Mesh(merged, mat)
    mesh.castShadow = true
    mesh.receiveShadow = true
    out.add(mesh)
  }
  return out
}

function plasticChair(mat, x, z, ry) {
  const g = new THREE.Group()
  g.add(box(0.46, 0.05, 0.44, mat, 0, 0.44, 0))
  const back = box(0.46, 0.42, 0.04, mat, 0, 0.66, -0.21)
  back.rotation.x = -0.12
  g.add(back)
  for (const [lx, lz] of [[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]]) {
    g.add(box(0.04, 0.44, 0.04, mat, lx, 0.22, lz))
  }
  g.position.set(x, 0, z)
  g.rotation.y = ry
  return g
}

function plasticTable(mat, x, z) {
  const g = new THREE.Group()
  g.add(cyl(0.42, 0.42, 0.04, 14, mat, 0, 0.72, 0))
  for (const [lx, lz] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) {
    g.add(box(0.04, 0.72, 0.04, mat, lx, 0.36, lz))
  }
  g.position.set(x, 0, z)
  return g
}

function beerCrate(mats, x, y, z, ry = 0) {
  const g = new THREE.Group()
  g.add(box(0.5, 0.3, 0.34, mats.crate, 0, 0.15, 0))
  g.add(box(0.46, 0.02, 0.3, mats.bottleTops, 0, 0.31, 0))
  g.position.set(x, y, z)
  g.rotation.y = ry
  return g
}

// ---------------------------------------------------------------------------
// Procedural stand-ins
// ---------------------------------------------------------------------------

function createSharedMaterials(textures) {
  const t = (tex) => {
    textures.push(tex)
    return tex
  }
  return {
    zinc: new THREE.MeshStandardMaterial({ map: t(zincTexture(5)), roughness: 0.55, metalness: 0.45 }),
    brick: new THREE.MeshStandardMaterial({ map: t(faceBrickTexture()), roughness: 0.92 }),
    concrete: new THREE.MeshStandardMaterial({ map: t(concreteTexture(3)), roughness: 0.95 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x3b3f42, roughness: 0.6, metalness: 0.55 }),
    darkInterior: new THREE.MeshStandardMaterial({ color: 0x14110e, roughness: 1 }),
    glassWarm: new THREE.MeshStandardMaterial({
      color: 0x2a2f36,
      emissive: 0xffb45a,
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.1,
    }),
    wood: new THREE.MeshStandardMaterial({ color: 0x6b4b30, roughness: 0.9 }),
    whitePlastic: new THREE.MeshStandardMaterial({ color: 0xe9e6de, roughness: 0.55 }),
    redPlastic: new THREE.MeshStandardMaterial({ color: 0xa8272a, roughness: 0.55 }),
    crate: new THREE.MeshStandardMaterial({ color: 0x3b2a1c, roughness: 0.7 }),
    blackPlastic: new THREE.MeshStandardMaterial({ color: 0x1d1e20, roughness: 0.55 }),
    greenPlastic: new THREE.MeshStandardMaterial({ color: 0x2f5a3c, roughness: 0.55 }),
    brownGlass: new THREE.MeshStandardMaterial({ color: 0x4a2a10, roughness: 0.2, metalness: 0.1 }),
    greenGlass: new THREE.MeshStandardMaterial({ color: 0x1f5a2a, roughness: 0.2, metalness: 0.1 }),
    timber: new THREE.MeshStandardMaterial({ color: 0x8a7056, roughness: 0.95 }),
    blackPaint: new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.85 }),
    bottleTops: new THREE.MeshStandardMaterial({ color: 0xb59a52, roughness: 0.4, metalness: 0.6 }),
    breadCrate: new THREE.MeshStandardMaterial({ color: 0xc8561e, roughness: 0.6 }),
    loaf: new THREE.MeshStandardMaterial({ color: 0xc98a45, roughness: 0.85 }),
    bulb: new THREE.MeshStandardMaterial({ color: 0xfff2c4, emissive: 0xffd27a, emissiveIntensity: 1.2 }),
    tube: new THREE.MeshStandardMaterial({ color: 0xf3fbff, emissive: 0xe8f6ff, emissiveIntensity: 1.1 }),
    coals: new THREE.MeshStandardMaterial({ color: 0x2a0d05, emissive: 0xff5a1a, emissiveIntensity: 0.9 }),
    tyre: new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.95 }),
    hub: new THREE.MeshStandardMaterial({ color: 0xb8bcbf, roughness: 0.35, metalness: 0.8 }),
    truckWhite: new THREE.MeshStandardMaterial({ color: 0xeae7e1, roughness: 0.45, metalness: 0.2 }),
    truckGlass: new THREE.MeshStandardMaterial({ color: 0x1b232b, roughness: 0.12, metalness: 0.5 }),
    headlight: new THREE.MeshStandardMaterial({ color: 0xfff8e0, emissive: 0xfff2c0, emissiveIntensity: 0.6 }),
    taillight: new THREE.MeshStandardMaterial({ color: 0x7a0b0b, emissive: 0xff2a1a, emissiveIntensity: 0.6 }),
    stock: [0xd62e2e, 0xf2c230, 0x2e7dd6, 0x2aa84a, 0xf07d1a].map(
      (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.6 })
    ),
    chalk: new THREE.MeshStandardMaterial({
      map: t(chalkBoardTexture(['TODAY', 'Bread R18', 'Amagwinya R3', 'Airtime ✓', 'Loosies R2'])),
      roughness: 0.9,
    }),
    paraffin: new THREE.MeshStandardMaterial({ color: 0x2f6fb5, roughness: 0.5 }),
    gas: new THREE.MeshStandardMaterial({ color: 0xd9d4c8, roughness: 0.45, metalness: 0.4 }),
    rust: new THREE.MeshStandardMaterial({ map: t(corrugatedPaint('#8a5a3c', 91)), roughness: 0.7, metalness: 0.3 }),
    shutter: new THREE.MeshStandardMaterial({ map: t(rollerDoorTexture()), roughness: 0.45, metalness: 0.4 }),
  }
}

/** Barred serving hatch with stocked shelves and a counter, on a wall whose face is at z = F. */
function addHatch(root, mats, cx, cy, F, w, seed) {
  root.add(plane(w, 1.0, mats.darkInterior, cx, cy, F + 0.005))
  const per = Math.max(4, Math.floor(w / 0.29))
  for (let i = 0; i < 3; i++) {
    const shelfY = cy - 0.35 + i * 0.32
    root.add(box(w - 0.1, 0.03, 0.18, mats.wood, cx, shelfY, F + 0.09))
    for (let k = 0; k < per; k++) {
      const m = mats.stock[(k + i * 2 + seed) % mats.stock.length]
      root.add(box(0.16, 0.2, 0.12, m, cx - w / 2 + 0.25 + k * ((w - 0.4) / (per - 1)), shelfY + 0.11, F + 0.08))
    }
  }
  root.add(box(w + 0.3, 0.06, 0.45, mats.wood, cx, cy - 0.53, F + 0.3))
  const bars = Math.round(w / 0.22)
  for (let i = 0; i <= bars; i++) root.add(box(0.025, 1.0, 0.025, mats.steel, cx - w / 2 + (i * w) / bars, cy, F + 0.2))
  root.add(box(w, 0.04, 0.04, mats.steel, cx, cy + 0.5, F + 0.2))
  root.add(box(w, 0.04, 0.04, mats.steel, cx, cy - 0.5, F + 0.2))
  root.add(box(Math.min(1.4, w * 0.6), 0.05, 0.05, mats.tube, cx, cy + 0.62, F + 0.22))
}

/** Propped zinc flap over a hatch (~30° up) on two wooden sticks. */
function addFlap(root, mats, cx, cy, F, w) {
  const flap = new THREE.Group()
  flap.position.set(cx, cy + 0.58, F + 0.02)
  flap.rotation.x = -0.55
  flap.add(box(w + 0.3, 0.03, 1.0, mats.zinc, 0, 0, 0.5))
  root.add(flap)
  for (const sx of [-1, 1]) {
    const prop = box(0.04, 1.71, 0.04, mats.wood, cx + sx * (w / 2), cy + 0.285, F + 0.61)
    prop.rotation.x = 0.31
    root.add(prop)
  }
}

/** Chalkboard, a chair, crates and stock outside the shop front (z = F). */
function addFrontClutter(root, mats, F, halfW, seed) {
  const board = new THREE.Group()
  const face = plane(0.62, 0.78, mats.chalk, 0, 0.55, 0.05)
  face.rotation.x = -0.18
  board.add(face, box(0.66, 0.82, 0.03, mats.wood, 0, 0.55, 0.03))
  board.position.set(halfW * 0.45, 0, F + 1.0)
  board.rotation.y = -0.35
  root.add(board)
  root.add(plasticChair(seed % 2 ? mats.redPlastic : mats.whitePlastic, -halfW + 0.4, F + 0.9, 0.6))
  root.add(beerCrate(mats, halfW - 0.4, 0, F + 0.6, 0.3))
  if (seed % 3 !== 0) root.add(beerCrate(mats, halfW - 0.4, 0.3, F + 0.6, 0.1))
  if (seed % 2 === 0) {
    root.add(cyl(0.16, 0.16, 0.45, 10, mats.paraffin, halfW - 1.1, 0.225, F + 0.5))
  } else {
    root.add(cyl(0.18, 0.18, 0.6, 10, mats.gas, halfW - 1.1, 0.3, F + 0.45))
    root.add(cyl(0.06, 0.06, 0.12, 6, mats.steel, halfW - 1.1, 0.66, F + 0.45))
  }
}

function spazaSign(spot, textures, seed) {
  const tex = paintedSign(spot.name, spot.sub ?? 'AIRTIME · BREAD · COLD DRINKS · PARAFFIN', {
    bg: spot.signBg ?? '#f4efe2',
    fg: spot.signFg ?? '#b01e1e',
    accent: spot.signFg ? '#1b1c20' : '#1d3f8a',
    seed,
  })
  textures.push(tex)
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 })
}

/** Shipping-container spaza: barred hatch, zinc flap (or full canopy), roof sign. */
function buildContainerSpaza(spot, mats, textures, seed) {
  const root = new THREE.Group()
  const L = 6.06
  const D = 2.44
  const H = 2.6
  const wallTex = corrugatedPaint(spot.wall, seed)
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping
  wallTex.repeat.set(3, 1)
  textures.push(wallTex)
  const wall = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.62, metalness: 0.35 })
  const sign = spazaSign(spot, textures, seed)

  root.add(box(L, H, D, wall, 0, H / 2 + 0.12, 0))
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) root.add(box(0.14, H + 0.04, 0.14, mats.steel, sx * (L / 2 - 0.05), H / 2 + 0.12, sz * (D / 2 - 0.05)))
  }
  root.add(box(L + 0.02, 0.1, D + 0.02, mats.steel, 0, H + 0.12, 0))
  root.add(box(L + 0.3, 0.12, D + 0.3, mats.concrete, 0, 0.06, 0))

  const F = D / 2
  const hatchW = spot.canopy ? 3.6 : 2.6
  const hatchX = spot.canopy ? -0.3 : -0.6
  addHatch(root, mats, hatchX, 1.45, F, hatchW, seed)
  if (spot.canopy) {
    // flat zinc canopy over the whole front on two steel poles
    const canopy = box(L + 0.6, 0.05, 2.0, mats.zinc, 0, H + 0.05, F + 1.0)
    canopy.rotation.x = 0.07
    root.add(canopy)
    for (const sx of [-1, 1]) root.add(box(0.07, H - 0.05, 0.07, mats.steel, sx * (L / 2 + 0.15), (H - 0.05) / 2, F + 1.85))
  } else {
    addFlap(root, mats, hatchX, 1.45, F, hatchW)
  }

  root.add(plane(0.9, 1.95, mats.darkInterior, 2.2, 1.1, F + 0.01))
  root.add(box(0.95, 0.06, 0.06, mats.steel, 2.2, 2.1, F + 0.03))

  root.add(box(0.06, 0.7, 0.06, mats.steel, -2.1, H + 0.45, 0.6))
  root.add(box(0.06, 0.7, 0.06, mats.steel, 2.1, H + 0.45, 0.6))
  root.add(plane(5.2, 1.3, sign, 0, H + 1.2, 0.64))
  root.add(box(5.3, 1.38, 0.05, mats.steel, 0, H + 1.2, 0.6))

  addFrontClutter(root, mats, F, L / 2, seed)
  return { root, collider: { hw: L / 2 + 0.1, hd: D / 2 + 0.1, h: H + 1.8 } }
}

/** Small plastered (or face-brick) shop: painted shop-front wall, half-up roller shutter, barred hatch. */
function buildBrickSpaza(spot, mats, textures, seed) {
  const root = new THREE.Group()
  const W = 4.6
  const D = 3.4
  const H = 2.9
  const wallMat = spot.brick
    ? mats.brick
    : new THREE.MeshStandardMaterial({ color: spot.wall, map: mats.concrete.map, roughness: 0.93 })
  const sign = spazaSign(spot, textures, seed)

  root.add(box(W, H, D, wallMat, 0, H / 2, 0))
  root.add(box(W + 0.1, 0.3, D + 0.1, mats.concrete, 0, 0.15, 0))
  // parapet + mono-pitch zinc roof
  root.add(box(W + 0.12, 0.35, 0.14, wallMat, 0, H + 0.17, D / 2 - 0.07))
  const roof = box(W + 0.4, 0.05, D + 0.5, mats.zinc, 0, H + 0.12, -0.15)
  roof.rotation.x = -0.06
  root.add(roof)

  const F = D / 2
  // painted shop sign across the top of the front wall
  root.add(plane(W - 0.2, 0.7, sign, 0, H - 0.42, F + 0.01))
  // serving hatch on the left, steel door with a security gate on the right
  addHatch(root, mats, -0.75, 1.25, F, 2.2, seed)
  root.add(plane(0.95, 2.0, mats.darkInterior, 1.55, 1.0, F + 0.01))
  for (let i = 0; i < 5; i++) root.add(box(0.025, 2.0, 0.025, mats.steel, 1.17 + i * 0.19, 1.0, F + 0.05))
  // roller shutter rolled half-way up above the hatch
  root.add(plane(2.3, 0.35, mats.shutter, -0.75, 1.96, F + 0.03))
  root.add(box(2.4, 0.16, 0.18, mats.steel, -0.75, 2.15, F + 0.08))
  // small steel canopy
  const canopy = box(W + 0.2, 0.04, 1.1, mats.zinc, 0, H - 0.02, F + 0.55)
  canopy.rotation.x = 0.12
  root.add(canopy)

  addFrontClutter(root, mats, F + 0.4, W / 2, seed)
  return { root, collider: { hw: W / 2 + 0.1, hd: D / 2 + 0.1, h: H + 0.4 } }
}

/** Zinc shack spaza: patchwork rusty sheets, tyres holding the roof down, painted board. */
function buildShackSpaza(spot, mats, textures, seed) {
  const root = new THREE.Group()
  const W = 4.0
  const D = 3.0
  const H = 2.4
  const wallTex = corrugatedPaint(spot.wall, seed)
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping
  wallTex.repeat.set(2, 1)
  textures.push(wallTex)
  const wall = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.65, metalness: 0.35 })
  const sign = spazaSign(spot, textures, seed)

  root.add(box(W, H, D, wall, 0, H / 2, 0))
  // patched sheets
  root.add(box(1.2, 1.4, 0.02, mats.rust, 1.2, 0.9, -D / 2 - 0.01))
  root.add(box(0.02, 1.1, 1.3, mats.rust, -W / 2 - 0.01, 1.1, -0.4))
  root.add(box(1.0, 0.9, 0.02, mats.zinc, -1.3, 1.9, -D / 2 - 0.01))
  // roof sheet with tyres and bricks to hold it down
  const roof = box(W + 0.5, 0.04, D + 0.5, mats.zinc, 0, H + 0.1, 0)
  roof.rotation.x = 0.08
  root.add(roof)
  for (const [tx, tz] of [[-1.2, 0.5], [1.0, -0.6]]) {
    const tyre = cyl(0.32, 0.32, 0.2, 12, mats.tyre, tx, H + 0.25, tz)
    root.add(tyre)
  }
  root.add(box(0.22, 0.1, 0.11, mats.brick, 0.2, H + 0.2, 0.9))

  const F = D / 2
  addHatch(root, mats, -0.55, 1.3, F, 2.0, seed)
  addFlap(root, mats, -0.55, 1.3, F, 2.0)
  root.add(plane(0.8, 1.85, mats.darkInterior, 1.45, 0.93, F + 0.01))
  // hand-painted board on two poles beside the shack
  root.add(box(0.07, 3.3, 0.07, mats.wood, -W / 2 - 0.2, 1.65, F + 0.3))
  root.add(box(0.07, 3.3, 0.07, mats.wood, -W / 2 + 2.6, 1.65, F + 0.3))
  root.add(plane(2.7, 0.7, sign, -W / 2 + 1.2, 2.95, F + 0.34))

  addFrontClutter(root, mats, F, W / 2, seed)
  return { root, collider: { hw: W / 2 + 0.1, hd: D / 2 + 0.1, h: H + 0.6 } }
}

function buildSpaza(spot, mats, textures, seed) {
  if (spot.style === 'brick') return buildBrickSpaza(spot, mats, textures, seed)
  if (spot.style === 'shack') return buildShackSpaza(spot, mats, textures, seed)
  return buildContainerSpaza(spot, mats, textures, seed)
}

// ---------------------------------------------------------------------------
// GCWALI SA — bright yellow container refill shop from the reference photo
// ---------------------------------------------------------------------------

function drawGcwaliBadge(ctx, cx, cy, r, fg, bg) {
  ctx.fillStyle = bg
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = fg
  ctx.lineWidth = r * 0.08
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8)
    ctx.lineTo(cx + Math.cos(a) * r * 0.95, cy + Math.sin(a) * r * 0.95)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.arc(cx, cy, r * 0.68, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = fg
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `900 ${Math.round(r * 0.75)}px "Arial Black", Arial, sans-serif`
  ctx.fillText('SA', cx, cy + r * 0.04)
}

/** Lit billboard face: black GCWALI + sun badge on yellow. */
function gcwaliBillboardTexture() {
  return canvasTexture(1024, 576, (ctx, w, h) => {
    ctx.fillStyle = '#f6c90e'
    ctx.fillRect(0, 0, w, h)
    const glow = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.6)
    glow.addColorStop(0, 'rgba(255,245,190,0.55)')
    glow.addColorStop(1, 'rgba(255,245,190,0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#1b1b1b'
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    ctx.font = '900 120px "Arial Black", Arial, sans-serif'
    ctx.fillText('GCWALI', w * 0.68, h * 0.52)
    drawGcwaliBadge(ctx, w * 0.78, h * 0.5, 82, '#1b1b1b', 'rgba(0,0,0,0)')
  })
}

/** Roof-edge sign: dark bar + round badge, transparent around it. */
function gcwaliRoofSignTexture() {
  return canvasTexture(1024, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = '#1e1e1e'
    ctx.fillRect(20, 58, w * 0.66, 140)
    ctx.fillStyle = '#3b3b3b'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.font = '900 112px "Arial Black", Arial, sans-serif'
    ctx.fillText('GCWALI', 44, h / 2 + 4)
    drawGcwaliBadge(ctx, w * 0.8, h / 2, 118, '#f6c90e', '#1e1e1e')
  })
}

/** The colourful striped back wall inside the shop. */
function gcwaliStripesTexture() {
  return canvasTexture(512, 256, (ctx, w, h) => {
    const bands = ['#2b4c9b', '#f2c200', '#ffffff', '#2e9d4a', '#d6453a', '#f08a24', '#ffffff', '#2b4c9b']
    const bw = w / bands.length
    bands.forEach((c, i) => {
      for (let x = 0; x < bw; x += 8) {
        ctx.fillStyle = c
        ctx.fillRect(i * bw + x, 0, 5, h)
        ctx.fillStyle = '#f7f3ea'
        ctx.fillRect(i * bw + x + 5, 0, 3, h)
      }
    })
  })
}

function slatTexture() {
  return canvasTexture(256, 128, (ctx, w, h) => {
    for (let x = 0; x < w; x += 16) {
      ctx.fillStyle = '#2e1d12'
      ctx.fillRect(x, 0, 9, h)
      ctx.fillStyle = '#b98149'
      ctx.fillRect(x + 9, 0, 7, h)
    }
  })
}

function paverTexture() {
  const rand = makeRand(808)
  return canvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#6b4a3a'
      ctx.fillRect(0, 0, w, h)
      const bw = 32
      const bh = 16
      for (let row = 0; row * bh < h; row++) {
        const off = row % 2 ? bw / 2 : 0
        for (let col = -1; col * bw < w; col++) {
          const r = 150 + rand() * 40
          ctx.fillStyle = `rgb(${r | 0}, ${(r * 0.62) | 0}, ${(r * 0.48) | 0})`
          ctx.fillRect(col * bw + off + 1, row * bh + 1, bw - 2, bh - 2)
        }
      }
    },
    { repeat: [3, 2] }
  )
}

function buildGcwaliShop(mats, textures) {
  const root = new THREE.Group()
  const L = 6.06
  const D = 2.44
  const H = 2.6
  const B = 0.12
  const F = D / 2
  const t = (x) => {
    textures.push(x)
    return x
  }
  const yellowTex = t(corrugatedPaint('#f2c014', 131))
  yellowTex.wrapS = yellowTex.wrapT = THREE.RepeatWrapping
  yellowTex.repeat.set(3, 1)
  const yellow = new THREE.MeshStandardMaterial({
    map: yellowTex,
    emissive: 0xffc400,
    emissiveIntensity: 0.12,
    roughness: 0.5,
    metalness: 0.25,
  })
  const canopyMat = new THREE.MeshStandardMaterial({
    map: yellowTex,
    emissive: 0xffd04a,
    emissiveIntensity: 0.18,
    roughness: 0.5,
    metalness: 0.25,
    side: THREE.DoubleSide,
  })
  const stripeTex = t(gcwaliStripesTexture())
  const stripes = new THREE.MeshStandardMaterial({ map: stripeTex, emissive: 0xffffff, emissiveMap: stripeTex, emissiveIntensity: 0.45 })
  const slatTex = t(slatTexture())
  const slats = new THREE.MeshStandardMaterial({ map: slatTex, roughness: 0.7 })
  const boardTex = t(gcwaliBillboardTexture())
  const board = new THREE.MeshStandardMaterial({ map: boardTex, emissive: 0xffffff, emissiveMap: boardTex, emissiveIntensity: 0.95 })
  const roofSignTex = t(gcwaliRoofSignTexture())
  const roofSign = new THREE.MeshStandardMaterial({ map: roofSignTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 })
  const pavers = new THREE.MeshStandardMaterial({ map: t(paverTexture()), roughness: 0.95 })
  const interior = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, emissive: 0xfff6e0, emissiveIntensity: 0.35, roughness: 0.8 })
  const tub = new THREE.MeshStandardMaterial({ color: 0xf0efe9, emissive: 0xfff8ea, emissiveIntensity: 0.25, roughness: 0.3 })
  const black = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.5, metalness: 0.4 })

  // forecourt pavers + plinth
  const paveGeo = plane(L + 2.4, 3.6, pavers, 0, 0.035, F + 1.6)
  paveGeo.rotation.x = -Math.PI / 2
  root.add(paveGeo)
  root.add(box(L + 0.2, B, D + 0.2, mats.concrete, 0, B / 2, 0))

  // container shell with the long front side opened up
  root.add(box(L, H, 0.08, yellow, 0, B + H / 2, -F + 0.04))
  for (const sx of [-1, 1]) root.add(box(0.08, H, D, yellow, sx * (L / 2 - 0.04), B + H / 2, 0))
  root.add(box(L, 0.08, D, yellow, 0, B + H, 0))
  root.add(box(L - 0.16, 0.04, D - 0.1, interior, 0, B + 0.02, 0))
  root.add(box(L, 0.45, 0.12, yellow, 0, B + H - 0.22, F - 0.06))
  for (const sx of [-1, 1]) root.add(box(0.5, H, 0.12, yellow, sx * (L / 2 - 0.25), B + H / 2, F - 0.06))
  // inside: interior lining, striped back wall, shelves of refill tubs, slatted counter
  for (const sx of [-1, 1]) root.add(plane(D - 0.1, H - 0.1, interior, sx * (L / 2 - 0.09), B + H / 2, 0).rotateY(-sx * (Math.PI / 2)))
  root.add(plane(L - 0.2, H - 0.5, stripes, 0, B + 1.45, -F + 0.09))
  for (let s = 0; s < 3; s++) {
    const y = B + 1.0 + s * 0.48
    root.add(box(L - 0.4, 0.04, 0.4, mats.wood, 0, y, -F + 0.3))
    for (let k = 0; k < 14; k++) {
      const x = -L / 2 + 0.45 + k * 0.38
      const mat = (k + s) % 4 === 0 ? mats.stock[(k + s) % mats.stock.length] : tub
      root.add(box(0.28, 0.24, 0.26, mat, x, y + 0.14, -F + 0.3))
    }
  }
  root.add(box(L * 0.42, 1.0, 0.5, mats.wood, 0, B + 0.5, F - 0.55))
  root.add(plane(L * 0.42, 0.98, slats, 0, B + 0.5, F - 0.29))
  root.add(box(L * 0.42 + 0.1, 0.05, 0.6, mats.wood, 0, B + 1.03, F - 0.55))
  for (const sx of [-1, 1]) {
    // side counters with bulk dispensers and sacks
    root.add(box(1.5, 0.9, 0.5, interior, sx * 2.0, B + 0.45, F - 0.55))
    for (let k = 0; k < 3; k++) root.add(cyl(0.14, 0.14, 0.38, 10, tub, sx * 2.0 + (k - 1) * 0.42, B + 1.1, F - 0.55))
    root.add(box(1.3, 0.25, 0.3, mats.stock[sx > 0 ? 0 : 3], sx * 2.0, B + 0.14, F - 0.15))
  }
  // glazing mullions
  for (const x of [-1.6, -0.65, 0.65, 1.6]) root.add(box(0.05, H - 0.55, 0.05, black, x, B + (H - 0.55) / 2, F - 0.02))
  root.add(box(L - 1.0, 0.05, 0.05, black, 0, B + 1.05, F - 0.02))
  // poster frames on the pillars
  for (const sx of [-1, 1]) {
    root.add(plane(0.42, 0.62, mats.whitePlastic, sx * (L / 2 - 0.25), B + 1.55, F + 0.005))
    root.add(plane(0.32, 0.45, mats.stock[sx > 0 ? 4 : 1], sx * (L / 2 - 0.25), B + 1.55, F + 0.01))
  }
  // wall sconces throwing light up and down
  for (const x of [-2.8, -1.2, 1.2, 2.8]) {
    root.add(box(0.12, 0.26, 0.12, black, x, B + H - 0.55, F + 0.08))
    root.add(box(0.1, 0.06, 0.1, mats.bulb, x, B + H - 0.4, F + 0.08))
  }
  // big corrugated canopy and fascia
  const canopy = box(L + 1.7, 0.06, D + 2.2, canopyMat, 0, B + H + 0.32, 0.6)
  canopy.rotation.x = 0.05
  root.add(canopy)
  root.add(box(L + 1.7, 0.2, 0.05, canopyMat, 0, B + H + 0.22, 0.6 + (D + 2.2) / 2))
  // roof-edge logo sign
  root.add(plane(3.2, 0.8, roofSign, -1.2, B + H + 0.82, F + 0.9))
  // lit billboard on two black posts behind the container (off for now — set GCWALI_BILLBOARD true)
  if (GCWALI_BILLBOARD) {
    for (const sx of [-1, 1]) root.add(box(0.12, 6.2, 0.12, black, sx * 1.3, 3.1, -F - 0.45))
    root.add(box(3.6, 2.1, 0.2, black, 0, 5.3, -F - 0.45))
    root.add(plane(3.4, 1.9, board, 0, 5.3, -F - 0.34))
  }
  // round black water drum out front (refill shop)
  root.add(cyl(0.45, 0.45, 0.95, 16, black, L / 2 + 0.7, 0.48, F + 1.6))

  const light = new THREE.PointLight(0xffd27a, 1.2, 11, 1.6)
  light.position.set(0, B + H - 0.2, F + 1.2)
  const baked = bakeStatic(root)
  baked.add(light)
  return { root: baked, collider: { hw: L / 2 + 0.1, hd: D / 2 + 0.1, h: 6.5 } }
}

// ---------------------------------------------------------------------------
// Extra taverns (from reference photos)
// ---------------------------------------------------------------------------

/** Drink-price poster: bottles on the left, big red prices on the right. */
function pricePosterTexture(rows, seed) {
  const rand = makeRand(seed)
  return canvasTexture(256, 320, (ctx, w, h) => {
    ctx.fillStyle = '#f4f1ea'
    ctx.fillRect(0, 0, w, h)
    rows.forEach((price, i) => {
      const y = i * (h / rows.length)
      const rh = h / rows.length
      ctx.fillStyle = i % 2 ? '#1c1c1c' : '#f4f1ea'
      ctx.fillRect(0, y, w, rh)
      for (let b = 0; b < 2; b++) {
        ctx.fillStyle = ['#3d6b35', '#7a3c12', '#c9b27a', '#a51d1d'][(i + b + seed) % 4]
        const bx = 18 + b * 30
        ctx.fillRect(bx, y + rh * 0.28, 18, rh * 0.6)
        ctx.fillRect(bx + 5, y + rh * 0.12, 8, rh * 0.18)
      }
      ctx.fillStyle = '#d32020'
      ctx.font = '900 64px Impact, "Arial Black", sans-serif'
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      ctx.fillText(price, w - 12, y + rh / 2)
    })
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = `rgba(90, 70, 40, ${rand() * 0.15})`
      ctx.fillRect(rand() * w, rand() * h, 2 + rand() * 6, 1 + rand() * 3)
    }
  })
}

/** Generic red cola sign (no real brand): white script + bottle. */
function colaSignTexture(tagline) {
  return canvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#c8161d'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#f4f1ea'
    ctx.lineWidth = 8
    ctx.strokeRect(10, 10, w - 20, h - 20)
    ctx.fillStyle = '#3b1408'
    ctx.beginPath()
    ctx.moveTo(70, 40)
    ctx.lineTo(90, 40)
    ctx.lineTo(96, 90)
    ctx.lineTo(108, 120)
    ctx.lineTo(104, 220)
    ctx.lineTo(56, 220)
    ctx.lineTo(52, 120)
    ctx.lineTo(64, 90)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#f4f1ea'
    ctx.font = 'italic 900 70px "Brush Script MT", "Segoe Script", Georgia, serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText('Ice Cold', 140, 100)
    ctx.font = 'bold 34px Arial, sans-serif'
    ctx.fillText(tagline, 145, 175)
  })
}

/** Hand-painted "WELCOME TO … BAR" board: red WELCOME, blue TO, black name. */
function welcomeBoardTexture(name, seed) {
  const rand = makeRand(seed)
  return canvasTexture(1024, 160, (ctx, w, h) => {
    ctx.fillStyle = '#f2efe6'
    ctx.fillRect(0, 0, w, h)
    ctx.textBaseline = 'middle'
    ctx.font = '900 104px Impact, "Arial Black", sans-serif'
    ctx.fillStyle = '#c81e1e'
    ctx.strokeStyle = '#3a0c0c'
    ctx.lineWidth = 4
    ctx.save()
    ctx.translate(24, h / 2 + 4)
    ctx.rotate(-0.015)
    ctx.fillText('WELCOME', 0, 0)
    ctx.strokeText('WELCOME', 0, 0)
    ctx.restore()
    const ww = ctx.measureText('WELCOME').width
    ctx.font = 'italic 900 46px Arial, sans-serif'
    ctx.fillStyle = '#1f5fb0'
    ctx.fillText('TO', 36 + ww, h / 2 + 26)
    ctx.font = '900 104px Impact, "Arial Black", sans-serif'
    ctx.fillStyle = '#151515'
    let size = 104
    while (ctx.measureText(name).width > w - ww - 140 && size > 50) {
      size -= 6
      ctx.font = `900 ${size}px Impact, "Arial Black", sans-serif`
    }
    ctx.fillText(name, 110 + ww, h / 2 + 4)
    for (let i = 0; i < 300; i++) {
      ctx.fillStyle = `rgba(120, 100, 70, ${rand() * 0.16})`
      ctx.fillRect(rand() * w, rand() * h, 2 + rand() * 8, 1 + rand() * 2)
    }
  })
}

function dish(root, mats, x, y, z, ry) {
  const g = new THREE.Group()
  const d = cyl(0.55, 0.45, 0.08, 14, mats.whitePlastic, 0, 0, 0)
  d.rotation.x = Math.PI / 2 - 0.5
  g.add(d)
  g.add(box(0.05, 0.05, 0.6, mats.steel, 0, -0.05, 0.3))
  g.add(box(0.08, 0.08, 0.12, mats.blackPaint, 0, -0.05, 0.6))
  g.position.set(x, y, z)
  g.rotation.y = ry
  root.add(g)
}

/** Warm mustard plaster with damp at the bottom and dusty streaks (tavern walls). */
function ochrePlasterTexture() {
  const rand = makeRand(515)
  return canvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#e8b062'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 70; i++) {
        const v = rand()
        ctx.fillStyle = v > 0.5 ? `rgba(255, 220, 160, ${rand() * 0.25})` : `rgba(160, 100, 40, ${rand() * 0.2})`
        ctx.beginPath()
        ctx.ellipse(rand() * w, rand() * h, 8 + rand() * 30, 5 + rand() * 18, rand() * 3, 0, Math.PI * 2)
        ctx.fill()
      }
      grime(ctx, w, h, rand, { streaks: 8, bottom: 0.18 })
    },
    { repeat: [2, 1] }
  )
}

/** Long plastered tavern (photo 1): ochre walls, black dado, price posters, pillared entrance. */
function buildPlasterTavern(spot, mats, textures) {
  const root = new THREE.Group()
  const H = 3.4
  const D = 7
  const F = D / 2
  const t = (x) => {
    textures.push(x)
    return x
  }
  const ochre = new THREE.MeshStandardMaterial({
    map: t(ochrePlasterTexture()),
    emissive: 0x2a1806,
    emissiveIntensity: 0.6,
    roughness: 0.92,
  })
  const sign = new THREE.MeshStandardMaterial({
    map: t(paintedSign(spot.name, 'COLD BEERS · CIDERS · SPIRITS · OPEN LATE', { bg: '#1b1b1b', fg: '#f2f2f2', accent: '#d8c27a', seed: 61 })),
    roughness: 0.8,
  })
  const posterA = new THREE.MeshStandardMaterial({ map: t(pricePosterTexture(['R7.00', 'R41.50'], 3)), roughness: 0.85 })
  const posterB = new THREE.MeshStandardMaterial({ map: t(pricePosterTexture(['R11.00', 'R78.00'], 5)), roughness: 0.85 })
  const posterC = new THREE.MeshStandardMaterial({ map: t(pricePosterTexture(['R10', 'R18', 'R25'], 7)), roughness: 0.85 })
  const cola = new THREE.MeshStandardMaterial({ map: t(colaSignTexture('sold here')), roughness: 0.7 })

  // left block (bar room) and recessed right block (entrance porch)
  root.add(box(8.6, H, D, ochre, -2.2, H / 2, 0))
  root.add(box(4.4, H, D - 1.6, ochre, 4.3, H / 2, -0.8))
  root.add(box(13.2, 0.35, D + 0.2, ochre, 0, H + 0.17, 0))
  root.add(box(13.4, 0.12, D + 0.4, mats.concrete, 0, H + 0.4, 0))
  // black-painted dado and plinth along the bar room
  root.add(plane(8.6, 1.3, mats.blackPaint, -2.2, 1.05, F + 0.01))
  root.add(box(13.4, 0.35, 0.2, mats.blackPaint, 0, 0.17, F + 0.05))
  // steel-framed window with dark panes
  root.add(plane(3.4, 1.9, mats.darkInterior, -2.6, 1.75, F + 0.02))
  for (let i = 0; i <= 4; i++) root.add(box(0.06, 1.95, 0.06, mats.blackPaint, -4.3 + i * 0.85, 1.75, F + 0.05))
  for (const y of [0.8, 1.42, 2.06, 2.7]) root.add(box(3.45, 0.06, 0.06, mats.blackPaint, -2.6, y, F + 0.05))
  root.add(box(3.6, 0.1, 0.25, mats.blackPaint, -2.6, 0.75, F + 0.12))
  // name board above the window, price posters on the left
  root.add(plane(3.8, 0.95, sign, -2.6, 3.05, F + 0.03))
  root.add(plane(1.3, 1.1, posterA, -5.7, 2.75, F + 0.03))
  root.add(plane(1.3, 1.1, posterB, -5.7, 1.55, F + 0.03))
  // entrance porch: pillars, beam, two dark doorways with security gates, steps
  for (const px of [2.25, 4.35, 6.3]) root.add(box(0.5, H, 0.5, ochre, px, H / 2, F - 0.25))
  root.add(box(4.5, 0.6, 1.6, ochre, 4.3, H - 0.3, F - 0.8))
  for (const dx of [3.3, 5.35]) {
    root.add(plane(1.2, 2.2, mats.darkInterior, dx, 1.3, F - 1.59))
    for (let i = 0; i < 6; i++) root.add(box(0.03, 2.1, 0.03, mats.blackPaint, dx - 0.55 + i * 0.22, 1.3, F - 1.5))
    root.add(box(1.2, 0.05, 0.05, mats.blackPaint, dx, 1.3, F - 1.5))
  }
  root.add(plane(1.6, 0.8, cola, 4.3, H - 0.3, F + 0.01))
  root.add(plane(0.55, 1.1, posterC, 2.25, 1.9, F + 0.01))
  root.add(box(0.22, 0.18, 0.18, mats.blackPaint, 5.4, H - 0.75, F + 0.1))
  root.add(box(0.16, 0.12, 0.04, mats.tube, 5.4, H - 0.75, F + 0.2))
  root.add(box(4.8, 0.18, 1.1, mats.concrete, 4.3, 0.09, F + 0.45))
  root.add(box(4.8, 0.18, 0.6, mats.concrete, 4.3, 0.27, F - 0.1))
  // white board leaning by the steps, satellite dish on the roof
  const board = box(1.0, 0.8, 0.04, mats.whitePlastic, 1.4, 0.38, F + 0.35)
  board.rotation.x = -0.25
  root.add(board)
  dish(root, mats, -1.0, H + 0.95, F - 1.2, 0.4)
  root.add(box(0.06, 0.6, 0.06, mats.steel, -1.0, H + 0.6, F - 1.4))

  return {
    root: bakeStatic(root),
    colliders: [
      { lx: -2.2, lz: 0, hw: 4.3, hd: F },
      { lx: 4.3, lz: -0.8, hw: 2.2, hd: F - 0.8 },
    ],
  }
}

/** Small shack bar (photo 2): painted walls, zinc veranda on poles, plastic chairs. */
function buildShackBar(spot, mats, textures) {
  const root = new THREE.Group()
  const W = 8
  const D = 5
  const H = 2.7
  const F = D / 2
  const t = (x) => {
    textures.push(x)
    return x
  }
  const walls = new THREE.MeshStandardMaterial({ color: 0xd9a08a, map: mats.concrete.map, roughness: 0.93 })
  const welcome = new THREE.MeshStandardMaterial({ map: t(welcomeBoardTexture(spot.name, 19)), roughness: 0.85 })
  const cola = new THREE.MeshStandardMaterial({ map: t(colaSignTexture('share a cold one')), roughness: 0.7 })

  root.add(box(W, H, D, walls, 0, H / 2, 0))
  // zinc lean-to roof running out over the veranda
  const roof = box(W + 1.2, 0.05, D + 2.8, mats.zinc, 0, H + 0.12, 1.35)
  roof.rotation.x = 0.06
  root.add(roof)
  for (const px of [-3.3, -2.7, 3.5, 4.0]) {
    const post = cyl(0.07, 0.09, H - 0.05, 6, mats.timber, px, (H - 0.05) / 2, F + 2.55)
    post.rotation.z = (px % 2) * 0.02
    root.add(post)
  }
  root.add(box(W + 0.6, 0.12, 0.1, mats.timber, 0.3, H - 0.12, F + 2.6))
  // hand-painted welcome board on the veranda front, cola poster on the right
  root.add(plane(6.0, 0.95, welcome, 0.4, H - 0.65, F + 2.68))
  root.add(plane(1.15, 1.6, cola, 3.75, 1.65, F + 2.68))
  // open doorway (left) with a globe lamp, window (right)
  root.add(plane(1.1, 2.1, mats.darkInterior, -2.7, 1.05, F + 0.01))
  root.add(box(1.3, 0.1, 0.06, mats.timber, -2.7, 2.15, F + 0.03))
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), mats.bulb)
  globe.position.set(-1.95, 2.25, F + 0.12)
  root.add(globe)
  root.add(plane(2.4, 1.3, mats.glassWarm, 1.0, 1.65, F + 0.01))
  root.add(box(2.5, 0.07, 0.07, mats.whitePlastic, 1.0, 2.31, F + 0.03))
  root.add(box(2.5, 0.07, 0.07, mats.whitePlastic, 1.0, 0.99, F + 0.03))
  for (const wx of [-0.22, 0.6, 2.22]) root.add(box(0.07, 1.35, 0.07, mats.whitePlastic, wx, 1.65, F + 0.03))
  // green plastic table with bottles, black plastic chairs, a small side table
  const tbl = SHACKBAR_TABLE
  root.add(box(2.4, 0.05, 0.8, mats.greenPlastic, tbl.x, 0.74, tbl.z))
  for (const [lx, lz] of [[-1.1, -0.35], [1.1, -0.35], [-1.1, 0.35], [1.1, 0.35]]) {
    root.add(box(0.05, 0.74, 0.05, mats.greenPlastic, tbl.x + lx, 0.37, tbl.z + lz))
  }
  for (const [bx, glass] of [[-0.6, mats.brownGlass], [-0.35, mats.greenGlass], [0.5, mats.brownGlass], [0.75, mats.brownGlass]]) {
    root.add(cyl(0.035, 0.04, 0.26, 8, glass, tbl.x + bx, 0.9, tbl.z))
  }
  for (const c of SHACKBAR_CHAIRS) root.add(plasticChair(mats.blackPlastic, c.x, c.z, c.yaw))
  root.add(box(0.9, 0.05, 0.5, mats.timber, 3.1, 0.7, F + 2.0))
  for (const [lx, lz] of [[-0.4, -0.2], [0.4, -0.2], [-0.4, 0.2], [0.4, 0.2]]) root.add(box(0.04, 0.7, 0.04, mats.timber, 3.1 + lx, 0.35, F + 2.0 + lz))
  // a couple of empty bottles on the sand
  root.add(cyl(0.035, 0.04, 0.26, 8, mats.brownGlass, 2.7, 0.04, F + 3.2).rotateZ(Math.PI / 2))
  root.add(cyl(0.035, 0.04, 0.26, 8, mats.greenGlass, -0.8, 0.04, F + 3.4).rotateX(Math.PI / 2))
  // braai stand beside the door
  root.add(box(0.7, 0.3, 0.5, mats.steel, -4.6, 0.95, F + 1.2))
  root.add(box(0.66, 0.04, 0.46, mats.coals, -4.6, 1.1, F + 1.2))
  for (const [lx, lz] of [[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2]]) root.add(box(0.04, 0.85, 0.04, mats.steel, -4.6 + lx, 0.42, F + 1.2 + lz))
  // satellite dish on its own pole
  root.add(box(0.07, 3.4, 0.07, mats.timber, -4.9, 1.7, F - 0.2))
  dish(root, mats, -4.9, 3.3, F - 0.1, 0.5)

  return {
    root: bakeStatic(root),
    colliders: [{ lx: 0, lz: 0, hw: W / 2, hd: F }],
  }
}

/** Face-brick tavern with zinc veranda, string lights, plastic chairs and a braai drum. */
function buildTavern(name, mats, textures) {
  const root = new THREE.Group()
  const W = 10
  const D = 6
  const H = 3.2
  const bodyZ = -1.5
  const front = bodyZ + D / 2
  const signTex = paintedSign(name, 'COLD ONES · SHISANYAMA SATURDAYS · NO CREDIT', {
    bg: '#14365c',
    fg: '#ffd23f',
    accent: '#f4efe2',
    seed: 41,
  })
  textures.push(signTex)
  const sign = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: 0xffffff,
    emissiveMap: signTex,
    emissiveIntensity: 0.25,
    roughness: 0.8,
  })

  root.add(box(W, H, D, mats.brick, 0, H / 2, bodyZ))
  root.add(box(W + 0.2, 0.25, D + 0.2, mats.concrete, 0, H + 0.05, bodyZ))
  const roof = box(W + 0.8, 0.08, D + 3.2, mats.zinc, 0, H + 0.3, bodyZ + 1.3)
  roof.rotation.x = 0.05
  root.add(roof)
  // stoep + veranda posts
  root.add(box(W + 0.4, 0.2, 2.6, mats.concrete, 0, 0.1, front + 1.3))
  for (const px of [-W / 2, -W / 6, W / 6, W / 2]) root.add(box(0.1, H, 0.1, mats.steel, px, H / 2, front + 2.5))
  root.add(box(W + 0.2, 0.1, 0.1, mats.steel, 0, H, front + 2.5))
  // string lights along the veranda edge
  for (let i = 0; i < 14; i++) {
    const x = -W / 2 + (i + 0.5) * (W / 14)
    const sag = Math.sin(((i + 0.5) / 14) * Math.PI * 3) * 0.08
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), mats.bulb)
    bulb.position.set(x, H - 0.2 - Math.abs(sag), front + 2.45)
    root.add(bulb)
  }
  // door, barred windows, sign
  root.add(plane(1.2, 2.2, mats.darkInterior, 2.4, 1.1, front + 0.01))
  root.add(box(1.4, 0.1, 0.08, mats.wood, 2.4, 2.25, front + 0.04))
  for (const wx of [-3, -0.6]) {
    root.add(plane(1.6, 1.0, mats.glassWarm, wx, 1.65, front + 0.01))
    for (let i = 0; i <= 6; i++) root.add(box(0.025, 1.0, 0.025, mats.steel, wx - 0.8 + i * 0.267, 1.65, front + 0.05))
    root.add(box(1.7, 0.08, 0.12, mats.concrete, wx, 1.12, front + 0.06))
  }
  root.add(plane(6.4, 1.0, sign, -1.2, H - 0.55 + 0.05, front + 0.03))
  // outside seating
  for (const [tx, tz] of [[-2.8, front + 4.4], [1.4, front + 4.9]]) {
    root.add(plasticTable(mats.whitePlastic, tx, tz))
    root.add(plasticChair(mats.whitePlastic, tx - 0.75, tz, Math.PI / 2))
    root.add(plasticChair(mats.whitePlastic, tx + 0.75, tz, -Math.PI / 2))
    root.add(plasticChair(mats.redPlastic, tx, tz + 0.8, Math.PI))
  }
  // crates stacked against the wall
  for (let i = 0; i < 4; i++) root.add(beerCrate(mats, -4.4 + (i % 2) * 0.55, 0.2 + Math.floor(i / 2) * 0.3, front + 0.4))
  // braai drum
  const drum = new THREE.Group()
  const half = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 12, 1, true, 0, Math.PI), mats.steel)
  half.rotation.z = Math.PI / 2
  half.rotation.x = Math.PI
  half.position.y = 0.85
  drum.add(half)
  drum.add(box(0.8, 0.06, 0.5, mats.coals, 0, 0.8, 0))
  for (const [lx, lz] of [[-0.35, -0.2], [0.35, -0.2], [-0.35, 0.2], [0.35, 0.2]]) drum.add(box(0.04, 0.6, 0.04, mats.steel, lx, 0.3, lz))
  drum.position.set(4.2, 0, front + 4.2)
  root.add(drum)
  // speaker on the stoep
  root.add(box(0.5, 0.8, 0.45, mats.darkInterior, 4.1, 0.6, front + 0.6))

  const coalLight = new THREE.PointLight(0xff6a2a, 0.8, 6, 1.6)
  coalLight.position.set(4.2, 1.2, front + 4.2)
  const baked = bakeStatic(root)
  baked.add(coalLight)
  return {
    root: baked,
    speakerLocal: new THREE.Vector3(4.1, 0.8, front + 0.6),
    collider: { hw: W / 2 + 0.2, hd: D / 2 + 0.2, offsetZ: bodyZ, h: H + 0.4 },
  }
}

/** Box truck: white cab + bread-branded cargo box with a roller door. Front faces +Z. */
function buildBreadTruck(mats, textures) {
  const root = new THREE.Group()
  const panelTex = breadPanelTexture()
  const doorTex = rollerDoorTexture()
  textures.push(panelTex, doorTex)
  const panel = new THREE.MeshStandardMaterial({ map: panelTex, roughness: 0.5, metalness: 0.1 })
  const doorMat = new THREE.MeshStandardMaterial({ map: doorTex, roughness: 0.45, metalness: 0.4 })

  const body = new THREE.Group()
  body.add(box(1.9, 0.3, 6.2, mats.steel, 0, 0.75, 0))
  // cab
  body.add(box(2.25, 1.15, 1.8, mats.truckWhite, 0, 1.45, 2.25))
  body.add(box(2.2, 0.75, 1.5, mats.truckWhite, 0, 2.38, 2.1))
  const windscreen = box(2.0, 0.72, 0.05, mats.truckGlass, 0, 2.35, 2.88)
  windscreen.rotation.x = -0.12
  body.add(windscreen)
  for (const sx of [-1, 1]) body.add(box(0.05, 0.6, 1.0, mats.truckGlass, sx * 1.11, 2.35, 2.2))
  body.add(box(2.3, 0.28, 0.2, mats.steel, 0, 0.95, 3.2))
  for (const sx of [-1, 1]) {
    body.add(box(0.36, 0.2, 0.05, mats.headlight, sx * 0.82, 1.3, 3.16))
    body.add(box(0.2, 0.32, 0.05, mats.taillight, sx * 1.0, 1.2, -3.06))
    body.add(box(0.04, 0.25, 0.18, mats.steel, sx * 1.22, 2.25, 2.95))
  }
  // cargo box
  body.add(box(2.35, 2.4, 4.3, mats.truckWhite, 0, 2.15, -0.95))
  for (const sx of [-1, 1]) {
    const side = plane(4.1, 1.55, panel, sx * 1.18, 2.25, -0.95)
    side.rotation.y = sx * (Math.PI / 2)
    body.add(side)
  }
  body.add(box(2.36, 0.12, 4.32, mats.steel, 0, 0.98, -0.95))
  const baked = bakeStatic(body)
  root.add(baked)

  // roller door (animated during delivery)
  const door = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.2), doorMat)
  door.rotation.y = Math.PI
  door.position.set(0, 2.15, -3.16)
  const doorPivot = new THREE.Group()
  doorPivot.position.set(0, 3.25, 0)
  door.position.y -= 3.25
  doorPivot.add(door)
  const interior = plane(2.1, 2.2, mats.darkInterior, 0, 2.15, -3.105)
  interior.rotation.y = Math.PI
  root.add(interior, doorPivot)
  // bread crates visible in the open doorway
  for (let i = 0; i < 6; i++) {
    const c = box(0.55, 0.28, 0.06, mats.breadCrate, -0.6 + (i % 3) * 0.6, 1.25 + Math.floor(i / 3) * 0.3, -3.1)
    c.renderOrder = 1
    root.add(c)
  }

  const wheels = []
  for (const [wx, wz] of [[-1.02, 2.1], [1.02, 2.1], [-1.02, -1.9], [1.02, -1.9]]) {
    const w = new THREE.Group()
    const tyre = new THREE.Mesh(new THREE.CylinderGeometry(TRUCK_WHEEL_R, TRUCK_WHEEL_R, 0.32, 14), mats.tyre)
    tyre.rotation.z = Math.PI / 2
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.34, 8), mats.hub)
    hub.rotation.z = Math.PI / 2
    w.add(tyre, hub)
    w.position.set(wx, TRUCK_WHEEL_R, wz)
    root.add(w)
    wheels.push(w)
  }
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true
      o.receiveShadow = true
    }
  })
  return { root, wheels, doorPivot, door }
}

function buildBreadCrate(mats) {
  const g = new THREE.Group()
  g.add(box(0.6, 0.3, 0.45, mats.breadCrate, 0, 0.15, 0))
  for (let i = 0; i < 4; i++) {
    const loaf = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.24, 3, 6), mats.loaf)
    loaf.rotation.z = Math.PI / 2
    loaf.position.set(0, 0.34, -0.16 + i * 0.11)
    g.add(loaf)
  }
  return bakeStatic(g)
}

/** Kasi mongrel ("pavement special") with pivots for legs, head and tail. Front faces +Z. */
function buildDogRig(coatIndex, textures) {
  void textures
  const coat = DOG_COATS[coatIndex % DOG_COATS.length]
  const fur = new THREE.MeshStandardMaterial({ color: coat.base, roughness: 0.95 })
  const patch = new THREE.MeshStandardMaterial({ color: coat.patch, roughness: 0.95 })
  const dark = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4 })
  const root = new THREE.Group()
  const body = new THREE.Group()
  body.position.y = 0.42
  root.add(body)

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.44, 4, 8), fur)
  torso.rotation.x = Math.PI / 2
  torso.scale.set(1, 1, 1.12)
  body.add(torso)
  const belly = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.3, 3, 6), patch)
  belly.rotation.x = Math.PI / 2
  belly.position.set(0, -0.06, 0.08)
  body.add(belly)

  const head = new THREE.Group()
  head.position.set(0, 0.12, 0.32)
  body.add(head)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.18, 6), fur)
  neck.rotation.x = 0.7
  neck.position.set(0, 0.02, 0.02)
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), fur)
  skull.scale.set(1, 0.92, 1.1)
  skull.position.set(0, 0.1, 0.1)
  const snout = box(0.1, 0.09, 0.15, patch, 0, 0.06, 0.22)
  const nose = box(0.05, 0.04, 0.03, dark, 0, 0.09, 0.3)
  const jaw = box(0.08, 0.03, 0.12, patch, 0, 0.0, 0.2)
  head.add(neck, skull, snout, nose, jaw)
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 4), fur)
    ear.position.set(sx * 0.065, 0.21, 0.07)
    ear.rotation.z = -sx * 0.35
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 5, 4), dark)
    eye.position.set(sx * 0.05, 0.13, 0.19)
    head.add(ear, eye)
  }

  const legs = []
  for (const [lx, lz] of [[-0.08, 0.2], [0.08, 0.2], [-0.08, -0.2], [0.08, -0.2]]) {
    const pivot = new THREE.Group()
    pivot.position.set(lx, -0.04, lz)
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.38, 5), fur)
    leg.position.y = -0.19
    const paw = box(0.06, 0.03, 0.08, patch, 0, -0.37, 0.015)
    pivot.add(leg, paw)
    body.add(pivot)
    legs.push(pivot)
  }

  const tail = new THREE.Group()
  tail.position.set(0, 0.07, -0.33)
  const tailMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.03, 0.3, 5), fur)
  tailMesh.position.y = 0.15
  tail.add(tailMesh)
  tail.rotation.x = -0.7
  body.add(tail)

  root.traverse((o) => {
    if (o.isMesh) o.castShadow = true
  })
  return { root, body, head, jaw, legs, tail, materials: [fur, patch, dark] }
}

// ---------------------------------------------------------------------------
// GLB loading — cached, with real-world-scale respect and graceful fallback.
// ---------------------------------------------------------------------------

function makeLoader() {
  const loader = new GLTFLoader()
  const draco = new DRACOLoader()
  draco.setDecoderPath(DRACO)
  loader.setDRACOLoader(draco)
  return { loader, draco }
}

/**
 * Model in Blender at 1 unit = 1 metre and the size is kept as-is.
 * If it is way off (wrong units), it is scaled to EXPECTED_SIZE.
 */
function prepareGlb(scene, expected) {
  scene.updateMatrixWorld(true)
  const box3 = new THREE.Box3().setFromObject(scene)
  const size = box3.getSize(new THREE.Vector3())
  const horizontal = Math.max(size.x, size.z, 0.001)
  const ratio = horizontal / expected
  if (ratio < 0.5 || ratio > 2) scene.scale.multiplyScalar(expected / horizontal)
  scene.updateMatrixWorld(true)
  const b = new THREE.Box3().setFromObject(scene)
  const c = b.getCenter(new THREE.Vector3())
  scene.position.x -= c.x
  scene.position.z -= c.z
  scene.position.y -= b.min.y
  scene.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true
      o.receiveShadow = true
    }
    if (o.isCamera || o.isLight) o.visible = false
  })
  const holder = new THREE.Group()
  holder.add(scene)
  return holder
}

function findClip(clips, pattern) {
  return clips.find((c) => pattern.test(c.name)) ?? null
}

// ---------------------------------------------------------------------------
// Audio — positional-by-distance barks, tavern music, truck engine/horn/beeper.
// ---------------------------------------------------------------------------

/**
 * Cut a long barking recording into single barks: measure loudness in 10 ms steps,
 * start a bark when it jumps well above the background, end it when it falls back
 * (or after 0.7 s). Returns up to 60 { start, dur, peak } segments in seconds.
 */
export function findBarks(buffer) {
  const sr = buffer.sampleRate
  const chans = Math.min(2, buffer.numberOfChannels)
  const data = Array.from({ length: chans }, (_, c) => buffer.getChannelData(c))
  const win = Math.floor(sr * 0.01)
  const frames = Math.floor(buffer.length / win)
  const env = new Float32Array(frames)
  const peaks = new Float32Array(frames)
  for (let f = 0; f < frames; f++) {
    let sum = 0
    let pk = 0
    for (let i = f * win; i < (f + 1) * win; i++) {
      let v = 0
      for (let c = 0; c < chans; c++) v += data[c][i]
      v /= chans
      sum += v * v
      const a = Math.abs(v)
      if (a > pk) pk = a
    }
    env[f] = Math.sqrt(sum / win)
    peaks[f] = pk
  }
  const sorted = Array.from(env).sort((a, b) => a - b)
  const floor = sorted[Math.floor(sorted.length * 0.2)] ?? 0
  const loud = sorted[Math.floor(sorted.length * 0.985)] ?? 0
  const on = floor + (loud - floor) * 0.22
  const off = floor + (loud - floor) * 0.1
  const segs = []
  let quiet = 99
  for (let f = 0; f < frames; f++) {
    if (env[f] < off) {
      quiet++
      continue
    }
    if (env[f] >= on && quiet >= 4) {
      const s = f
      let e = f
      let pk = 0
      let below = 0
      while (e < frames && e - s < 70) {
        pk = Math.max(pk, peaks[e])
        below = env[e] < off ? below + 1 : 0
        if (below >= 8) break
        e++
      }
      const dur = (e - s - below) * 0.01
      if (dur >= 0.08) segs.push({ start: Math.max(0, s * 0.01 - 0.02), dur: dur + 0.06, peak: pk })
      f = e
      quiet = 0
      continue
    }
    quiet = 0
  }
  if (segs.length <= 60) return segs
  const step = segs.length / 60
  return Array.from({ length: 60 }, (_, i) => segs[Math.floor(i * step)])
}

function createTownshipAudio() {
  /** @type {AudioContext | null} */
  let ctx = null
  let master = null
  let noise = null
  let enabled = false
  const buffers = {}
  /** Single barks found in dog-bark.mp3. */
  let barkSegments = []

  let tavernBus = null
  let tavernFileSrc = null
  let nextBeat = 0
  let step = 0

  let engineOsc = null
  let engineFilter = null
  let engineGain = null

  const loadFile = async (key) => {
    try {
      const res = await fetch(encodeURI(`${AUDIO_DIR}/${TOWNSHIP_AUDIO_FILES[key]}`))
      if (!res.ok) return
      const type = res.headers.get('content-type') || ''
      if (type.includes('text/html')) return
      const data = await res.arrayBuffer()
      buffers[key] = await ctx.decodeAudioData(data)
      if (key === 'tavern') startTavernFile()
      if (key === 'bark') barkSegments = findBarks(buffers.bark)
    } catch {
      // missing or undecodable — the synth fallback carries on
    }
  }

  const ensure = () => {
    if (ctx) return true
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return false
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
    const n = Math.floor(ctx.sampleRate * 0.6)
    noise = ctx.createBuffer(1, n, ctx.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1

    tavernBus = ctx.createGain()
    tavernBus.gain.value = 0
    tavernBus.connect(master)

    engineOsc = ctx.createOscillator()
    engineOsc.type = 'sawtooth'
    engineOsc.frequency.value = 42
    engineFilter = ctx.createBiquadFilter()
    engineFilter.type = 'lowpass'
    engineFilter.frequency.value = 180
    engineGain = ctx.createGain()
    engineGain.gain.value = 0
    engineOsc.connect(engineFilter)
    engineFilter.connect(engineGain)
    engineGain.connect(master)
    engineOsc.start()

    void loadFile('bark')
    void loadFile('tavern')
    return true
  }

  const startTavernFile = () => {
    if (!ctx || !buffers.tavern || tavernFileSrc) return
    tavernFileSrc = ctx.createBufferSource()
    tavernFileSrc.buffer = buffers.tavern
    tavernFileSrc.loop = true
    tavernFileSrc.connect(tavernBus)
    tavernFileSrc.start()
  }

  /** Gain that fades to silence on its own if update() stops (pause / tab hidden). */
  const holdGain = (param, value) => {
    const t = ctx.currentTime
    param.cancelScheduledValues(t)
    param.setValueAtTime(param.value, t)
    param.linearRampToValueAtTime(value, t + 0.08)
    param.linearRampToValueAtTime(0, t + 0.6)
  }

  const env = (g, t, peak, attack, release) => {
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + release)
  }

  const noiseHit = (t, dest, { freq, type = 'bandpass', q = 1, peak, release }) => {
    const src = ctx.createBufferSource()
    src.buffer = noise
    const f = ctx.createBiquadFilter()
    f.type = type
    f.frequency.value = freq
    f.Q.value = q
    const g = ctx.createGain()
    env(g, t, peak, 0.004, release)
    src.connect(f)
    f.connect(g)
    g.connect(dest)
    src.start(t, Math.random() * 0.3)
    src.stop(t + release + 0.05)
  }

  const tone = (t, dest, { type = 'sine', f0, f1 = f0, peak, attack = 0.005, release, dur = attack + release }) => {
    const o = ctx.createOscillator()
    o.type = type
    o.frequency.setValueAtTime(f0, t)
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur)
    const g = ctx.createGain()
    env(g, t, peak, attack, release)
    o.connect(g)
    g.connect(dest)
    o.start(t)
    o.stop(t + dur + 0.05)
  }

  const bark = (volume, pitch = 1) => {
    if (!ctx || !enabled || volume < 0.01) return
    const t = ctx.currentTime
    if (buffers.bark) {
      // play ONE bark cut from the recording, with a quick fade in/out (no clicks)
      const seg = barkSegments.length
        ? barkSegments[(Math.random() * barkSegments.length) | 0]
        : { start: Math.random() * Math.max(0, buffers.bark.duration - 0.6), dur: 0.5, peak: 0.5 }
      const src = ctx.createBufferSource()
      src.buffer = buffers.bark
      src.playbackRate.value = pitch
      const g = ctx.createGain()
      const level = volume * Math.min(2.5, 0.55 / Math.max(0.05, seg.peak))
      const len = seg.dur / pitch
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime(level, t + 0.01)
      g.gain.setValueAtTime(level, t + Math.max(0.02, len - 0.05))
      g.gain.linearRampToValueAtTime(0.0001, t + len)
      src.connect(g)
      g.connect(master)
      src.start(t, seg.start, seg.dur + 0.02)
      return
    }
    // "Woof": a falling, band-passed growl plus a breathy burst.
    const o = ctx.createOscillator()
    o.type = 'sawtooth'
    o.frequency.setValueAtTime(380 * pitch, t)
    o.frequency.exponentialRampToValueAtTime(210 * pitch, t + 0.14)
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = 850 * pitch
    f.Q.value = 1.4
    const g = ctx.createGain()
    env(g, t, 0.55 * volume, 0.012, 0.15)
    o.connect(f)
    f.connect(g)
    g.connect(master)
    o.start(t)
    o.stop(t + 0.22)
    noiseHit(t, master, { freq: 1600 * pitch, q: 0.8, peak: 0.35 * volume, release: 0.09 })
  }

  const horn = (volume) => {
    if (!ctx || !enabled || volume < 0.01) return
    const t = ctx.currentTime
    for (const [start, len] of [[0, 0.16], [0.24, 0.3]]) {
      tone(t + start, master, { type: 'square', f0: 392, peak: 0.12 * volume, attack: 0.01, release: len })
      tone(t + start, master, { type: 'square', f0: 494, peak: 0.1 * volume, attack: 0.01, release: len })
    }
  }

  const reverseBeep = (volume) => {
    if (!ctx || !enabled || volume < 0.01) return
    tone(ctx.currentTime, master, { type: 'sine', f0: 1040, peak: 0.16 * volume, attack: 0.01, release: 0.38 })
  }

  /** Synth amapiano-ish loop (kick, shaker, log drum) when no tavern-music.mp3 is present. */
  const scheduleTavernSynth = () => {
    const spb = 60 / 113 / 4
    if (nextBeat < ctx.currentTime) nextBeat = ctx.currentTime + 0.05
    while (nextBeat < ctx.currentTime + 0.25) {
      const s = step % 16
      if (s % 4 === 0) tone(nextBeat, tavernBus, { f0: 110, f1: 45, peak: 0.7, release: 0.22 })
      if (s % 2 === 1) noiseHit(nextBeat, tavernBus, { freq: 7000, type: 'highpass', peak: 0.12, release: 0.05 })
      if (s === 3 || s === 6 || s === 10 || s === 14) {
        const f = s === 10 ? 62 : 55
        tone(nextBeat, tavernBus, { type: 'triangle', f0: f * 1.6, f1: f, peak: 0.55, attack: 0.01, release: 0.42 })
      }
      if (s === 8) noiseHit(nextBeat, tavernBus, { freq: 1800, q: 0.7, peak: 0.18, release: 0.12 })
      nextBeat += spb
      step++
    }
  }

  return {
    ensure,
    setEnabled(on) {
      enabled = on
      if (!on && ctx && master) master.gain.setValueAtTime(0, ctx.currentTime)
    },
    /**
     * @param {{ tavern: number, engine: number, engineRev: number }} mix 0–1 volumes by distance
     */
    update(mix) {
      if (!enabled || !ensure()) return
      if (ctx.state === 'suspended') void ctx.resume()
      master.gain.setValueAtTime(0.9, ctx.currentTime)
      holdGain(tavernBus.gain, mix.tavern * (buffers.tavern ? 0.5 : 0.22))
      if (mix.tavern > 0.01 && !buffers.tavern) scheduleTavernSynth()
      else nextBeat = 0
      holdGain(engineGain.gain, mix.engine * 0.11)
      engineOsc.frequency.setTargetAtTime(38 + mix.engineRev * 26, ctx.currentTime, 0.2)
      engineFilter.frequency.setTargetAtTime(160 + mix.engineRev * 260, ctx.currentTime, 0.2)
    },
    bark,
    horn,
    reverseBeep,
    dispose() {
      enabled = false
      try {
        engineOsc?.stop()
        tavernFileSrc?.stop()
      } catch {
        // already stopped
      }
      void ctx?.close()
      ctx = null
    },
  }
}

/** 1 at `near` metres, 0 beyond `far`, smooth in between. */
function falloff(d, near, far) {
  if (d <= near) return 1
  if (d >= far) return 0
  const k = 1 - (d - near) / (far - near)
  return k * k
}

function angleLerp(a, b, k) {
  let d = b - a
  while (d > Math.PI) d -= Math.PI * 2
  while (d < -Math.PI) d += Math.PI * 2
  return a + d * k
}

// ---------------------------------------------------------------------------
// Main entry
// ---------------------------------------------------------------------------

/**
 * @param {THREE.Group} parent  city group (visibility follows the level)
 * @param {{ x: number, z: number, hw: number, hd: number, h: number, active?: boolean }[]} colliders
 * @param {{ loadModels?: boolean }} [options]
 */
export function createLevel8Township(parent, colliders, { loadModels = true } = {}) {
  const group = new THREE.Group()
  group.name = 'level8-township'
  parent.add(group)
  const textures = []
  const mats = createSharedMaterials(textures)
  const audio = createTownshipAudio()
  const { loader, draco } = makeLoader()
  let cancelled = false
  let active = false
  const mixers = []

  /** @type {Map<string, Promise<import('three/addons/loaders/GLTFLoader.js').GLTF | null>>} */
  const glbCache = new Map()
  const loadGlb = (key) => {
    if (!loadModels) return Promise.resolve(null)
    if (!glbCache.has(key)) {
      glbCache.set(
        key,
        new Promise((resolve) => {
          loader.load(
            `${ASSET_DIR}/${TOWNSHIP_MODEL_FILES[key]}`,
            (gltf) => resolve(gltf),
            undefined,
            () => resolve(null)
          )
        })
      )
    }
    return glbCache.get(key)
  }

  const placeHolder = (x, z, ry) => {
    const holder = new THREE.Group()
    holder.position.set(x, 0, z)
    holder.rotation.y = ry
    group.add(holder)
    return holder
  }

  const swapInGlb = (holder, fallback, key) => {
    void loadGlb(key).then((gltf) => {
      if (!gltf || cancelled) return
      const model = prepareGlb(gltf.scene.clone(true), EXPECTED_SIZE[key])
      fallback.visible = false
      holder.add(model)
    })
  }

  const addRotatedCollider = (x, z, hw, hd, h, ry, offsetZ = 0) => {
    const quarter = Math.abs(Math.sin(ry)) > 0.5
    const ox = Math.sin(ry) * offsetZ
    const oz = Math.cos(ry) * offsetZ
    colliders.push({ x: x + ox, z: z + oz, hw: quarter ? hd : hw, hd: quarter ? hw : hd, h, active: true })
  }

  // --- spazas -------------------------------------------------------------
  // All spazas are built in place, then merged per material: ~11 shops cost ~40 draw calls.
  const containerBake = new THREE.Group()
  const otherBake = new THREE.Group()
  TOWNSHIP_SPAZAS.forEach((spot, i) => {
    const built = buildSpaza(spot, mats, textures, 11 + i * 7)
    built.root.position.set(spot.x, 0, spot.z)
    built.root.rotation.y = spot.ry
    ;(spot.style === 'container' ? containerBake : otherBake).add(built.root)
    addRotatedCollider(spot.x, spot.z, built.collider.hw, built.collider.hd, built.collider.h, spot.ry)
  })
  const containerSpazas = bakeStatic(containerBake)
  group.add(containerSpazas, bakeStatic(otherBake))
  // SpazaContainer.glb (Blender) replaces every container-style spaza at once.
  void loadGlb('spaza').then((gltf) => {
    if (!gltf || cancelled) return
    containerSpazas.visible = false
    for (const spot of TOWNSHIP_SPAZAS) {
      if (spot.style !== 'container') continue
      placeHolder(spot.x, spot.z, spot.ry).add(prepareGlb(gltf.scene.clone(true), EXPECTED_SIZE.spaza))
    }
  })

  // --- GCWALI SA refill shops (built once, cloned: shared textures + materials) ----
  const gcwali = buildGcwaliShop(mats, textures)
  const gc = gcwali.collider
  TOWNSHIP_GCWALIS.forEach((spot, i) => {
    const holder = placeHolder(spot.x, spot.z, spot.ry)
    const shop = i === 0 ? gcwali.root : gcwali.root.clone()
    holder.add(shop)
    addRotatedCollider(spot.x, spot.z, gc.hw, gc.hd, gc.h, spot.ry)
    swapInGlb(holder, shop, 'gcwali')
  })

  // --- tavern -------------------------------------------------------------
  const tavernHolder = placeHolder(TOWNSHIP_TAVERN.x, TOWNSHIP_TAVERN.z, TOWNSHIP_TAVERN.ry)
  const tavern = buildTavern(TOWNSHIP_TAVERN.name, mats, textures)
  tavernHolder.add(tavern.root)
  const tc = tavern.collider
  addRotatedCollider(TOWNSHIP_TAVERN.x, TOWNSHIP_TAVERN.z, tc.hw, tc.hd, tc.h, TOWNSHIP_TAVERN.ry, tc.offsetZ)
  swapInGlb(tavernHolder, tavern.root, 'tavern')
  tavernHolder.updateMatrixWorld(true)
  const tavernSpeaker = tavern.speakerLocal.clone().applyMatrix4(tavernHolder.matrixWorld)
  /** Every place the music can come from; the nearest one sets the volume. */
  const musicSpots = [tavernSpeaker]

  // --- more taverns ----------------------------------------------------------
  for (const spot of TOWNSHIP_EXTRA_TAVERNS) {
    const built =
      spot.style === 'plaster' ? buildPlasterTavern(spot, mats, textures) : buildShackBar(spot, mats, textures)
    placeHolder(spot.x, spot.z, spot.ry).add(built.root)
    const c = Math.cos(spot.ry)
    const s = Math.sin(spot.ry)
    for (const col of built.colliders) {
      addRotatedCollider(spot.x + col.lx * c + col.lz * s, spot.z - col.lx * s + col.lz * c, col.hw, col.hd, 3.6, spot.ry)
    }
    // music drifts out of the front door
    musicSpots.push(new THREE.Vector3(spot.x + 3 * s, 1, spot.z + 3 * c))
  }

  // --- bread crates (delivered stock at the Spaza Lane spaza) ---------------
  const crateTemplate = buildBreadCrate(mats)
  const crates = BREAD_DROP_SPOTS.map((s, i) => {
    const holder = placeHolder(s.x, s.z, (i % 2 ? 0.08 : -0.06))
    holder.position.y = 0.075 + (s.stack ?? 0) * 0.3
    const fallback = crateTemplate.clone()
    holder.add(fallback)
    holder.visible = false
    swapInGlb(holder, fallback, 'breadCrate')
    return holder
  })

  // --- bread truck --------------------------------------------------------
  const truckHolder = placeHolder(TRUCK_START_X, TRUCK_LANE_Z, -Math.PI / 2)
  const truck = buildBreadTruck(mats, textures)
  truckHolder.add(truck.root)
  const truckCollider = {
    x: TRUCK_START_X,
    z: TRUCK_LANE_Z,
    hw: TRUCK_HALF_LEN,
    hd: TRUCK_HALF_WIDTH,
    h: 3.4,
    active: true,
  }
  colliders.push(truckCollider)
  /** GLB-specific parts, filled in once BreadTruck.glb loads. */
  const truckGlb = { wheels: [], doorAction: null, mixer: null }
  void loadGlb('breadTruck').then((gltf) => {
    if (!gltf || cancelled) return
    const model = prepareGlb(gltf.scene.clone(true), EXPECTED_SIZE.breadTruck)
    truck.root.visible = false
    truckHolder.add(model)
    model.traverse((o) => {
      if (/wheel/i.test(o.name) && !o.isBone) truckGlb.wheels.push(o)
    })
    const doorClip = findClip(gltf.animations, /door/i)
    if (doorClip) {
      truckGlb.mixer = new THREE.AnimationMixer(model)
      mixers.push(truckGlb.mixer)
      const action = truckGlb.mixer.clipAction(doorClip)
      action.setLoop(THREE.LoopOnce, 1)
      action.clampWhenFinished = true
      truckGlb.doorAction = action
    }
  })

  const truckState = {
    phase: 'arrive',
    timer: 0,
    x: TRUCK_START_X,
    speed: 0,
    door: 0,
    dropped: 0,
    stockTimer: 0,
    beepT: 0,
  }

  const setTruckDoor = (open) => {
    if (truckGlb.doorAction) {
      const a = truckGlb.doorAction
      a.paused = false
      a.timeScale = open ? 1 : -1
      if (!a.isRunning()) {
        if (open) a.reset()
        a.play()
      }
    }
  }

  // --- dogs ---------------------------------------------------------------
  const dogs = TOWNSHIP_DOGS.map((spec, i) => {
    const holder = placeHolder(spec.x, spec.z, Math.random() * Math.PI * 2)
    const rig = buildDogRig(spec.coat, textures)
    holder.add(rig.root)
    return {
      spec,
      holder,
      rig,
      glb: null,
      x: spec.x,
      z: spec.z,
      yaw: holder.rotation.y,
      state: 'rest',
      timer: 1 + Math.random() * 4,
      target: null,
      lie: 1,
      phase: Math.random() * 10,
      speed: 0,
      barkCd: 0,
      burst: 0,
      kick: 0,
      pitch: 0.85 + i * 0.07 + Math.random() * 0.1,
    }
  })

  void loadGlb('dog').then((gltf) => {
    if (!gltf || cancelled) return
    const clips = {
      idle: findClip(gltf.animations, /idle|stand/i),
      walk: findClip(gltf.animations, /walk|trot|run/i),
      bark: findClip(gltf.animations, /bark/i),
      rest: findClip(gltf.animations, /lie|rest|sleep|sit/i),
    }
    for (const dog of dogs) {
      const model = prepareGlb(skeletonClone(gltf.scene), EXPECTED_SIZE.dog)
      dog.rig.root.visible = false
      dog.holder.add(model)
      const mixer = new THREE.AnimationMixer(model)
      mixers.push(mixer)
      const actions = {}
      for (const [k, clip] of Object.entries(clips)) if (clip) actions[k] = mixer.clipAction(clip)
      dog.glb = { model, mixer, actions, current: null }
    }
  })

  const playDogClip = (dog, want) => {
    const g = dog.glb
    const name = g.actions[want] ? want : g.actions.idle ? 'idle' : null
    if (!name || g.current === name) return
    const next = g.actions[name]
    next.reset().fadeIn(0.25).play()
    if (g.current) g.actions[g.current].fadeOut(0.25)
    g.current = name
  }

  const dogBark = (dog, px, pz) => {
    dog.kick = 1
    const d = Math.hypot(dog.x - px, dog.z - pz)
    audio.bark(falloff(d, 3, 34) * (dog.spec.friendly ? 0.6 : 1), dog.pitch)
  }

  const updateDog = (dog, dt, px, pz, truckMoving) => {
    const dPlayer = Math.hypot(px - dog.x, pz - dog.z)
    const dTruck = Math.hypot(truckState.x - dog.x, TRUCK_LANE_Z - dog.z)
    let threat = null
    if (dog.spec.friendly) {
      if (dPlayer < 10) threat = { x: px, z: pz, d: dPlayer }
    } else if (dPlayer < 8) threat = { x: px, z: pz, d: dPlayer }
    else if (truckMoving && dTruck < 10) threat = { x: truckState.x, z: TRUCK_LANE_Z, d: dTruck }

    dog.barkCd -= dt
    let moveX = 0
    let moveZ = 0
    let wantSpeed = 0

    if (threat) {
      dog.state = 'alert'
      const fx = threat.x - dog.x
      const fz = threat.z - dog.z
      dog.yaw = angleLerp(dog.yaw, Math.atan2(fx, fz), Math.min(1, dt * 6))
      if (dog.spec.friendly) {
        // trots over to greet you, never strays far from home
        const homeD = Math.hypot(dog.x - dog.spec.x, dog.z - dog.spec.z)
        if (threat.d > 2.2 && homeD < 6) {
          moveX = fx / threat.d
          moveZ = fz / threat.d
          wantSpeed = 1.8
        }
        if (dog.barkCd <= 0) {
          dogBark(dog, px, pz)
          dog.barkCd = 5 + Math.random() * 6
        }
      } else {
        // backs off if you get right up close, holds ground otherwise
        if (threat.d < 2.6) {
          moveX = -fx / threat.d
          moveZ = -fz / threat.d
          wantSpeed = 1.4
        }
        if (dog.barkCd <= 0) {
          if (dog.burst <= 0) dog.burst = 2 + ((Math.random() * 3) | 0)
          dogBark(dog, px, pz)
          dog.burst--
          dog.barkCd = dog.burst > 0 ? 0.32 + Math.random() * 0.2 : 2.5 + Math.random() * 3.5
        }
      }
    } else {
      dog.burst = 0
      dog.timer -= dt
      if (dog.state === 'alert') {
        dog.state = 'wander'
        dog.timer = 2
        dog.target = null
      }
      if (dog.timer <= 0) {
        if (dog.state === 'rest') {
          dog.state = 'wander'
          dog.timer = 3 + Math.random() * 4
          // street dogs pace up and down their stretch of pavement; the home dog roams its yard
          const along = (Math.random() - 0.5) * 6
          const across = (Math.random() - 0.5) * (dog.spec.friendly ? 4 : 0.8)
          const ridge = Math.abs(dog.spec.x) < 12
          dog.target = ridge
            ? { x: dog.spec.x + across, z: dog.spec.z + along }
            : { x: dog.spec.x + along, z: dog.spec.z + across }
        } else {
          dog.state = 'rest'
          dog.timer = 5 + Math.random() * 8
          dog.target = null
        }
      }
      if (dog.state === 'wander' && dog.target) {
        const tx = dog.target.x - dog.x
        const tz = dog.target.z - dog.z
        const td = Math.hypot(tx, tz)
        if (td > 0.2) {
          moveX = tx / td
          moveZ = tz / td
          wantSpeed = 1.1
          dog.yaw = angleLerp(dog.yaw, Math.atan2(tx, tz), Math.min(1, dt * 4))
        } else dog.target = null
      }
    }

    dog.speed += (wantSpeed - dog.speed) * Math.min(1, dt * 5)
    dog.x += moveX * dog.speed * dt
    dog.z += moveZ * dog.speed * dt
    dog.holder.position.set(dog.x, 0, dog.z)
    dog.holder.rotation.y = dog.yaw

    const lying = dog.state === 'rest' && dog.speed < 0.05
    dog.lie += ((lying ? 1 : 0) - dog.lie) * Math.min(1, dt * 2.5)
    dog.kick = Math.max(0, dog.kick - dt * 6)
    dog.phase += dt * (4 + dog.speed * 7)

    if (dog.glb) {
      const want = dog.speed > 0.15 ? 'walk' : dog.kick > 0.2 ? 'bark' : dog.lie > 0.6 ? 'rest' : 'idle'
      playDogClip(dog, want)
      dog.glb.model.rotation.x = dog.glb.actions.bark ? 0 : -dog.kick * 0.12
      return
    }

    const { body, head, jaw, legs, tail } = dog.rig
    const stride = Math.min(1, dog.speed / 1.2) * 0.65
    const s = Math.sin(dog.phase)
    const standY = 0.42 + Math.abs(s) * stride * 0.03
    body.position.y = standY * (1 - dog.lie) + 0.2 * dog.lie
    legs[0].rotation.x = s * stride * (1 - dog.lie) - 1.35 * dog.lie
    legs[3].rotation.x = s * stride * (1 - dog.lie) + 1.3 * dog.lie
    legs[1].rotation.x = -s * stride * (1 - dog.lie) - 1.35 * dog.lie
    legs[2].rotation.x = -s * stride * (1 - dog.lie) + 1.3 * dog.lie
    head.rotation.x = 0.25 * dog.lie - dog.kick * 0.35
    jaw.rotation.x = dog.kick * 0.5
    jaw.position.y = -dog.kick * 0.03
    const happy = dog.spec.friendly && dog.state === 'alert'
    const wagRate = happy ? 18 : dog.state === 'alert' ? 6 : 3
    const wagAmp = happy ? 0.7 : dog.state === 'alert' ? 0.15 : 0.3 * (1 - dog.lie)
    dog.wag = (dog.wag ?? 0) + dt * wagRate
    tail.rotation.z = Math.sin(dog.wag) * wagAmp
    tail.rotation.x = dog.state === 'alert' && !happy ? -1.2 : -0.7 + dog.lie * 0.5
  }

  // --- truck behaviour ----------------------------------------------------
  const updateTruck = (dt, px, pz) => {
    const st = truckState
    st.timer -= dt
    let target = st.speed
    switch (st.phase) {
      case 'arrive': {
        const dist = st.x - TRUCK_STOP_X
        target = Math.min(TRUCK_SPEED, Math.sqrt(Math.max(0, 2 * 2.2 * dist)) + 0.25)
        if (dist <= 0.05) {
          st.x = TRUCK_STOP_X
          st.speed = 0
          target = 0
          st.phase = 'deliver'
          st.timer = 9
          st.dropped = 0
          for (const c of crates) c.visible = false
          setTruckDoor(true)
        }
        break
      }
      case 'deliver': {
        target = 0
        st.door = Math.min(1, st.door + dt * 0.9)
        const shouldHave = Math.min(crates.length, Math.floor((9 - st.timer - 1.5) / 1.3))
        while (st.dropped < shouldHave) crates[st.dropped++].visible = true
        if (st.timer <= 1.4) {
          st.door = Math.max(0, st.door - dt * 1.6)
          if (st.door < 0.99) setTruckDoor(false)
        }
        if (st.timer <= 0) {
          st.door = 0
          st.phase = 'depart'
          audio.horn(falloff(Math.hypot(px - st.x, pz - TRUCK_LANE_Z), 4, 45))
        }
        break
      }
      case 'depart': {
        const dist = st.x - TRUCK_END_X
        target = Math.min(3.5, Math.sqrt(Math.max(0, 2 * 2 * dist)) + 0.2)
        if (dist <= 0.05) {
          st.x = TRUCK_END_X
          st.speed = 0
          target = 0
          st.phase = 'pause'
          st.timer = 1.8
        }
        break
      }
      case 'pause':
        target = 0
        if (st.timer <= 0) {
          st.phase = 'reverse'
          st.beepT = 0
        }
        break
      case 'reverse': {
        const dist = TRUCK_START_X - st.x
        target = -Math.min(TRUCK_REVERSE_SPEED, Math.sqrt(Math.max(0, 2 * 1.6 * dist)) + 0.2)
        st.beepT -= dt
        if (st.beepT <= 0) {
          st.beepT = 0.9
          audio.reverseBeep(falloff(Math.hypot(px - st.x, pz - TRUCK_LANE_Z), 4, 30))
        }
        if (dist <= 0.05) {
          st.x = TRUCK_START_X
          st.speed = 0
          target = 0
          st.phase = 'idle'
          st.timer = 6
        }
        break
      }
      case 'idle':
      default:
        target = 0
        if (st.timer <= 0) st.phase = 'arrive'
        break
    }
    st.speed += (target - st.speed) * Math.min(1, dt * 3)
    // truck faces -X; positive speed = forward (west)
    st.x -= st.speed * dt
    truckHolder.position.x = st.x
    truckCollider.x = st.x
    const spin = (st.speed * dt) / TRUCK_WHEEL_R
    for (const w of truck.wheels) w.rotation.x += spin
    for (const w of truckGlb.wheels) w.rotation.x += spin
    truck.doorPivot.scale.y = Math.max(0.05, 1 - st.door * 0.95)
  }

  const dispose = () => {
    cancelled = true
    audio.dispose()
    for (const m of mixers) m.stopAllAction()
    parent.remove(group)
    disposeObject3D(group)
    for (const dog of dogs) for (const m of dog.rig.materials) m.dispose()
    for (const m of Object.values(mats)) {
      if (Array.isArray(m)) m.forEach((x) => x.dispose())
      else m.dispose()
    }
    for (const t of textures) t.dispose()
    draco.dispose()
    const i = colliders.indexOf(truckCollider)
    if (i >= 0) colliders.splice(i, 1)
  }

  return {
    group,
    setActive(on) {
      active = on
      audio.setEnabled(on)
    },
    /**
     * @param {number} dt
     * @param {number} px player x
     * @param {number} pz player z
     */
    update(dt, px, pz) {
      if (!active) return
      const step = Math.min(dt, 0.1)
      updateTruck(step, px, pz)
      const truckMoving = Math.abs(truckState.speed) > 0.3
      for (const dog of dogs) updateDog(dog, step, px, pz, truckMoving)
      for (const m of mixers) m.update(step)
      const dTruck = Math.hypot(px - truckState.x, pz - TRUCK_LANE_Z)
      audio.update({
        tavern: falloff(Math.min(...musicSpots.map((m) => Math.hypot(px - m.x, pz - m.z))), 4, 38),
        engine: falloff(dTruck, 4, 40) * (truckState.phase === 'idle' ? 0.35 : 1),
        engineRev: Math.min(1, Math.abs(truckState.speed) / TRUCK_SPEED),
      })
    },
    /** True when the bread truck is pressing into the player (session pushes them clear). */
    isTruckTouching(px, pz, radius = 0.45) {
      return (
        Math.abs(px - truckCollider.x) < truckCollider.hw + radius &&
        Math.abs(pz - truckCollider.z) < truckCollider.hd + radius
      )
    },
    dispose,
  }
}
