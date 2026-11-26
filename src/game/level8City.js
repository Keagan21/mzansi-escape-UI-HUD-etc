// level8City.js — Compact Soweto storm map: ridge route, canal, rising water, landmarks.

import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { disposeObject3D } from './threeDispose.js'
import { LEVEL8_WATER_ZONES } from './level8Water.js'
import { createStreetscape, LOT_DEPTH, LOT_FRONTAGE } from './level8Streetscape.js'
import { TOWNSHIP_EXTRA_TAVERNS, TOWNSHIP_GCWALIS, TOWNSHIP_SPAZAS, TOWNSHIP_TAVERN } from './level8Township.js'
import { LEVEL8_COIN_SPOTS, LEVEL8_HEART_SPOTS, LEVEL8_TIP_SPOTS } from './level8Collectibles.js'
import { LEVEL8_DICE_SPOT, LEVEL8_NPC_SPOTS, LEVEL8_STALL_SPOT } from './level8Crowd.js'

/**
 * Free roam: no clinic / school / spaza tasks, no crate, notes, checkpoints, win or fail —
 * just walk the kasi. Set false to bring the Level 8 mission back.
 */
export const LEVEL8_FREE_ROAM = true

/** Street-name blades, direction boards, graffiti walls and landmark labels. */
export const LEVEL8_SHOW_SIGNS = false

export const LEVEL8_HALF_X = 80
export const LEVEL8_HALF_Z = 110

export const LEVEL8_WORLD_BOUNDS = {
  minX: -LEVEL8_HALF_X + 1,
  maxX: LEVEL8_HALF_X - 1,
  minZ: -LEVEL8_HALF_Z + 1,
  maxZ: LEVEL8_HALF_Z - 1,
}

export const LEVEL8_ANCHORS = {
  spawn: { x: 0, z: 96 },
  clinic: { x: 48, z: 40 },
  school: { x: -40, z: -8 },
  spaza: { x: 28, z: -52 },
  crate: { x: 52, z: -40 },
  home: { x: -34, z: -96 },
}

export const LEVEL8_CHECKPOINTS = [
  { id: 'start', x: 0, z: 96 },
  { id: 'clinic', x: 48, z: 40 },
  { id: 'school', x: -40, z: -8 },
  { id: 'spaza', x: 28, z: -52 },
]

/** Shell / Engen garages are switched off for now. Set true to bring them back. */
export const LEVEL8_SHOW_FUEL_STATIONS = false

const SHELL_SPOTS_ALL = [
  { id: 'north-gate', x: 18, z: 84, ry: -Math.PI / 2 },
  { id: 'clinic-t', x: 18, z: 28, ry: 0 },
  { id: 'school-t', x: -18, z: 8, ry: Math.PI / 2 },
  { id: 'home-south', x: 18, z: -98, ry: -Math.PI / 2 },
]

const ENGEN_SPOTS_ALL = [
  { id: 'nw-gate', x: -18, z: 84, ry: Math.PI / 2 },
  { id: 'school-west', x: -18, z: -22, ry: Math.PI / 2 },
]

/** Corner Shell garages (empty while LEVEL8_SHOW_FUEL_STATIONS is false). */
export const LEVEL8_SHELL_SPOTS = LEVEL8_SHOW_FUEL_STATIONS ? SHELL_SPOTS_ALL : []

/** Engen garages on the west side (empty while LEVEL8_SHOW_FUEL_STATIONS is false). */
export const LEVEL8_ENGEN_SPOTS = LEVEL8_SHOW_FUEL_STATIONS ? ENGEN_SPOTS_ALL : []

/** KFC is switched off for now (its lot holds a tavern). Set true to bring it back. */
export const LEVEL8_SHOW_KFC = false
export const LEVEL8_KFC_SPOTS = LEVEL8_SHOW_KFC ? [{ id: 'hani', x: -40, z: 86, ry: Math.PI }] : []

/**
 * Where the clinic / school / spaza / home buildings stand. They sit beside
 * their street facing it; the anchors (talk spots + checkpoints) stay on the
 * road out front, within LEVEL8_INTERACT_RADIUS of the door.
 */
export const LEVEL8_LANDMARK_LOTS = {
  clinic: { x: 48, z: 54, ry: Math.PI },
  school: { x: -38, z: 7.5, ry: Math.PI },
  spaza: { x: 28, z: -39, ry: Math.PI },
  home: { x: -34, z: -96, ry: 0 },
}

/** Corridor shop GLBs (Muthi, Barber, Internet café …) are switched off. Set true to bring them back. */
export const LEVEL8_SHOW_CORRIDOR_SHOPS = false

/** Corridor shop GLBs on the Vilakazi Ridge pavements (index into BuildingFactory). */
const VENDOR_SPOTS_ALL = [
  { x: 14, z: 102, ry: -Math.PI / 2, shop: 6, label: 'Spaza' },
  { x: -14, z: 102, ry: Math.PI / 2, shop: 7, label: 'Tuck' },
  { x: 14, z: 54, ry: -Math.PI / 2, shop: 0, label: 'Barber' },
  { x: -14, z: 12, ry: Math.PI / 2, shop: 5, label: 'Muthi' },
  { x: 14, z: -28, ry: -Math.PI / 2, shop: 2, label: 'Phones' },
  { x: -14, z: -68, ry: Math.PI / 2, shop: 4, label: 'Internet' },
  { x: 14, z: 78, ry: -Math.PI / 2, shop: 3, label: 'Shop' },
]
export const LEVEL8_VENDOR_SPOTS = LEVEL8_SHOW_CORRIDOR_SHOPS ? VENDOR_SPOTS_ALL : []

/**
 * Named streets the HUD and boards send you down.
 * `alongZ` true = north–south (Vilakazi). False = east–west.
 */
export const LEVEL8_STREETS = [
  { id: 'vilakazi', name: 'Vilakazi Ridge', x: 0, z: 0, w: 18, d: 210, alongZ: true, paint: false },
  { id: 'hani', name: 'Chris Hani Drive', x: -34, z: 70, w: 52, d: 12, alongZ: false, paint: true },
  { id: 'clinic', name: 'Clinic Road', x: 36, z: 40, w: 56, d: 12, alongZ: false, paint: true },
  { id: 'school', name: 'School Road', x: -36, z: -8, w: 56, d: 14, alongZ: false, paint: true },
  { id: 'spaza', name: 'Spaza Lane', x: 34, z: -52, w: 52, d: 12, alongZ: false, paint: true },
]

/**
 * Speed bumps (humps). `axis: 'z'` = across a north–south road (Vilakazi Ridge), the
 * hump line sits at `z`; `axis: 'x'` = across an east–west street, the line sits at `x`.
 * `w` = road width covered. Taxis slow down for these (level8People.js).
 */
export const LEVEL8_SPEED_BUMPS = [
  { x: 0, z: 92, axis: 'z', w: 18 },
  { x: 0, z: -30, axis: 'z', w: 18 },
  { x: -30, z: 70, axis: 'x', w: 12 },
]
/** Hump length along the direction of travel, and height, in metres. */
export const LEVEL8_BUMP_LENGTH = 1.9
export const LEVEL8_BUMP_HEIGHT = 0.1

export function navStreetGuide(beats) {
  if (!beats.clinic) {
    return { street: 'Clinic Road', turn: 'EAST off Vilakazi Ridge (spaza on the corner)' }
  }
  if (!beats.school) {
    return { street: 'School Road', turn: 'WEST off Vilakazi Ridge (spaza on the corner)' }
  }
  if (!beats.crate) {
    return { street: 'Spaza Lane', turn: 'EAST off Vilakazi Ridge' }
  }
  if (!beats.spaza) {
    return { street: 'Spaza Lane', turn: 'back to the spaza on this street' }
  }
  return { street: 'Vilakazi Ridge', turn: 'SOUTH, then WEST to Home (off the road)' }
}

export const LEVEL8_CHECKPOINT_RADIUS = 8
export const LEVEL8_INTERACT_RADIUS = 10
export const LEVEL8_WIN_RADIUS = 10
export const LEVEL8_MAX_SOAKINGS = 3
export const LEVEL8_SOAK_BONUS_MS = 12000
export const LEVEL8_ALL_TIPS_BONUS_MS = 8000

const GRAFFITI = [
  { x: -16, z: 86, text: 'HIGH GROUND', color: '#ffe14a' },
  { x: 30, z: 30, text: "DON'T WADE", color: '#ffffff' },
  { x: -18, z: -70, text: 'STAY ON THE RIDGE', color: '#7ee0ff' },
]

function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function wetGroundTexture() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#7a6a54'
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 700; i++) {
    const v = 70 + Math.random() * 70
    ctx.fillStyle = `rgba(${v + 18}, ${v + 4}, ${v - 14}, ${0.15 + Math.random() * 0.3})`
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2 + Math.random() * 4)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(28, 36)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function waterTexture() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#1a4a62'
  ctx.fillRect(0, 0, 128, 128)
  for (let y = 0; y < 128; y += 6) {
    ctx.strokeStyle = `rgba(180, 230, 255, ${0.12 + (y % 12) * 0.02})`
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.bezierCurveTo(32, y + 4, 96, y - 4, 128, y)
    ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(6, 10)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function corrugatedTexture() {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 64
  const ctx = c.getContext('2d')
  for (let x = 0; x < 64; x++) {
    const v = 140 + Math.sin((x / 64) * Math.PI * 8) * 40
    ctx.fillStyle = `rgb(${v}, ${v}, ${v})`
    ctx.fillRect(x, 0, 1, 64)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function textPanelTexture(text, { bg, fg, font, width = 1024, height = 256 }) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  const ctx = c.getContext('2d')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = fg
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  let size = parseInt(font, 10)
  const family = font.replace(/^\s*\d+px\s*/, '')
  ctx.font = `bold ${size}px ${family}`
  while (ctx.measureText(text).width > width * 0.9 && size > 18) {
    size -= 4
    ctx.font = `bold ${size}px ${family}`
  }
  ctx.fillText(text, width / 2, height / 2)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function graffitiTexture(text, color) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 320
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#1b1c20'
  ctx.fillRect(0, 0, 1024, 320)
  ctx.save()
  ctx.translate(512, 160)
  ctx.rotate(-0.03)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 92px Impact, "Arial Black", sans-serif'
  ctx.lineWidth = 10
  ctx.strokeStyle = 'rgba(0,0,0,0.85)'
  ctx.strokeText(text, 0, 0)
  ctx.fillStyle = color
  ctx.fillText(text, 0, 0)
  ctx.restore()
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function bakedBox(w, h, d, x, y, z, ry = 0) {
  const g = new THREE.BoxGeometry(w, h, d)
  if (ry) g.rotateY(ry)
  g.translate(x, y, z)
  return g
}

/** Things a roadside plot must not cover (beyond streets and flood zones). */
const ROADSIDE_KEEP_OUT = [
  ...LEVEL8_SHELL_SPOTS.map((s) => ({ x: s.x, z: s.z, hw: 11, hd: 11 })),
  ...LEVEL8_ENGEN_SPOTS.map((s) => ({ x: s.x, z: s.z, hw: 11, hd: 11 })),
  ...LEVEL8_KFC_SPOTS.map((s) => ({ x: s.x, z: s.z, hw: 11, hd: 9 })),
  ...LEVEL8_VENDOR_SPOTS.map((s) => ({ x: s.x, z: s.z, hw: 3, hd: 4.5 })),
  ...Object.values(LEVEL8_LANDMARK_LOTS).map((s) => ({ x: s.x, z: s.z, hw: 9, hd: 7 })),
  ...TOWNSHIP_SPAZAS.map((s) => ({ x: s.x, z: s.z, hw: 4, hd: 4 })),
  // GCWALI shop + forecourt + billboard posts behind it
  ...TOWNSHIP_GCWALIS.map((g) => ({ x: g.x + Math.sin(g.ry), z: g.z, hw: 5.5, hd: 5 })),
  { x: TOWNSHIP_TAVERN.x, z: TOWNSHIP_TAVERN.z - 1.5, hw: 6.5, hd: 6 },
  // extra taverns: building + veranda / steps + chairs out front
  ...TOWNSHIP_EXTRA_TAVERNS.map((t) => {
    const quarter = Math.abs(Math.sin(t.ry)) > 0.5
    const cx = t.x + Math.sin(t.ry) * 1.5
    const cz = t.z + Math.cos(t.ry) * 1.5
    return { x: cx, z: cz, hw: quarter ? 5.5 : 7.5, hd: quarter ? 6 : 5.5 }
  }),
  { x: LEVEL8_ANCHORS.crate.x, z: LEVEL8_ANCHORS.crate.z, hw: 4, hd: 4 },
  { x: -26, z: -94, hw: 16, hd: 14 }, // home + the walk in from the ridge
  { x: LEVEL8_DICE_SPOT.x - 0.6, z: LEVEL8_DICE_SPOT.z - 0.3, hw: 2.6, hd: 2.4 }, // dice game + imbawula
  { x: LEVEL8_STALL_SPOT.x, z: LEVEL8_STALL_SPOT.z, hw: 2, hd: 2 }, // gogo's vetkoek stall
  ...LEVEL8_NPC_SPOTS.map((s) => ({ x: s.x, z: s.z, hw: s.r, hd: s.r })), // gogos, uncles
  ...GRAFFITI.map((g) => ({ x: g.x, z: g.z, hw: 4.5, hd: 1.5 })),
]

function plotBlocked(minX, maxX, minZ, maxZ) {
  const hit = (b) => maxX > b.x - b.hw && minX < b.x + b.hw && maxZ > b.z - b.hd && minZ < b.z + b.hd
  if (minX < LEVEL8_WORLD_BOUNDS.minX || maxX > LEVEL8_WORLD_BOUNDS.maxX) return true
  if (minZ < LEVEL8_WORLD_BOUNDS.minZ || maxZ > LEVEL8_WORLD_BOUNDS.maxZ) return true
  if (ROADSIDE_KEEP_OUT.some(hit)) return true
  for (const s of LEVEL8_STREETS) {
    const hw = s.w / 2 + (s.alongZ ? 2.6 : 3)
    const hd = s.d / 2 + (s.alongZ ? 3 : 3)
    if (hit({ x: s.x, z: s.z, hw, hd })) return true
  }
  // Houses may stand on the floodplain (the water rises around them), never in the canal.
  for (const zn of LEVEL8_WATER_ZONES) {
    if (zn.minStage > 0) continue
    if (maxX > zn.minX && minX < zn.maxX && maxZ > zn.minZ && minZ < zn.maxZ) return true
  }
  // A plot never swallows a note, heart or coin.
  return [...LEVEL8_TIP_SPOTS, ...LEVEL8_HEART_SPOTS, ...LEVEL8_COIN_SPOTS].some(
    (p) => p.x > minX - 0.5 && p.x < maxX + 0.5 && p.z > minZ - 0.5 && p.z < maxZ + 0.5
  )
}

/**
 * @param {THREE.Scene} scene
 */
export function buildSowetoStormCity(scene) {
  const group = new THREE.Group()
  group.name = 'level8-city'
  /** @type {{ x: number, z: number, hw: number, hd: number, h: number, active?: boolean }[]} */
  const colliders = []
  const rand = mulberry32(8080)

  const addSolid = (x, z, hw, hd, h, pad = 0.12) => {
    colliders.push({ x, z, hw: hw + pad, hd: hd + pad, h, active: true })
  }

  const groundTex = wetGroundTexture()
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(LEVEL8_HALF_X * 2 + 80, LEVEL8_HALF_Z * 2 + 80),
    new THREE.MeshStandardMaterial({ color: 0xc4b6a0, map: groundTex, roughness: 0.92 })
  )
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  group.add(ground)

  const ridge = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 210),
    new THREE.MeshStandardMaterial({
      color: 0x5a5348,
      roughness: 0.88,
      metalness: 0.04,
    })
  )
  ridge.rotation.x = -Math.PI / 2
  ridge.position.set(0, 0.04, 0)
  ridge.receiveShadow = true
  group.add(ridge)

  const dashMat = new THREE.MeshBasicMaterial({ color: 0xffe566 })
  for (let z = 90; z > -100; z -= 10) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 4.2), dashMat)
    dash.rotation.x = -Math.PI / 2
    dash.position.set(0, 0.06, z)
    group.add(dash)
  }

  const asphaltMat = new THREE.MeshStandardMaterial({
    color: 0x5a5348,
    roughness: 0.88,
    metalness: 0.04,
  })
  const whiteDash = new THREE.MeshBasicMaterial({ color: 0xf4f1ea })
  for (const street of LEVEL8_STREETS) {
    if (!street.paint) continue
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(street.w, street.d), asphaltMat)
    deck.rotation.x = -Math.PI / 2
    deck.position.set(street.x, 0.045, street.z)
    deck.receiveShadow = true
    group.add(deck)
    if (street.alongZ) {
      for (let z = street.z - street.d / 2 + 4; z < street.z + street.d / 2 - 2; z += 10) {
        const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 3.6), whiteDash)
        dash.rotation.x = -Math.PI / 2
        dash.position.set(street.x, 0.06, z)
        group.add(dash)
      }
    } else {
      for (let x = street.x - street.w / 2 + 4; x < street.x + street.w / 2 - 2; x += 10) {
        const dash = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.3), whiteDash)
        dash.rotation.x = -Math.PI / 2
        dash.position.set(x, 0.06, street.z)
        group.add(dash)
      }
    }
  }

  const addStreetBlade = (x, z, ry, name) => {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.09, 3.1, 8),
      new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.45, roughness: 0.4 })
    )
    pole.position.set(x, 1.55, z)
    pole.castShadow = true
    const tex = textPanelTexture(name, {
      bg: '#1b5e20',
      fg: '#fffde7',
      font: '64px Arial, sans-serif',
      width: 1024,
      height: 220,
    })
    const blade = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 0.72),
      new THREE.MeshStandardMaterial({
        map: tex,
        emissive: 0xffffff,
        emissiveMap: tex,
        emissiveIntensity: 0.28,
        side: THREE.FrontSide,
      })
    )
    blade.position.set(x, 2.85, z)
    blade.rotation.y = ry
    // second face so the name reads correctly from both directions
    const bladeBack = blade.clone()
    bladeBack.rotation.y = ry + Math.PI
    group.add(pole, blade, bladeBack)
  }

  const addMissionBoard = (x, z, ry, title, sub) => {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 2.6, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.8 })
    )
    post.position.set(x, 1.3, z)
    const c = document.createElement('canvas')
    c.width = 1024
    c.height = 512
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#f9a825'
    ctx.fillRect(0, 0, 1024, 512)
    ctx.fillStyle = '#1b1c20'
    ctx.fillRect(18, 18, 988, 476)
    ctx.fillStyle = '#f9a825'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold 92px Arial, sans-serif'
    ctx.fillText(title, 512, 180)
    ctx.font = 'bold 56px Arial, sans-serif'
    ctx.fillStyle = '#fff8e1'
    ctx.fillText(sub, 512, 340)
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 1.8),
      new THREE.MeshStandardMaterial({
        map: tex,
        emissive: 0xffffff,
        emissiveMap: tex,
        emissiveIntensity: 0.35,
        side: THREE.FrontSide,
      })
    )
    board.position.set(x, 2.55, z)
    board.rotation.y = ry
    const boardBack = board.clone()
    boardBack.rotation.y = ry + Math.PI
    group.add(post, board, boardBack)
  }

  if (LEVEL8_SHOW_SIGNS) {
    addStreetBlade(12.4, 90, 0, 'VILAKAZI RIDGE')
    addStreetBlade(-12.4, 72, Math.PI / 2, 'CHRIS HANI DRIVE')
    addStreetBlade(12.4, 42, Math.PI / 2, 'CLINIC ROAD')
    addStreetBlade(-12.4, -6, -Math.PI / 2, 'SCHOOL ROAD')
    addStreetBlade(12.4, -50, Math.PI / 2, 'SPAZA LANE')
    addStreetBlade(12.4, -80, 0, 'VILAKAZI RIDGE')

    addMissionBoard(12.6, 88, 0, 'TO CLINIC', 'EAST → Clinic Road')
    addMissionBoard(-12.6, 88, 0, 'TO KFC', 'WEST ← Chris Hani Drive')
    addMissionBoard(12.6, 50, 0, 'CLINIC', 'Turn EAST onto Clinic Road')
    addMissionBoard(-12.6, 2, 0, 'SCHOOL', 'Turn WEST onto School Road')
    addMissionBoard(12.6, -42, 0, 'SPAZA', 'Turn EAST onto Spaza Lane')
    addMissionBoard(-12.6, -76, 0, 'HOME', 'WEST off Vilakazi Ridge')
  }

  const fenceTex = corrugatedTexture()
  const fenceMat = new THREE.MeshStandardMaterial({
    color: 0x6a6a6a,
    map: fenceTex,
    metalness: 0.35,
    roughness: 0.7,
  })
  const fenceGeos = []
  fenceGeos.push(bakedBox(LEVEL8_HALF_X * 2 + 2, 2.6, 1, 0, 1.3, LEVEL8_HALF_Z + 0.5))
  fenceGeos.push(bakedBox(LEVEL8_HALF_X * 2 + 2, 2.6, 1, 0, 1.3, -LEVEL8_HALF_Z - 0.5))
  fenceGeos.push(bakedBox(1, 2.6, LEVEL8_HALF_Z * 2 + 2, LEVEL8_HALF_X + 0.5, 1.3, 0))
  fenceGeos.push(bakedBox(1, 2.6, LEVEL8_HALF_Z * 2 + 2, -LEVEL8_HALF_X - 0.5, 1.3, 0))
  addSolid(0, LEVEL8_HALF_Z + 0.5, LEVEL8_HALF_X + 1, 0.6, 2.6)
  addSolid(0, -LEVEL8_HALF_Z - 0.5, LEVEL8_HALF_X + 1, 0.6, 2.6)
  addSolid(LEVEL8_HALF_X + 0.5, 0, 0.6, LEVEL8_HALF_Z + 1, 2.6)
  addSolid(-LEVEL8_HALF_X - 0.5, 0, 0.6, LEVEL8_HALF_Z + 1, 2.6)

  // --- Streetscape: pavements, street lights, roadside plots, back-street houses ---
  const streetscape = createStreetscape({ rand, addSolid })
  const ROAD_EDGE = 9
  const PAVE_W = 2.5
  const sideStreets = LEVEL8_STREETS.filter((s) => !s.alongZ)

  // Vilakazi Ridge pavements, broken where a side street joins.
  for (const side of [1, -1]) {
    const gaps = sideStreets
      .filter((s) => Math.sign(s.x) === side)
      .map((s) => [s.z - s.d / 2, s.z + s.d / 2])
      .sort((a, b) => a[0] - b[0])
    let from = LEVEL8_WORLD_BOUNDS.minZ
    for (const [g0, g1] of [...gaps, [LEVEL8_WORLD_BOUNDS.maxZ, LEVEL8_WORLD_BOUNDS.maxZ]]) {
      streetscape.addPavement('z', side * (ROAD_EDGE + PAVE_W / 2), from, g0, side * (ROAD_EDGE + 0.1))
      from = g1
    }
  }
  // Side-street pavements on both kerbs, from the ridge corner to the street end.
  for (const s of sideStreets) {
    const dir = Math.sign(s.x)
    const inner = dir * (ROAD_EDGE + PAVE_W)
    const outer = s.x + (dir * s.w) / 2
    const [a, b] = inner < outer ? [inner, outer] : [outer, inner]
    for (const n of [1, -1]) {
      streetscape.addPavement('x', s.z + n * (s.d / 2 + PAVE_W / 2), a, b, s.z + n * (s.d / 2 + 0.1))
    }
  }
  // Stop signs on both corners where each side street meets Vilakazi Ridge, plus a stop
  // line and painted STOP in the approach lane (left-hand traffic: the lane on the driver's left).
  for (const s of sideStreets) {
    const dir = Math.sign(s.x) // +1 = street east of the ridge
    const faceRy = dir > 0 ? Math.PI / 2 : -Math.PI / 2 // red face looks back up the street
    for (const n of [1, -1]) {
      streetscape.addStopSign(dir * (ROAD_EDGE + PAVE_W + 0.9), s.z + n * (s.d / 2 + 0.7), faceRy)
    }
    const travelRy = dir > 0 ? -Math.PI / 2 : Math.PI / 2 // traffic drives toward the ridge
    const laneZ = s.z + (dir > 0 ? s.d / 4 : -s.d / 4)
    streetscape.addStopMarking(dir * (ROAD_EDGE + 1.2), laneZ, travelRy, s.d / 2)
  }

  // Speed bumps with worn yellow paint.
  for (const b of LEVEL8_SPEED_BUMPS) {
    streetscape.addSpeedBump({ ...b, len: LEVEL8_BUMP_LENGTH, h: LEVEL8_BUMP_HEIGHT })
  }

  // Potholes: scattered down Vilakazi Ridge and the side streets; about a third hold rainwater.
  const potholes = []
  const tryPothole = (x, z) => {
    if (potholes.some((p) => Math.hypot(p.x - x, p.z - z) < 5)) return
    const onBump = (b) =>
      b.axis === 'z'
        ? Math.abs(z - b.z) < 3 && Math.abs(x - b.x) < b.w / 2
        : Math.abs(x - b.x) < 3 && Math.abs(z - b.z) < b.w / 2
    if (LEVEL8_SPEED_BUMPS.some(onBump)) return
    potholes.push({ x, z })
    streetscape.addPothole(x, z, 2.2 + rand() * 1.4, rand() * Math.PI * 2, rand() < 0.35)
  }
  for (let i = 0; i < 40 && potholes.length < 22; i++) {
    tryPothole((rand() - 0.5) * 14, LEVEL8_WORLD_BOUNDS.minZ + 6 + rand() * (LEVEL8_HALF_Z * 2 - 14))
  }
  for (const s of sideStreets) {
    for (let i = 0; i < 4; i++) {
      const x = s.x + (rand() - 0.5) * (s.w - 10)
      const z = s.z + (rand() - 0.5) * (s.d - 4)
      if (Math.abs(x) > ROAD_EDGE + 3) tryPothole(x, z)
    }
  }
  // Street lights on the ridge, arm reaching over the road.
  for (const [x, z] of [[11, 98], [-11, 80], [11, 62], [-11, 44], [11, 14], [-11, -24], [11, -18], [-11, -40], [11, -66], [-11, -100]]) {
    streetscape.addStreetLight(x, z, -Math.sign(x))
  }

  /** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }[]} */
  const plots = []
  const tryPlot = (cx, cz, ry) => {
    const quarter = Math.abs(Math.sin(ry)) > 0.5
    const hx = (quarter ? LOT_DEPTH : LOT_FRONTAGE) / 2
    const hz = (quarter ? LOT_FRONTAGE : LOT_DEPTH) / 2
    const r = { minX: cx - hx, maxX: cx + hx, minZ: cz - hz, maxZ: cz + hz }
    if (plotBlocked(r.minX + 0.1, r.maxX - 0.1, r.minZ + 0.1, r.maxZ - 0.1)) return false
    if (plots.some((p) => r.maxX - 0.1 > p.minX && r.minX + 0.1 < p.maxX && r.maxZ - 0.1 > p.minZ && r.minZ + 0.1 < p.maxZ)) {
      return false
    }
    plots.push(r)
    streetscape.addLot(cx, cz, ry)
    return true
  }
  /** Walk a street edge in 1 m steps and drop a plot wherever one fits (packs around obstacles). */
  const fillRow = (from, to, place, skip = LOT_FRONTAGE - 1) => {
    const step = Math.sign(to - from)
    for (let c = from; step > 0 ? c <= to : c >= to; c += step) {
      if (place(c)) c += step * skip
    }
  }
  // Rows of houses facing Vilakazi Ridge (front wall 4 m back from the kerb).
  const rowX = ROAD_EDGE + PAVE_W + 1.5 + LOT_DEPTH / 2
  const zTop = LEVEL8_WORLD_BOUNDS.maxZ - LOT_FRONTAGE / 2
  fillRow(zTop, -zTop, (z) => tryPlot(rowX, z, -Math.PI / 2))
  fillRow(zTop, -zTop, (z) => tryPlot(-rowX, z, Math.PI / 2))
  // Houses facing the side streets, beyond the ridge rows.
  for (const s of sideStreets) {
    const dir = Math.sign(s.x)
    const outer = Math.abs(s.x) + s.w / 2 - LOT_FRONTAGE / 2
    const off = s.d / 2 + PAVE_W + 0.5 + LOT_DEPTH / 2
    const inner = rowX + LOT_DEPTH / 2 + LOT_FRONTAGE / 2
    fillRow(inner, outer, (c) => tryPlot(dir * c, s.z + off, Math.PI))
    fillRow(inner, outer, (c) => tryPlot(dir * c, s.z - off, 0))
  }
  const overlapsPlot = (x, z, hw, hd) =>
    plots.some((p) => x + hw > p.minX && x - hw < p.maxX && z + hd > p.minZ && z - hd < p.maxZ)

  // Back-street houses pack the blocks behind the roads (dense, like a real Soweto grid).
  const backHouses = []
  for (let gz = zTop - 6; gz >= -zTop + 6; gz -= 16) {
    fillRow(-72, 72, (gx) => {
      const x = gx
      const z = gz + (rand() - 0.5) * 1.5
      // house + front yard + fence footprint
      const r = { minX: x - 7, maxX: x + 7, minZ: z - 6.6, maxZ: z + 9 }
      if (plotBlocked(r.minX, r.maxX, r.minZ, r.maxZ)) return false
      if (overlapsPlot((r.minX + r.maxX) / 2, (r.minZ + r.maxZ) / 2, 7, 7.8)) return false
      if (backHouses.some((b) => r.maxX > b.minX && r.minX < b.maxX && r.maxZ > b.minZ && r.minZ < b.maxZ)) {
        return false
      }
      backHouses.push(r)
      const w = 7.2 + rand() * 2.6
      const d = 6 + rand() * 2.5
      const h = 2.8 + rand() * 0.6
      streetscape.addBackHouse(x, z, w, d, h)
      if (rand() > 0.6) {
        fenceGeos.push(bakedBox(w + 3.2, 1.8, 0.12, x, 0.9, z + Math.min(d, w - 0.4) / 2 + 4.6))
      }
      return true
    })
  }

  // Informal shacks fill the leftover land (the floodplain too); every 7th free spot is
  // an illegal dumping heap instead.
  const shacks = []
  const MAX_SHACKS = 90
  for (let gz = zTop - 3; gz >= -zTop + 3; gz -= 6.5) {
    fillRow(
      -75,
      75,
      (x) => {
        if (shacks.length >= MAX_SHACKS) return false
        const z = gz + (rand() - 0.5) * 1.2
        const r = { minX: x - 2.9, maxX: x + 2.9, minZ: z - 2.9, maxZ: z + 2.9 }
        if (plotBlocked(r.minX, r.maxX, r.minZ, r.maxZ)) return false
        if (overlapsPlot(x, z, 2.9, 2.9)) return false
        const hit = (b) => r.maxX > b.minX && r.minX < b.maxX && r.maxZ > b.minZ && r.minZ < b.maxZ
        if (backHouses.some(hit) || shacks.some(hit)) return false
        shacks.push(r)
        if (shacks.length % 7 === 0) streetscape.addDumpHeap(x, z)
        else streetscape.addShack(x, z, [0, Math.PI / 2, Math.PI, -Math.PI / 2][(rand() * 4) | 0])
        return true
      },
      5.5
    )
  }

  // Litter: gutters and pavements, side streets, shop and tavern fronts, the canal bank.
  const ROAD_Y = 0.05
  const PAVE_Y = 0.08
  for (const side of [1, -1]) {
    for (let i = 0; i < 70; i++) {
      const z = LEVEL8_WORLD_BOUNDS.minZ + rand() * (LEVEL8_HALF_Z * 2 - 2)
      const onPave = rand() < 0.4
      const x = side * (onPave ? 9.3 + rand() * 2.1 : 8.1 + rand() * 0.85)
      streetscape.addLitter(x, z, onPave ? PAVE_Y : ROAD_Y)
    }
  }
  for (const s of sideStreets) {
    const x0 = Math.min(s.x - s.w / 2, s.x + s.w / 2)
    const len = s.w
    for (let i = 0; i < 22; i++) {
      const x = x0 + rand() * len
      if (Math.abs(x) < ROAD_EDGE + 1) continue
      const n = rand() < 0.5 ? 1 : -1
      const onPave = rand() < 0.4
      const z = s.z + n * (onPave ? s.d / 2 + 0.3 + rand() * 2.1 : s.d / 2 - 0.9 + rand() * 0.8)
      streetscape.addLitter(x, z, onPave ? PAVE_Y : ROAD_Y)
    }
  }
  const fronts = [
    ...TOWNSHIP_SPAZAS,
    ...TOWNSHIP_GCWALIS,
    ...TOWNSHIP_EXTRA_TAVERNS,
    TOWNSHIP_TAVERN,
  ]
  for (const f of fronts) {
    const fx = Math.sin(f.ry)
    const fz = Math.cos(f.ry)
    for (let i = 0; i < 7; i++) {
      const out = 2 + rand() * 2.5
      const lat = (rand() - 0.5) * 6
      streetscape.addLitter(f.x + fx * out + fz * lat, f.z + fz * out - fx * lat, PAVE_Y)
    }
  }
  // plastic and bottles washed up along the canal bank
  streetscape.scatterLitter(58.5, 61.8, -95, 95, 60, 0.03)
  // the odd wrapper blowing around the yards and open ground
  streetscape.scatterLitter(-76, 76, -106, 106, 90, 0.03)
  streetscape.build(group)

  const addMerged = (geos, mat, { cast = true, receive = true } = {}) => {
    if (!geos.length) return null
    const merged = mergeGeometries(geos, false)
    for (const g of geos) g.dispose()
    if (!merged) return null
    const mesh = new THREE.Mesh(merged, mat)
    mesh.castShadow = cast
    mesh.receiveShadow = receive
    group.add(mesh)
    return mesh
  }

  // Shared utility lines and small wash yards add lived-in detail with few draw calls.
  const powerPoleGeos = []
  const powerArmGeos = []
  const insulatorGeos = []
  const powerlineXs = [-24, 24]
  const powerlineZs = [55, 11, -32, -72]
  for (const x of powerlineXs) {
    for (const z of powerlineZs) {
      powerPoleGeos.push(new THREE.CylinderGeometry(0.14, 0.22, 9.5, 6).translate(x, 4.75, z))
      powerArmGeos.push(bakedBox(2.5, 0.18, 0.2, x, 9.25, z))
      addSolid(x, z, 0.22, 0.22, 9.5)
      for (const offset of [-0.8, 0, 0.8]) {
        insulatorGeos.push(bakedBox(0.14, 0.3, 0.14, x + offset, 9.48, z))
      }
    }
  }
  addMerged(
    powerPoleGeos,
    new THREE.MeshStandardMaterial({ color: 0x59483a, roughness: 0.94 }),
    { cast: false, receive: false }
  )
  addMerged(
    powerArmGeos,
    new THREE.MeshStandardMaterial({ color: 0x493d34, roughness: 0.9 }),
    { cast: false, receive: false }
  )
  addMerged(
    insulatorGeos,
    new THREE.MeshStandardMaterial({ color: 0xc3b89f, roughness: 0.72 }),
    { cast: false, receive: false }
  )
  for (const x of powerlineXs) {
    const powerlineMat = new THREE.MeshStandardMaterial({ color: 0x25282a, roughness: 0.8 })
    for (let i = 0; i < powerlineZs.length - 1; i++) {
      const startZ = powerlineZs[i]
      const endZ = powerlineZs[i + 1]
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x, 9.48, startZ),
        new THREE.Vector3(x, 8.82, (startZ + endZ) / 2),
        new THREE.Vector3(x, 9.48, endZ),
      ])
      const wire = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 8, 0.035, 4, false),
        powerlineMat
      )
      wire.castShadow = false
      wire.receiveShadow = false
      group.add(wire)
    }
  }
  addMerged(fenceGeos, fenceMat)

  // Warm porch lights on a handful of the roadside houses (bulbs are baked into the houses).
  const porchLights = []
  const spots = streetscape.porchSpots
  for (let i = 0; i < Math.min(5, spots.length); i++) {
    const s = spots[Math.floor((i * spots.length) / Math.min(5, spots.length))]
    const light = new THREE.PointLight(0xffe082, 0.55, 11, 1.5)
    light.position.set(s.x, 2.3, s.z)
    group.add(light)
    porchLights.push(light)
  }

  for (const g of LEVEL8_SHOW_SIGNS ? GRAFFITI : []) {
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 2.8, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x1b1c20, roughness: 0.95 })
    )
    slab.position.set(g.x, 1.4, g.z)
    group.add(slab)
    const tex = graffitiTexture(g.text, g.color)
    const plane = new THREE.Mesh(
      new THREE.PlaneGeometry(7.8, 2.5),
      new THREE.MeshStandardMaterial({
        map: tex,
        emissive: 0xffffff,
        emissiveMap: tex,
        emissiveIntensity: 0.22,
        roughness: 0.9,
      })
    )
    plane.position.set(g.x, 1.4, g.z + 0.16)
    group.add(plane)
  }

  const addLandmark = (anchor, opts) => {
    const root = new THREE.Group()
    root.position.set(anchor.x, 0, anchor.z)
    root.rotation.y = anchor.ry ?? 0
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(opts.w, opts.h, opts.d),
      new THREE.MeshStandardMaterial({ color: opts.color, roughness: 0.72 })
    )
    body.position.y = opts.h / 2
    body.castShadow = true
    body.receiveShadow = true
    root.add(body)
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(opts.w + 0.6, 0.28, opts.d + 0.6),
      new THREE.MeshStandardMaterial({ color: opts.roof, roughness: 0.55 })
    )
    roof.position.y = opts.h + 0.12
    root.add(roof)
    const tex = textPanelTexture(opts.label, {
      bg: opts.signBg,
      fg: opts.signFg,
      font: '72px Arial, sans-serif',
      width: 1024,
      height: 180,
    })
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(opts.w * 0.85, 1.6),
      new THREE.MeshStandardMaterial({
        map: tex,
        emissive: 0xffffff,
        emissiveMap: tex,
        emissiveIntensity: 0.45,
      })
    )
    sign.position.set(0, opts.h - 0.9, opts.d / 2 + 0.08)
    if (LEVEL8_SHOW_SIGNS) root.add(sign)
    group.add(root)
    const quarter = Math.abs(Math.sin(anchor.ry ?? 0)) > 0.5
    addSolid(anchor.x, anchor.z, (quarter ? opts.d : opts.w) / 2, (quarter ? opts.w : opts.d) / 2, opts.h)
    return { root, tex }
  }

  const clinic = addLandmark(LEVEL8_LANDMARK_LOTS.clinic, {
    w: 14,
    h: 4.2,
    d: 10,
    color: 0xf4f1ea,
    roof: 0xc62828,
    label: 'SOWETO CLINIC',
    signBg: '#ffffff',
    signFg: '#c62828',
  })
  const crossMat = new THREE.MeshStandardMaterial({
    color: 0xc62828,
    emissive: 0xc62828,
    emissiveIntensity: 0.55,
  })
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.2, 0.12), crossMat)
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.55, 0.12), crossMat)
  crossV.position.set(-4.2, 2.4, 5.08)
  crossH.position.set(-4.2, 2.4, 5.08)
  clinic.root.add(crossV, crossH)

  addLandmark(LEVEL8_LANDMARK_LOTS.school, {
    w: 16,
    h: 4.4,
    d: 11,
    color: 0xe8d48a,
    roof: 0x1565c0,
    label: 'PRIMARY SCHOOL',
    signBg: '#1565c0',
    signFg: '#fff59d',
  })

  addLandmark(LEVEL8_LANDMARK_LOTS.spaza, {
    w: 9,
    h: 3.6,
    d: 8,
    color: 0xffc107,
    roof: 0xef6c00,
    label: 'SPAZA SHOP',
    signBg: '#ef6c00',
    signFg: '#fff8e1',
  })

  const home = addLandmark(LEVEL8_LANDMARK_LOTS.home, {
    w: 11,
    h: 4,
    d: 9,
    color: 0xd7a35a,
    roof: 0x5d4037,
    label: 'HOME',
    signBg: '#5d4037',
    signFg: '#ffe082',
  })
  const homeLight = new THREE.PointLight(0xfff0c0, 1.15, 18, 1.3)
  homeLight.position.set(0, 3.4, 6)
  home.root.add(homeLight)
  const homeBeacon = new THREE.Mesh(
    new THREE.RingGeometry(9.2, 10, 48),
    new THREE.MeshBasicMaterial({
      color: 0xffe566,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  )
  homeBeacon.rotation.x = -Math.PI / 2
  homeBeacon.position.y = 0.07
  if (!LEVEL8_FREE_ROAM) home.root.add(homeBeacon)

  const crateGroup = new THREE.Group()
  crateGroup.position.set(LEVEL8_ANCHORS.crate.x, 0.45, LEVEL8_ANCHORS.crate.z)
  const crateMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.7, 0.7),
    new THREE.MeshStandardMaterial({ color: 0x8d6e3d, roughness: 0.85 })
  )
  crateMesh.castShadow = true
  crateGroup.add(crateMesh)
  const crateGlow = new THREE.PointLight(0xffcc66, 0.5, 6, 2)
  crateGlow.position.y = 0.5
  crateGroup.add(crateGlow)
  if (!LEVEL8_FREE_ROAM) group.add(crateGroup)

  const waterTex = waterTexture()
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x2a7ea8,
    map: waterTex,
    transparent: true,
    opacity: 0.72,
    roughness: 0.2,
    metalness: 0.15,
    depthWrite: false,
  })
  const waterMeshes = LEVEL8_WATER_ZONES.map((zone) => {
    const w = zone.maxX - zone.minX
    const d = zone.maxZ - zone.minZ
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), waterMat.clone())
    mesh.rotation.x = -Math.PI / 2
    mesh.position.set((zone.minX + zone.maxX) / 2, -0.4, (zone.minZ + zone.maxZ) / 2)
    mesh.visible = zone.minStage === 0
    group.add(mesh)
    return { mesh, zone, targetY: zone.minStage === 0 ? zone.height * 0.42 : -0.4 }
  })

  const rainGeo = new THREE.BufferGeometry()
  const rainCount = 900
  const rainPos = new Float32Array(rainCount * 3)
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 160
    rainPos[i * 3 + 1] = Math.random() * 22
    rainPos[i * 3 + 2] = (Math.random() - 0.5) * 220
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3))
  const rain = new THREE.Points(
    rainGeo,
    new THREE.PointsMaterial({
      color: 0xb8d4e8,
      size: 0.12,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  )
  group.add(rain)

  const paperGroup = new THREE.Group()
  paperGroup.name = 'level8-papers'
  const paperGeo = new THREE.PlaneGeometry(0.28, 0.38)
  const paperMats = [0xf5f0e6, 0xe8dcc8, 0xfff8e1, 0xd7d2c8].map(
    (c) =>
      new THREE.MeshStandardMaterial({
        color: c,
        roughness: 0.95,
        side: THREE.DoubleSide,
      })
  )
  const papers = Array.from({ length: 86 }, () => {
    const mesh = new THREE.Mesh(paperGeo, paperMats[(Math.random() * paperMats.length) | 0])
    mesh.position.set((Math.random() - 0.5) * 78, 0.06 + Math.random() * 0.35, (Math.random() - 0.5) * 200)
    mesh.rotation.set(Math.random(), Math.random() * 6, Math.random())
    paperGroup.add(mesh)
    return {
      mesh,
      vx: 2 + Math.random() * 6,
      vy: 1 + Math.random() * 3,
      spin: 1.5 + Math.random() * 4,
    }
  })
  group.add(paperGroup)

  const ringGeo = new THREE.RingGeometry(
    LEVEL8_CHECKPOINT_RADIUS - 0.7,
    LEVEL8_CHECKPOINT_RADIUS,
    48
  )
  const checkpointRings = new Map()
  for (const cp of LEVEL8_CHECKPOINTS) {
    const mesh = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: 0x7ee0ff,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
    mesh.rotation.x = -Math.PI / 2
    mesh.position.set(cp.x, 0.06, cp.z)
    if (!LEVEL8_FREE_ROAM) group.add(mesh)
    checkpointRings.set(cp.id, { mesh, target: 0.3 })
  }

  scene.add(group)
  let pulseT = 0
  let rainHeavy = false
  let waterStage = 0

  const applyWaterStage = (stage) => {
    waterStage = stage
    for (const item of waterMeshes) {
      const on = stage >= item.zone.minStage
      item.mesh.visible = on
      item.targetY = on ? item.zone.height * 0.42 : -0.45
    }
  }
  applyWaterStage(0)

  return {
    group,
    colliders,
    crateGroup,
    setWaterStage: applyWaterStage,
    getWaterStage: () => waterStage,
    setRainHeavy(on) {
      rainHeavy = on
    },
    setCrateCarrying(carrying) {
      crateGroup.visible = !carrying
      if (!carrying) {
        crateGroup.position.set(LEVEL8_ANCHORS.crate.x, 0.45, LEVEL8_ANCHORS.crate.z)
      }
    },
    setCheckpointActive(id, active) {
      const ring = checkpointRings.get(id)
      if (ring) ring.target = active ? 0 : 0.3
    },
    resetCheckpoints() {
      for (const ring of checkpointRings.values()) {
        ring.target = 0.3
        ring.mesh.material.opacity = 0.3
        ring.mesh.visible = true
      }
    },
    /** @param {number} dt */
    update(dt) {
      pulseT += dt
      const k = Math.min(1, dt * 2.4)
      for (const ring of checkpointRings.values()) {
        const mat = ring.mesh.material
        mat.opacity += (ring.target - mat.opacity) * k
        ring.mesh.visible = mat.opacity > 0.01
      }
      homeBeacon.material.opacity = 0.32 + Math.sin(pulseT * 2.2) * 0.12
      for (const light of porchLights) light.intensity = 0.45 + Math.sin(pulseT * 1.5) * 0.08
      for (const item of waterMeshes) {
        item.mesh.position.y += (item.targetY - item.mesh.position.y) * Math.min(1, dt * 1.6)
        const mat = item.mesh.material
        if (mat.map) {
          mat.map.offset.x = (pulseT * 0.04 * (item.zone.current?.x || 1)) % 1
          mat.map.offset.y = (pulseT * 0.08 * (item.zone.current?.z || 1)) % 1
        }
      }
      const attr = rain.geometry.attributes.position
      const fall = rainHeavy ? 28 : 14
      rain.material.opacity = rainHeavy ? 0.72 : 0.38
      rain.material.size = rainHeavy ? 0.16 : 0.11
      for (let i = 0; i < rainCount; i++) {
        attr.array[i * 3 + 1] -= fall * dt
        attr.array[i * 3] += dt * (rainHeavy ? 3.5 : 1.4)
        if (attr.array[i * 3 + 1] < 0) {
          attr.array[i * 3 + 1] = 18 + Math.random() * 6
          attr.array[i * 3] = (Math.random() - 0.5) * 160
          attr.array[i * 3 + 2] = (Math.random() - 0.5) * 220
        }
      }
      attr.needsUpdate = true
      const wind = rainHeavy ? 2.4 : 0.18
      for (const p of papers) {
        p.mesh.position.x += p.vx * dt * wind
        p.mesh.position.y +=
          rainHeavy
            ? Math.abs(Math.sin(pulseT * p.spin * 1.8)) * dt * p.vy * 2.6
            : Math.sin(pulseT * p.spin) * dt * p.vy * 0.12
        p.mesh.position.z += (rainHeavy ? 9.5 : 0.35) * dt
        p.mesh.rotation.x += dt * p.spin * wind
        p.mesh.rotation.y += dt * p.spin * 0.9 * wind
        p.mesh.rotation.z += dt * p.spin * 0.4 * wind
        if (rainHeavy) {
          if (p.mesh.position.y > 6.5) p.mesh.position.y = 0.08
        } else if (p.mesh.position.y < 0.06) {
          p.mesh.position.y = 0.06
        }
        if (p.mesh.position.x > 42) p.mesh.position.x = -42
        if (p.mesh.position.x < -42) p.mesh.position.x = 42
        if (p.mesh.position.z > 110) p.mesh.position.z = -110
      }
    },
    dispose() {
      scene.remove(group)
      ringGeo.dispose()
      rainGeo.dispose()
      paperGeo.dispose()
      for (const m of paperMats) m.dispose()
      disposeObject3D(group)
      groundTex.dispose()
      waterTex.dispose()
      fenceTex.dispose()
    },
  }
}
