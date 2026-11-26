// level8Crowd.js — Animated kasi life for Level 8: people walking, jogging, chatting at
// the braai, sitting at the tavern, kids playing street soccer, skipping rope and tag,
// a shadow boxer, a guy staggering home, shop customers and trolley vendors.
//
// Every clip is retargeted onto each character's own bind pose with root motion
// stripped (same method as the player), so nobody snaps, slides or T-poses.

import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js'
import { clone as skeletonClone } from 'three/addons/utils/SkeletonUtils.js'
import { KENNEY_CHAR_URL, KENNEY_RUN_FBX, KENNEY_SKINS } from './characterAssets.js'
import {
  canonicalBoneKey,
  pickLocomotionClip,
  pickRunClip,
  rebaseClipOntoBindPose,
  retargetClipToRoot,
  stripHipRootMotion,
} from '../mixamoAnimation.js'
import {
  bakeStatic,
  PLASTER_DOOR,
  SHACKBAR_CHAIRS,
  SHACKBAR_TABLE,
  TOWNSHIP_EXTRA_TAVERNS,
  TOWNSHIP_GCWALIS,
} from './level8Township.js'
import { disposeObject3D } from './threeDispose.js'

const DRACO = 'https://www.gstatic.com/draco/versioned/decoders/1.5.7/'
const KENNEY_IDLE_FBX = new URL('../../Characters/TestCharacter/Animations/idle.fbx', import.meta.url).href

/** Characters. Mixamo GLBs carry their own run; Kenney shares one FBX rig with skins. */
const CHARS = {
  micheale: { kind: 'mixamo', url: '/media/players/Micheale.glb', h: 1.72 },
  mousy: { kind: 'mixamo', url: '/media/players/Mousy.glb', h: 1.62 },
  lady: { kind: 'mixamo', url: '/media/players/AthleticLady.glb', h: 1.66 },
  kid: { kind: 'mixamo', url: '/media/players/Kid.glb', h: 1.22 },
  skaterM: { kind: 'kenney', skin: KENNEY_SKINS.skaterM, h: 1.74 },
  skaterF: { kind: 'kenney', skin: KENNEY_SKINS.skaterF, h: 1.66 },
  criminal: { kind: 'kenney', skin: KENNEY_SKINS.criminal, h: 1.78 },
  cyborgF: { kind: 'kenney', skin: KENNEY_SKINS.cyborgF, h: 1.64 },
  teen: { kind: 'kenney', skin: KENNEY_SKINS.skaterF, h: 1.38 },
  granny1: { kind: 'kenney', skin: KENNEY_SKINS.cyborgF, h: 1.55 },
  granny2: { kind: 'kenney', skin: KENNEY_SKINS.skaterF, h: 1.52 },
}

/** Phones load fewer distinct models. */
const MOBILE_SWAP = { mousy: 'micheale', lady: 'micheale' }

/** Shared animation sources. `kenney: true` = authored on the Kenney rig. */
const SOURCES = {
  walk: { url: '/media/players/TorchWalk.glb', pick: pickLocomotionClip },
  jab: { url: '/media/thugs/JabCross.glb' },
  idle: { url: KENNEY_IDLE_FBX, fbx: true, kenney: true },
  kenneyRun: { url: KENNEY_RUN_FBX, fbx: true, kenney: true },
}

const LINES = {
  adult: [
    'Hai, that canal is angry today.',
    'Taxi hooting like the storm is late.',
    'Sharp sharp, my bra.',
    'Eish, this rain won’t stop.',
    'Ja, the bread truck came early today.',
  ],
  kid: ['Pass! Pass the ball!', 'Race you to the stoep!', 'You’re it!', 'Ma said stay out of the puddles!', 'Goal!'],
  vendor: [
    'Amazambane! Potatoes, R25 a pocket!',
    'Oranges, sisi — five for R10!',
    'Cabbage, onions, tamatie — fresh today!',
    'Chips, sweets, cold drinks — come check!',
    'Eish, mind the trolley, bhuti!',
  ],
  braai: ['Turn the wors, it’s burning!', 'Shisanyama is the best medicine.', 'Who brought the pap?'],
  boxer: ['One-two! One-two!', 'Watch the footwork, bra!'],
  drunk: ['Eish… which way is home again?', 'Ayeye! Is it Friday already?'],
  shopper: ['Can I get airtime, R29?', 'One loaf of brown, please.', 'Do you have change for R100?'],
  storm: ['Hear that thunder? Stay under the stoep!', 'Get inside, the storm is coming!'],
  gamble: ['Seven! Pay up, pay up!', 'Hayi, snake eyes again!', 'Roll them, roll them!', 'Double or nothing, bra!'],
  granny: [
    'Hayi, did you hear about MaDlamini’s son?',
    'Mntanami, these young ones today…',
    'Eish, the price of bread, neh?',
    'Uthini?! Tell me everything!',
  ],
  gogo: ['Vetkoek! Still warm, R3!', 'Bananas, sweets, chips — come, mntanami!'],
  gaatjie: ['Town! Bara! Last two seats!', 'Jozi! Jozi! Get in, we are leaving!', 'Bara, bara, bara!'],
  dancer: ['Yho, this amapiano is too nice!', 'Ke December vibes!', 'Turn it up, DJ!'],
}

/** What people say when you walk up and press E. */
const TALK = {
  adult: ['Heita! Sharp sharp?', 'Howzit, my bra. Hot one today, neh?', 'Ja, the storm is coming later. Stay dry.', 'Sawubona! You’re new around here?'],
  kid: ['Wanna play with us?', 'Heita! Can you kick the ball?', 'Ma says I must be home by dark.'],
  vendor: ['Potatoes, bhuti? R25 a pocket, fresh fresh!', 'Oranges for the family? Five for R10!'],
  braai: ['Come, have some wors! Shisanyama for everybody.', 'Sit, sit! The pap is almost ready.'],
  shopper: ['Eish, the queue is long today.', 'They ran out of brown bread again.'],
  boxer: ['I’m training for the big fight in Orlando!', 'Watch — float like a butterfly!'],
  drunk: ['My friend! You are my best friend!', 'Which way is Vilakazi? Asking for a friend…'],
  gamble: ['Shh, we are busy here. Put down R10 or move along.', 'You feeling lucky, bra?'],
  granny: ['Mntanami, you look hungry. Have you eaten?', 'Greet your mother for me, neh!', 'Hayi, these taxis drive like the devil.'],
  gogo: ['Vetkoek, mntanami? Fresh this morning.', 'Take a banana for the road, it’s on gogo.'],
  gaatjie: ['Town or Bara? Hop in, my bra!', 'Last seat, it’s yours — R18!'],
  dancer: ['Come dance with us!', 'This is my song!'],
}

function makeLoaders() {
  const gltf = new GLTFLoader()
  const draco = new DRACOLoader()
  draco.setDecoderPath(DRACO)
  gltf.setDRACOLoader(draco)
  return { gltf, fbx: new FBXLoader(), draco, textures: new THREE.TextureLoader() }
}

function fitCharacter(root, targetH) {
  root.traverse((o) => {
    if (o.isCamera || o.isLight) o.visible = false
    if (o.isMesh) {
      o.castShadow = true
      o.receiveShadow = true
      o.frustumCulled = false
    }
  })
  root.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(root)
  const h = Math.max(box.getSize(new THREE.Vector3()).y, 0.001)
  root.scale.multiplyScalar(targetH / h)
  root.updateMatrixWorld(true)
  const b2 = new THREE.Box3().setFromObject(root)
  root.position.y -= b2.min.y
  return root
}

/** bone name -> bind quaternion, for rebasing clips authored on another rig. */
function captureBindPose(root) {
  const pose = {}
  root.traverse((o) => {
    if (o.isBone && !pose[o.name]) pose[o.name] = o.quaternion.clone()
  })
  return pose
}

/** canonical bone key -> rest quaternion of the rig a clip was authored on. */
function captureSourceRest(root) {
  const rest = new Map()
  root.traverse((o) => {
    if (!o.name || o.isMesh || o.isCamera || o.isLight) return
    const key = canonicalBoneKey(o.name)
    if (key && !rest.has(key)) rest.set(key, o.quaternion.clone())
  })
  return rest
}

/** Placeholder until the real character streams in. */
function makePlaceholder(kid) {
  const g = new THREE.Group()
  const bodyH = kid ? 0.75 : 1.15
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(kid ? 0.17 : 0.21, bodyH, 4, 8),
    new THREE.MeshStandardMaterial({ color: 0x6b5a4a, roughness: 0.9 })
  )
  body.position.y = bodyH / 2 + 0.22
  g.add(body)
  return g
}

/**
 * Asset library: loads each character / clip once and caches retargeted clips
 * per character template.
 */
function createLibrary(mobileMode) {
  const L = makeLoaders()
  const templates = new Map()
  const sources = new Map()
  let kenneyBase = null

  // Characters always wait for their download (slow phones must still get them).
  const loadGltf = (url) =>
    new Promise((resolve) => L.gltf.load(url, (g) => resolve(g), undefined, () => resolve(null)))
  const loadFbx = (url) =>
    new Promise((resolve) => L.fbx.load(url, (g) => resolve(g), undefined, () => resolve(null)))
  /** An animation file that hangs for 60 s is skipped so the actor's other clips still play. */
  const withTimeout = (p) => Promise.race([p, new Promise((resolve) => setTimeout(() => resolve(null), 60000))])

  const source = (name) => {
    if (!sources.has(name)) {
      const def = SOURCES[name]
      sources.set(
        name,
        withTimeout(def.fbx ? loadFbx(def.url) : loadGltf(def.url)).then((res) => {
          if (!res) return null
          const root = def.fbx ? res : res.scene
          const anims = res.animations || []
          const clip = def.pick ? def.pick(anims) : pickRunClip(anims) ?? anims[0]
          if (!clip) return null
          return { clip, rest: captureSourceRest(root), kenney: Boolean(def.kenney) }
        })
      )
    }
    return sources.get(name)
  }

  const kenney = () => {
    if (!kenneyBase) kenneyBase = loadFbx(KENNEY_CHAR_URL)
    return kenneyBase
  }

  const template = (rawId) => {
    const id = mobileMode ? MOBILE_SWAP[rawId] ?? rawId : rawId
    if (!templates.has(id)) {
      const def = CHARS[id]
      templates.set(
        id,
        (async () => {
          let model = null
          let ownRun = null
          if (def.kind === 'mixamo') {
            const gltf = await loadGltf(def.url)
            if (!gltf) return null
            model = gltf.scene
            ownRun = pickRunClip(gltf.animations || [])
          } else {
            const base = await kenney()
            if (!base) return null
            model = skeletonClone(base)
            model.traverse((o) => {
              if (o.isMesh && o.material) {
                o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone()
              }
            })
            const tex = await new Promise((resolve) =>
              L.textures.load(def.skin, (t) => resolve(t), undefined, () => resolve(null))
            )
            if (tex) {
              tex.colorSpace = THREE.SRGBColorSpace
              model.traverse((o) => {
                if (!o.isMesh) return
                for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
                  m.map = tex
                  m.needsUpdate = true
                }
              })
            }
          }
          fitCharacter(model, def.h)
          return { id, kind: def.kind, model, ownRun, bindPose: captureBindPose(model), clips: new Map() }
        })()
      )
    }
    return templates.get(id)
  }

  /** A clip ready to play on clones of `tpl` (null if it can't be mapped). */
  const clipFor = async (tpl, name) => {
    if (tpl.clips.has(name)) return tpl.clips.get(name)
    let clip = null
    if (name === 'run' && tpl.kind === 'mixamo' && tpl.ownRun) {
      clip = stripHipRootMotion(tpl.ownRun)
    } else {
      const srcName = name === 'run' ? 'kenneyRun' : name
      const src = await source(srcName)
      if (src) {
        let c = stripHipRootMotion(retargetClipToRoot(src.clip, tpl.model))
        const sameRig = src.kenney === (tpl.kind === 'kenney')
        if (!sameRig || srcName === 'walk' || srcName === 'jab') {
          c = rebaseClipOntoBindPose(c, src.rest, tpl.bindPose)
        }
        if (c.tracks.length > 0) clip = c
      }
    }
    if (clip) clip.name = name
    else if (import.meta.env?.DEV) console.warn(`[Level8Crowd] clip '${name}' has no usable tracks on ${tpl.id}`)
    tpl.clips.set(name, clip)
    return clip
  }

  return {
    template,
    clipFor,
    dispose() {
      L.draco.dispose()
    },
  }
}

// ---------------------------------------------------------------------------
// Shopping trolleys for the vendors
// ---------------------------------------------------------------------------

function wireTexture() {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 64
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, 64, 64)
  ctx.fillStyle = '#ffffff'
  for (let i = 0; i < 64; i += 8) {
    ctx.fillRect(i, 0, 2, 64)
    ctx.fillRect(0, i, 64, 2)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function createTrolleyMaterials() {
  const wire = wireTexture()
  return {
    wire,
    chrome: new THREE.MeshStandardMaterial({ color: 0xb9bec2, roughness: 0.35, metalness: 0.8 }),
    mesh: new THREE.MeshStandardMaterial({
      color: 0xb9bec2,
      map: wire,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      roughness: 0.4,
      metalness: 0.7,
    }),
    handle: new THREE.MeshStandardMaterial({ color: 0xc62828, roughness: 0.5 }),
    wheel: new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.8 }),
    potato: new THREE.MeshStandardMaterial({ color: 0xc8a46a, roughness: 0.95 }),
    orange: new THREE.MeshStandardMaterial({ color: 0xf08a1c, roughness: 0.7 }),
    apple: new THREE.MeshStandardMaterial({ color: 0xb3261e, roughness: 0.6 }),
    cabbage: new THREE.MeshStandardMaterial({ color: 0x8fbf5a, roughness: 0.85 }),
    banana: new THREE.MeshStandardMaterial({ color: 0xf2d035, roughness: 0.7 }),
    bag: new THREE.MeshStandardMaterial({ color: 0xd8532a, roughness: 0.8 }),
    onionBag: new THREE.MeshStandardMaterial({ color: 0x9a7bd0, roughness: 0.8 }),
    crate: new THREE.MeshStandardMaterial({ color: 0xe8761e, roughness: 0.6 }),
    tray: new THREE.MeshStandardMaterial({ color: 0xf2c94c, roughness: 0.6 }),
    packets: [0xd62e2e, 0x2e7dd6, 0xf2c230, 0x2aa84a, 0x8e24aa].map(
      (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.2 })
    ),
  }
}

/**
 * Shopping trolley heaped with produce. Handle at local z ≈ 0.45, basket out front (+Z),
 * so it sits in front of a walker facing +Z.
 */
function makeTrolley(load, mats) {
  const g = new THREE.Group()
  const bx = (w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
    m.position.set(x, y, z)
    g.add(m)
    return m
  }
  const ball = (r, mat, x, y, z, sy = 1) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat)
    m.scale.set(1, sy, 1)
    m.position.set(x, y, z)
    g.add(m)
  }
  const z0 = 0.55
  const z1 = 1.45
  const zc = (z0 + z1) / 2
  // frame, handle, wheels
  bx(0.58, 0.05, 0.05, mats.handle, 0, 1.02, 0.42)
  for (const sx of [-1, 1]) {
    bx(0.03, 0.03, z1 - z0, mats.chrome, sx * 0.29, 1.0, zc)
    bx(0.03, 0.03, 1.0, mats.chrome, sx * 0.2, 0.17, zc - 0.05)
    const back = bx(0.03, 0.9, 0.03, mats.chrome, sx * 0.25, 0.58, 0.5)
    back.rotation.x = 0.12
    bx(0.03, 0.45, 0.03, mats.chrome, sx * 0.22, 0.4, z1 - 0.05)
  }
  bx(0.58, 0.03, z1 - z0, mats.chrome, 0, 0.55, zc)
  bx(0.58, 0.03, 0.03, mats.chrome, 0, 1.0, z0)
  bx(0.58, 0.03, 0.03, mats.chrome, 0, 0.95, z1)
  for (const [wx, wz] of [[-0.22, 0.5], [0.22, 0.5], [-0.2, z1 - 0.05], [0.2, z1 - 0.05]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 10), mats.wheel)
    w.rotation.z = Math.PI / 2
    w.position.set(wx, 0.06, wz)
    g.add(w)
  }
  // wire-mesh basket sides
  const side = (w, h, x, y, z, ry) => {
    const geo = new THREE.PlaneGeometry(w, h)
    const uv = geo.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w * 5, uv.getY(i) * h * 5)
    const p = new THREE.Mesh(geo, mats.mesh)
    p.position.set(x, y, z)
    p.rotation.y = ry
    g.add(p)
  }
  side(z1 - z0, 0.45, -0.29, 0.775, zc, Math.PI / 2)
  side(z1 - z0, 0.45, 0.29, 0.775, zc, Math.PI / 2)
  side(0.58, 0.45, 0, 0.775, z0, 0)
  side(0.58, 0.4, 0, 0.75, z1, 0)
  // a crate on the bottom rack, like the reference photo
  bx(0.4, 0.22, 0.5, mats.crate, 0, 0.32, zc + 0.15)

  // the load, heaped above the rim
  const rnd = (a) => (Math.random() - 0.5) * a
  if (load === 'potatoes') {
    bx(0.5, 0.12, 0.8, mats.tray, 0, 0.62, zc)
    for (let i = 0; i < 22; i++) {
      const y = 0.72 + Math.random() * 0.45
      ball(0.075, mats.potato, rnd(0.42), y, zc + rnd(0.75), 0.75)
    }
    bx(0.3, 0.42, 0.28, mats.onionBag, 0.12, 1.15, z1 - 0.22)
    bx(0.28, 0.36, 0.26, mats.bag, -0.13, 1.12, z0 + 0.2)
  } else if (load === 'fruit') {
    for (let i = 0; i < 12; i++) ball(0.06, mats.orange, rnd(0.4), 0.7 + Math.random() * 0.3, zc + rnd(0.7))
    for (let i = 0; i < 8; i++) ball(0.055, mats.apple, rnd(0.4), 0.75 + Math.random() * 0.3, zc + rnd(0.7))
    for (let i = 0; i < 3; i++) ball(0.15, mats.cabbage, rnd(0.25), 1.05 + i * 0.06, zc + rnd(0.6), 0.85)
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.18, 3, 6), mats.banana)
      b.rotation.z = Math.PI / 2 + rnd(0.6)
      b.position.set(rnd(0.3), 1.12 + i * 0.04, z1 - 0.2 + rnd(0.1))
      g.add(b)
    }
    bx(0.3, 0.38, 0.28, mats.bag, 0.1, 1.2, z0 + 0.22)
  } else {
    // snacks: chip packets, sweets and a tray of cold drinks
    for (let i = 0; i < 16; i++) {
      const p = bx(0.16, 0.24, 0.05, mats.packets[i % mats.packets.length], rnd(0.42), 0.72 + Math.random() * 0.45, zc + rnd(0.75))
      p.rotation.set(rnd(0.6), rnd(1.2), rnd(0.4))
    }
    bx(0.5, 0.12, 0.38, mats.tray, 0, 1.12, z1 - 0.28)
    for (let i = 0; i < 6; i++) {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 8), mats.packets[0])
      can.position.set(-0.18 + (i % 3) * 0.18, 1.24, z1 - 0.38 + Math.floor(i / 3) * 0.18)
      g.add(can)
    }
    ball(0.13, mats.cabbage, 0.15, 1.18, z0 + 0.2, 0.8)
  }
  g.traverse((o) => {
    if (o.isMesh) o.castShadow = true
  })
  return bakeStatic(g)
}


// ---------------------------------------------------------------------------
// Who is doing what, and where. All routes stay on one pavement (no cutting
// through yards); people turn around at the ends instead of looping.
// Pavements: Vilakazi Ridge x ±9..11.5 · walkers on x ±10.35, trolleys on x ±9.65.
// ---------------------------------------------------------------------------

const PATROLS = [
  // walkers
  { char: 'micheale', clip: 'walk', a: [10.35, 104], b: [10.35, 52], speed: 1.25, lines: 'adult' },
  { char: 'lady', clip: 'walk', a: [-10.35, 60], b: [-10.35, 20], speed: 1.15, lines: 'adult' },
  { char: 'lady', clip: 'walk', a: [10.35, 30], b: [10.35, -40], speed: 1.2, lines: 'adult' },
  { char: 'micheale', clip: 'walk', a: [-10.35, -20], b: [-10.35, -100], speed: 1.3, lines: 'adult' },
  { char: 'micheale', clip: 'walk', a: [23, 32.8], b: [60, 32.8], speed: 1.1, lines: 'adult', desktopOnly: true },
  { char: 'lady', clip: 'walk', a: [-14, 63.2], b: [-58, 63.2], speed: 1.2, lines: 'adult', desktopOnly: true },
  // joggers
  { char: 'lady', clip: 'run', a: [10.35, -62], b: [10.35, -104], speed: 3.1, animScale: 0.85, lines: 'adult' },
  { char: 'skaterM', clip: 'run', a: [-15, 77.9], b: [-56, 77.9], speed: 3.3, animScale: 0.9, lines: 'adult', desktopOnly: true },
  // somebody stumbling home from the tavern, in the alley beside it (slow walk + sway)
  { char: 'micheale', clip: 'walk', a: [39, 50], b: [39, 57.5], speed: 0.5, animScale: 0.55, sway: 0.4, lines: 'drunk' },
  // trolley vendors push slowly along the kerb side of the pavement
  { char: 'micheale', clip: 'walk', a: [9.65, 100], b: [9.65, 50], speed: 0.95, animScale: 0.8, trolley: 'potatoes', lines: 'vendor' },
  { char: 'micheale', clip: 'walk', a: [-9.65, -40], b: [-9.65, 22], speed: 1.0, animScale: 0.8, trolley: 'fruit', lines: 'vendor' },
  { char: 'lady', clip: 'walk', a: [-15, 76.6], b: [-56, 76.6], speed: 0.9, animScale: 0.75, trolley: 'snacks', lines: 'vendor' },
  { char: 'micheale', clip: 'walk', a: [24, -59.4], b: [56, -59.4], speed: 1.0, animScale: 0.8, trolley: 'fruit', lines: 'vendor', desktopOnly: true },
  { char: 'lady', clip: 'walk', a: [9.65, -2], b: [9.65, 30], speed: 0.95, animScale: 0.8, trolley: 'potatoes', lines: 'vendor' },
]

/** People standing about (Kenney idle), facing a point or a heading. */
const STANDERS = [
  // shisanyama around the tavern braai drum
  { char: 'skaterM', x: 25.5, z: 49.0, face: [27.8, 49.3], lines: 'braai' },
  { char: 'cyborgF', x: 26.3, z: 50.4, face: [27.8, 49.3], lines: 'braai' },
  { char: 'criminal', x: 27.2, z: 50.9, face: [27.6, 49.3], lines: 'braai', desktopOnly: true },
  // spaza customers
  { char: 'cyborgF', x: 18.6, z: 32.3, yaw: Math.PI, lines: 'shopper' },
  { char: 'skaterM', x: 18.2, z: -44.0, yaw: 0, lines: 'shopper', desktopOnly: true },
  { char: 'skaterF', x: -16.6, z: 0.5, yaw: 0, lines: 'shopper' },
  { char: 'criminal', x: -18.4, z: 103.4, yaw: -Math.PI / 2, lines: 'shopper' },
  // two friends chatting on the School Road corner
  { char: 'skaterM', x: -12.6, z: 2.6, face: [-13.5, 3.2], lines: 'adult', desktopOnly: true },
  { char: 'cyborgF', x: -13.5, z: 3.2, face: [-12.6, 2.6], lines: 'adult', desktopOnly: true },
  // watching the boxer
  { char: 'criminal', x: -12.8, z: -18.8, face: [-11.8, -19.8], lines: 'boxer' },
]

/** Customers at every GCWALI shop: one at the counter, one waiting on the forecourt. */
for (const [i, g] of TOWNSHIP_GCWALIS.entries()) {
  // shop-local (lx, lz) → world; the shop front faces its local +Z
  const at = (lx, lz) => [
    g.x + lx * Math.cos(g.ry) + lz * Math.sin(g.ry),
    g.z - lx * Math.sin(g.ry) + lz * Math.cos(g.ry),
  ]
  const [cx, cz] = at(-0.6, 2.5)
  const [qx, qz] = at(1.2, 3.5)
  const facing = g.ry + Math.PI
  STANDERS.push(
    { char: ['skaterF', 'cyborgF', 'skaterM'][i % 3], x: cx, z: cz, yaw: facing, lines: 'shopper', desktopOnly: i > 0 },
    { char: 'criminal', x: qx, z: qz, yaw: facing + 0.35, lines: 'shopper', desktopOnly: i > 0 }
  )
}

/** Tavern regulars on the plastic chairs (world positions of the chairs). */
const SITTERS = [
  { char: 'micheale', x: 35.55, z: 49.1, yaw: -Math.PI / 2 },
  { char: 'mousy', x: 34.05, z: 49.1, yaw: Math.PI / 2 },
  { char: 'lady', x: 31.35, z: 48.6, yaw: -Math.PI / 2, desktopOnly: true },
]

/** People at the extra taverns (positions follow the tavern spots + their furniture). */
for (const tv of TOWNSHIP_EXTRA_TAVERNS) {
  const at = (lx, lz) => [
    tv.x + lx * Math.cos(tv.ry) + lz * Math.sin(tv.ry),
    tv.z - lx * Math.sin(tv.ry) + lz * Math.cos(tv.ry),
  ]
  if (tv.style === 'shackbar') {
    // regulars on the plastic chairs
    ;[[0, 'micheale'], [2, 'lady'], [3, 'micheale']].forEach(([ci, char], k) => {
      const c = SHACKBAR_CHAIRS[ci]
      const [x, z] = at(c.x, c.z)
      SITTERS.push({ char, x, z, yaw: tv.ry + c.yaw, desktopOnly: k === 2 })
    })
    // one standing at the table with a drink, one minding the braai stand
    const [sx, sz] = at(SHACKBAR_TABLE.x + 1.6, SHACKBAR_TABLE.z + 0.9)
    const [tx, tz] = at(SHACKBAR_TABLE.x, SHACKBAR_TABLE.z)
    STANDERS.push({ char: 'skaterM', x: sx, z: sz, face: [tx, tz], lines: 'braai' })
    const [bx, bz] = at(-4.6, 3.8)
    const [gx, gz] = at(-4.6, 3.7 - 1.0)
    STANDERS.push({ char: 'criminal', x: bx, z: bz, face: [gx, gz], lines: 'braai', desktopOnly: true })
  } else {
    // the owner standing in the doorway, a regular by the price posters
    const [dx, dz] = at(PLASTER_DOOR.x, PLASTER_DOOR.z)
    STANDERS.push({ char: 'cyborgF', x: dx, z: dz, yaw: tv.ry, lines: 'braai' })
    const [px, pz] = at(-5.0, 4.4)
    STANDERS.push({ char: 'skaterM', x: px, z: pz, yaw: tv.ry + 0.6, lines: 'adult', desktopOnly: true })
  }
}

const BOXER = { char: 'micheale', x: -11.8, z: -19.8, yaw: Math.PI / 2 }

/** Street soccer on the dead end of School Road. */
const SOCCER = { minX: -62, maxX: -49, minZ: -13, maxZ: -3, kids: 3 }

/** Skipping rope in the middle of Vilakazi Ridge (between the taxi lanes). */
const ROPE = { x: 0, z: 78, span: 3.2 }

/** Two kids playing tag in a loop on the road near the start. */
const TAG = { x: 0, z: 60, r: 1.7, speed: 3.0 }

/** Dice game on the Chris Hani Drive corner beside Siyakhula Spaza (kept clear in level8City). */
export const LEVEL8_DICE_SPOT = { x: -13.7, z: 57.6 }

/** Two grannies gossiping by the walk up to Home. */
const GOSSIP = [
  { char: 'granny1', x: -19.4, z: -86.4 },
  { char: 'granny2', x: -20.3, z: -87.1 },
]

/** Gogo's vetkoek stall outside Mama Thandi's (kept clear in level8City). */
export const LEVEL8_STALL_SPOT = { x: -15.5, z: 100.8, ry: Math.PI / 2 }

/** Dancers on the Ekasi Tavern stoep (stoep top is 0.2 m up). */
const DANCERS = [
  { char: 'skaterF', x: 29.6, z: 52.0, phase: 0 },
  { char: 'criminal', x: 31.0, z: 51.6, phase: 1.3, desktopOnly: true },
  { char: 'cyborgF', x: 32.4, z: 52.1, phase: 2.2 },
]
const TAVERN_BPM = 113

/** Taxi gaatjies (conductors) calling passengers beside two parked taxis. */
const GAATJIES = [
  { char: 'skaterM', x: 7.4, z: 89.9, yaw: -Math.PI / 2 },
  { char: 'criminal', x: -7.4, z: 64.6, yaw: Math.PI / 2, desktopOnly: true },
]

/** A kid running behind a rolling tyre, steering it with a stick. */
const TYRE_KID = { a: [24, -44.6], b: [56, -44.6], speed: 2.6 }

// --- more everyday kasi life ------------------------------------------------

/** Two gogos chatting on plastic chairs outside a house (west of the ridge). */
const GOGO_CHAIRS = { x: -14.6, z: 46, yaw: Math.PI / 2 }
/** A second pair of gogos gossiping on the east verge. */
const GOSSIP_2 = [
  { char: 'granny2', x: 14.2, z: -3.4 },
  { char: 'granny1', x: 14.9, z: -4.5 },
]
/** A gogo walking home along School Road with her shopping bag. */
const GOGO_WALK = { a: [-22, -16.3], b: [-46, -16.3], speed: 0.75 }
/** Uncles playing morabaraba on a crate (east verge), one watching. */
const MORABARABA = { x: 14.6, z: 64.5 }
/** Uncles with their beers outside Khaya Bar. */
const BEER_UNCLES = [
  { char: 'criminal', x: -13.3, z: -52.6, face: [-13.9, -53.6] },
  { char: 'skaterM', x: -13.9, z: -53.6, face: [-13.3, -52.6], desktopOnly: true },
]
/** A street fight with a ring of people around it (open ground by Home). */
const FIGHT = { x: -22, z: -99.2 }
/** Hopscotch chalked on the ground by Home; one kid hops, one waits. */
const HOPSCOTCH = { x: -15.6, z: -91.6 }
/** A second game of tag by Home. */
const TAG_2 = { x: -25.5, z: -85, r: 1.5, speed: 2.7 }

/** Spots the city must keep free of houses / shacks (centre + half-size). */
export const LEVEL8_NPC_SPOTS = [
  { x: GOGO_CHAIRS.x, z: GOGO_CHAIRS.z, r: 2.2 },
  { x: 14.5, z: -4, r: 1.9 },
  { x: MORABARABA.x, z: MORABARABA.z, r: 2.4 },
]

const MIXER_NEAR = 65
const FAR_STEP = 0.25
const TALK_RADIUS = 3.2
const NOTICE_RADIUS = 4.5
/** Walk-clip frame (fraction of its length) where the feet pass together — a neutral stand. */
const HOLD_FRAME = 0.5

// ---------------------------------------------------------------------------
// Bent poses — legs bent at hip and knee on top of a still frame
// (signs verified on the Mixamo rigs: + hip swings the thigh forward).
// ---------------------------------------------------------------------------

const SEAT = { hip: 1.45, knee: -1.5, spine: 0.06, drop: 0.5, back: 0.18 }
const SQUAT = { hip: 2.0, knee: -2.4, spine: 0.35, drop: 0.78, back: 0.12 }

function boneMap(model) {
  const bones = {}
  model.traverse((o) => {
    if (o.isBone) {
      const k = canonicalBoneKey(o.name)
      if (!bones[k]) bones[k] = o
    }
  })
  return bones
}

function applyBentPose(model, P) {
  const bones = boneMap(model)
  const x = (k, a) => bones[k]?.rotateX(a)
  x('leftupleg', P.hip)
  x('rightupleg', P.hip)
  x('leftleg', P.knee)
  x('rightleg', P.knee)
  x('spine', P.spine)
  model.position.y -= P.drop
  model.position.z -= P.back // hips back over the seat / heels (model faces +Z)
  return bones
}

/** First bone whose canonical name matches one of the keys (e.g. 'head', 'spine2'). */
function findBone(bones, keys) {
  for (const k of keys) if (bones[k]) return bones[k]
  for (const [name, b] of Object.entries(bones)) {
    if (keys.some((k) => name.includes(k)) && !/end|top/.test(name)) return b
  }
  return null
}

/**
 * Attach a prop to a bone so it follows the animation, keeping it world-aligned and
 * world-sized at the moment of attaching. `worldOffset` is added to the bone's world position.
 */
function attachToBone(bone, mesh, worldOffset, yaw = 0) {
  bone.updateWorldMatrix(true, false)
  const wp = new THREE.Vector3()
  const wq = new THREE.Quaternion()
  const ws = new THREE.Vector3()
  bone.matrixWorld.decompose(wp, wq, ws)
  const target = wp.clone().add(worldOffset)
  bone.add(mesh)
  mesh.position.copy(bone.worldToLocal(target))
  // world-aligned, then turned to face the same way as the character
  mesh.quaternion.copy(wq).invert().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw))
  mesh.scale.setScalar(1 / Math.max(1e-6, ws.x))
}

function shawlTexture(colors) {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 64
  const ctx = c.getContext('2d')
  colors.forEach((col, i) => {
    ctx.fillStyle = col
    ctx.fillRect(0, (i * 64) / colors.length, 128, 64 / colors.length)
  })
  for (let x = 0; x < 128; x += 16) {
    ctx.fillStyle = 'rgba(255,255,255,0.25)'
    ctx.fillRect(x, 0, 3, 64)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Doek (headscarf), striped blanket shawl and (standing) long skirt for a granny. */
function dressGranny(model, palette, { skirt = true, doekScale = 1, yaw = 0 } = {}, textures = []) {
  const bones = boneMap(model)
  const head = findBone(bones, ['head'])
  const chest = findBone(bones, ['spine2', 'spine1', 'chest', 'spine'])
  const hips = findBone(bones, ['hips', 'pelvis'])
  const tex = shawlTexture(palette.shawl)
  textures.push(tex)
  const doekMat = new THREE.MeshStandardMaterial({ color: palette.doek, roughness: 0.8 })
  const shawlMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide })
  const skirtMat = new THREE.MeshStandardMaterial({ color: palette.skirt, roughness: 0.9, side: THREE.DoubleSide })
  if (head) {
    // size the doek from the real head: head bone sits at the base of the skull,
    // the top of the model is the top of the hair
    model.updateMatrixWorld(true)
    const top = new THREE.Box3().setFromObject(model).max.y
    const hp = new THREE.Vector3()
    head.getWorldPosition(hp)
    const headSize = Math.max(0.15, top - hp.y)
    const r = headSize * 0.56 * doekScale
    const doek = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), doekMat)
    doek.scale.set(r, r * 0.95, r * 1.08)
    const knot = new THREE.Mesh(new THREE.SphereGeometry(r * 0.32, 8, 6), doekMat)
    knot.position.set(0, r * 0.55, -r * 0.9)
    const g = new THREE.Group()
    g.add(doek, knot)
    attachToBone(head, g, new THREE.Vector3(0, headSize * 0.48, 0), yaw)
  }
  if (chest) {
    const shawl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.42, 14, 1, true), shawlMat)
    attachToBone(chest, shawl, new THREE.Vector3(0, 0.05, 0))
  }
  if (skirt && hips) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.33, 0.72, 14, 1, true), skirtMat)
    attachToBone(hips, s, new THREE.Vector3(0, -0.4, 0))
  }
}

/** Flat cap and a knitted cardigan for an uncle (sized from the real head like the doek). */
function dressUncle(model, palette, { yaw = 0 } = {}) {
  const bones = boneMap(model)
  const head = findBone(bones, ['head'])
  const chest = findBone(bones, ['spine2', 'spine1', 'chest', 'spine'])
  const capMat = new THREE.MeshStandardMaterial({ color: palette.cap, roughness: 0.85 })
  const knitMat = new THREE.MeshStandardMaterial({ color: palette.cardigan, roughness: 0.95, side: THREE.DoubleSide })
  if (head) {
    model.updateMatrixWorld(true)
    const top = new THREE.Box3().setFromObject(model).max.y
    const hp = new THREE.Vector3()
    head.getWorldPosition(hp)
    const headSize = Math.max(0.15, top - hp.y)
    const r = headSize * 0.54
    const cap = new THREE.Group()
    const crown = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), capMat)
    crown.scale.set(r * 1.02, r * 0.75, r * 1.1)
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.62, 0.025, 14, 1, false, -Math.PI / 2, Math.PI), capMat)
    brim.position.set(0, r * 0.12, r * 0.78)
    cap.add(crown, brim)
    attachToBone(head, cap, new THREE.Vector3(0, headSize * 0.62, 0), yaw)
  }
  if (chest) {
    const cardigan = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.24, 0.4, 14, 1, true), knitMat)
    attachToBone(chest, cardigan, new THREE.Vector3(0, 0.1, 0), yaw)
  }
}

/** Put a small prop (beer bottle, shopping bag) in the right hand. */
function holdInHand(model, prop, offset = new THREE.Vector3(0, -0.06, 0), yaw = 0) {
  const hand = findBone(boneMap(model), ['righthand', 'handr', 'rhand'])
  if (hand) attachToBone(hand, prop, offset, yaw)
}

/** Chalk hopscotch grid on a transparent background (numbered 1–8 squares). */
function hopscotchTexture() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 448
  const ctx = c.getContext('2d')
  ctx.clearRect(0, 0, 128, 448)
  ctx.strokeStyle = 'rgba(245,245,240,0.9)'
  ctx.fillStyle = 'rgba(245,245,240,0.9)'
  ctx.lineWidth = 5
  ctx.font = 'bold 30px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  // rows from the bottom: single, double, single, double, single, half-circle
  const rows = [[1], [2, 3], [4], [5, 6], [7], [8]]

  rows.forEach((row, i) => {
    const y = 448 - (i + 1) * 64 - 16
    row.forEach((num, k) => {
      const w = row.length === 2 ? 56 : 64
      const x = row.length === 2 ? 8 + k * 56 : 32
      ctx.strokeRect(x, y, w, 64)
      ctx.fillText(String(num), x + w / 2, y + 32)

    })
  })
  ctx.beginPath()
  ctx.arc(64, 32, 30, Math.PI, 0)
  ctx.stroke()
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Morabaraba board: three nested squares joined at the midpoints, with stones. */
function morabarabaTexture() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#b48a5a'
  ctx.fillRect(0, 0, 128, 128)
  ctx.strokeStyle = '#2a1a0e'
  ctx.lineWidth = 3
  for (const m of [12, 34, 56]) ctx.strokeRect(m, m, 128 - 2 * m, 128 - 2 * m)
  ctx.beginPath()
  for (const [a, b, c2, d] of [[64, 12, 64, 56], [64, 72, 64, 116], [12, 64, 56, 64], [72, 64, 116, 64]]) {
    ctx.moveTo(a, b)
    ctx.lineTo(c2, d)
  }
  ctx.stroke()
  const stones = [[12, 12, '#f2efe6'], [64, 34, '#1a1a1a'], [94, 94, '#f2efe6'], [34, 64, '#1a1a1a'], [116, 64, '#f2efe6'], [56, 56, '#1a1a1a']]
  for (const [x, y, col] of stones) {
    ctx.fillStyle = col
    ctx.beginPath()
    ctx.arc(x, y, 6, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/** Two white dice with black pips (one shared texture). */
function diceTexture() {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 64
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#f4f1ea'
  ctx.fillRect(0, 0, 64, 64)
  ctx.fillStyle = '#151515'
  for (const [px, py] of [[16, 16], [48, 48], [32, 32], [48, 16], [16, 48]]) {
    ctx.beginPath()
    ctx.arc(px, py, 6, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function smokeTexture() {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 64
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30)
  g.addColorStop(0, 'rgba(210,205,200,0.9)')
  g.addColorStop(1, 'rgba(210,205,200,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

/**
 * @param {THREE.Object3D} parent
 * @param {{ mobileMode?: boolean }} [opts]
 */
export function createLevel8Crowd(parent, { mobileMode = false } = {}) {
  const group = new THREE.Group()
  group.name = 'level8-crowd'
  parent.add(group)
  const lib = createLibrary(mobileMode)
  const trolleyMats = createTrolleyMaterials()
  const textures = []
  let cancelled = false
  let clock = 0
  const player = { x: 0, z: 0 }
  /** @type {any[]} */
  const actors = []

  const included = (spec) => !(mobileMode && spec.desktopOnly)

  /** Spawn an actor with a placeholder; stream the real character + clips in. */
  const addActor = (spec, x, z, yaw, clipNames, extra = {}) => {
    const holder = new THREE.Group()
    const slot = new THREE.Group()
    holder.add(slot)
    slot.add(makePlaceholder(spec.char === 'kid' || spec.char === 'teen'))
    holder.position.set(x, 0, z)
    holder.rotation.y = yaw
    group.add(holder)
    const actor = {
      holder,
      slot,
      model: null,
      mixer: null,
      actions: {},
      current: '',
      x,
      z,
      yaw,
      baseYaw: yaw,
      lines: spec.lines ?? 'adult',
      char: spec.char,
      barkAt: 4 + Math.random() * 14,
      farT: Math.random() * FAR_STEP,
      talkT: 0,
      ...extra,
    }
    actors.push(actor)
    void (async () => {
      const tpl = await lib.template(spec.char)
      if (!tpl || cancelled) return
      // load every clip in parallel; one slow or unmappable clip must not block the rest
      const clips = {}
      const names = [...new Set(clipNames)]
      const got = await Promise.all(names.map((name) => lib.clipFor(tpl, name)))
      names.forEach((name, i) => {
        if (got[i]) clips[name] = got[i]
      })
      if (cancelled || Object.keys(clips).length === 0) return // keep placeholder rather than T-pose
      const model = skeletonClone(tpl.model)
      const mixer = new THREE.AnimationMixer(model)
      for (const [name, clip] of Object.entries(clips)) actor.actions[name] = mixer.clipAction(clip)
      while (slot.children.length) {
        const old = slot.children[0]
        slot.remove(old)
        disposeObject3D(old)
      }
      slot.add(model)
      actor.model = model
      actor.mixer = mixer
      const first = actor.want ?? names.find((n) => actor.actions[n])
      play(actor, first, actor.wantScale ?? 1, 0)
      actor.mixer.update(Math.random() * 2) // desync identical clips
      actor.onReady?.(actor)
    })()
    return actor
  }

  const play = (a, name, timeScale = 1, fade = 0.25) => {
    a.want = name
    a.wantScale = timeScale
    const next = a.actions[name] ?? a.actions[Object.keys(a.actions)[0]]
    if (!next) return
    next.timeScale = timeScale
    next.paused = false
    if (a.current === next) return
    next.enabled = true
    next.setEffectiveWeight(1)
    next.reset().play()
    if (a.current && fade > 0) a.current.crossFadeTo(next, fade, false)
    else if (a.current) a.current.stop()
    a.current = next
  }

  /** Stand still: Kenney rigs idle; Mixamo rigs hold the walk's feet-together frame. */
  const holdStill = (a) => {
    if (a.actions.idle) {
      play(a, 'idle', 1)
      return
    }
    const w = a.actions.walk
    if (!w) return
    if (a.current !== w) play(a, 'walk', 1, 0.2)
    w.paused = true
    w.time = w.getClip().duration * HOLD_FRAME
  }

  /** Pick walk / run / stand from speed (m/s) so feet never slide. */
  const setGait = (a, speed) => {
    if (speed < 0.12) {
      holdStill(a)
      return
    }
    if (a.actions.walk) a.actions.walk.paused = false
    if (speed < 2.0 && a.actions.walk) play(a, 'walk', Math.max(0.35, speed / 1.25))
    else play(a, 'run', Math.max(0.4, speed / 3.4))
  }

  const turnToward = (a, target, dt, rate = 3.2) => {
    let d = target - a.yaw
    while (d > Math.PI) d -= Math.PI * 2
    while (d < -Math.PI) d += Math.PI * 2
    const step = Math.sign(d) * Math.min(Math.abs(d), rate * dt)
    a.yaw += step
    return Math.abs(d) < 0.05
  }

  const yawTo = (a, x, z) => Math.atan2(x - a.x, z - a.z)

  // --- patrols (walkers, joggers, vendors, the stumbler) --------------------
  for (const p of PATROLS) {
    if (!included(p)) continue
    const yaw = Math.atan2(p.b[0] - p.a[0], p.b[1] - p.a[1])
    const t0 = Math.random()
    const a = addActor(
      p,
      p.a[0] + (p.b[0] - p.a[0]) * t0,
      p.a[1] + (p.b[1] - p.a[1]) * t0,
      yaw,
      [p.clip, 'walk', ...(p.fallback ?? [])],
      { kind: 'patrol', spec: p, t: t0, dir: 1, mode: 'move', modeT: 0, phase: Math.random() * 10 }
    )
    a.moveScale = p.animScale ?? p.speed / 1.3
    a.want = p.clip
    a.wantScale = a.moveScale
    if (p.trolley) a.holder.add(makeTrolley(p.trolley, trolleyMats))
  }

  // --- standers / customers / braai / gaatjies ------------------------------
  const addStander = (s, extra = {}) => {
    const yaw = s.face ? Math.atan2(s.face[0] - s.x, s.face[1] - s.z) : s.yaw
    return addActor(s, s.x, s.z, yaw, ['idle'], {
      kind: 'stand',
      lookT: 2 + Math.random() * 5,
      lookTo: yaw,
      ...extra,
    })
  }
  for (const s of STANDERS) if (included(s)) addStander(s)
  for (const g of GAATJIES) if (included(g)) addStander({ ...g, lines: 'gaatjie' })

  // --- sitters (tavern chairs) ------------------------------------------------
  const sitDown = (P) => (a) => {
    holdStill(a)
    a.mixer.update(0)
    a.bones = applyBentPose(a.model, P)
    a.frozen = true
  }
  for (const s of SITTERS) {
    if (!included(s)) continue
    addActor(s, s.x, s.z, s.yaw, ['walk'], { kind: 'sit', lines: 'braai', onReady: sitDown(SEAT) })
  }

  // --- shadow boxer ----------------------------------------------------------
  addActor(BOXER, BOXER.x, BOXER.z, BOXER.yaw, ['jab'], { kind: 'still', lines: 'boxer' })

  // --- street soccer ---------------------------------------------------------
  const ballMat = new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.6 })
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 1), ballMat)
  ball.castShadow = true
  const field = SOCCER
  const soccer = { x: (field.minX + field.maxX) / 2, z: (field.minZ + field.maxZ) / 2, vx: 0, vz: 0 }
  ball.position.set(soccer.x, 0.11, soccer.z)
  group.add(ball)
  for (let i = 0; i < field.kids; i++) {
    const x = field.minX + 2 + i * 3.5
    const z = field.minZ + 2 + (i % 2) * 5
    addActor({ char: 'kid', lines: 'kid' }, x, z, 0, ['run', 'walk'], {
      kind: 'soccer',
      kickCd: 0,
      offset: new THREE.Vector2(Math.cos(i * 2.1) * 0.9, Math.sin(i * 2.1) * 0.9),
      speed: 0,
    })
  }

  // --- skipping rope ---------------------------------------------------------
  const ropePivot = new THREE.Group()
  ropePivot.position.set(ROPE.x, 1.0, ROPE.z)
  const ropeLen = ROPE.span - 0.6
  const ropePts = []
  for (let i = 0; i <= 16; i++) {
    const s = i / 16
    ropePts.push(new THREE.Vector3(0, -0.92 * Math.sin(Math.PI * s), -ropeLen / 2 + s * ropeLen))
  }
  const rope = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ropePts), 24, 0.012, 4, false),
    new THREE.MeshStandardMaterial({ color: 0xe5303a, roughness: 0.6 })
  )
  ropePivot.add(rope)
  group.add(ropePivot)
  addActor({ char: 'skaterF', lines: 'kid' }, ROPE.x, ROPE.z - ROPE.span / 2, 0, ['idle'], { kind: 'still' })
  addActor({ char: 'cyborgF', lines: 'kid' }, ROPE.x, ROPE.z + ROPE.span / 2, Math.PI, ['idle'], { kind: 'still' })
  addActor({ char: 'teen', lines: 'kid' }, ROPE.x, ROPE.z, Math.PI / 2, ['idle'], { kind: 'still', hop: true })
  let ropeAngle = 0

  // --- tag ------------------------------------------------------------------
  for (let i = 0; i < 2; i++) {
    addActor({ char: 'kid', lines: 'kid' }, TAG.x, TAG.z, 0, ['run'], {
      kind: 'circle',
      angle: i * 1.4,
      want: 'run',
      wantScale: 0.85,
    })
  }

  // --- dice game on the corner ------------------------------------------------
  const D = LEVEL8_DICE_SPOT
  const diceTex = diceTexture()
  textures.push(diceTex)
  const diceMat = new THREE.MeshStandardMaterial({ map: diceTex, roughness: 0.4 })
  const dice = [0, 1].map(() => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), diceMat)
    m.castShadow = true
    m.position.set(D.x, 0.065, D.z)
    group.add(m)
    return { mesh: m, from: new THREE.Vector3(), to: new THREE.Vector3(), t: 1, spin: new THREE.Vector3() }
  })
  {
    // flattened cardboard "table", banknotes, a bottle; an imbawula (brazier) to one side
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.02, 0.7),
      new THREE.MeshStandardMaterial({ color: 0xa47a4a, roughness: 0.95 })
    )
    board.position.set(D.x, 0.04, D.z)
    board.rotation.y = 0.3
    group.add(board)
    const noteMats = [0x3d8a4a, 0x2f5fa8, 0xb8473a].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }))
    for (let i = 0; i < 6; i++) {
      const n = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.004, 0.07), noteMats[i % 3])
      const a = Math.random() * Math.PI * 2
      n.position.set(D.x + Math.cos(a) * (0.25 + Math.random() * 0.2), 0.055, D.z + Math.sin(a) * (0.2 + Math.random() * 0.15))
      n.rotation.y = Math.random() * 3
      group.add(n)
    }
    const bottle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.04, 0.26, 8),
      new THREE.MeshStandardMaterial({ color: 0x4a2a10, roughness: 0.2 })
    )
    bottle.position.set(D.x + 0.55, 0.13, D.z - 0.5)
    group.add(bottle)
    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.26, 0.6, 12, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x5a3a2a, roughness: 0.7, metalness: 0.4, side: THREE.DoubleSide })
    )
    drum.position.set(D.x - 1.6, 0.42, D.z - 1.1)
    const coals = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.25, 0.05, 12),
      new THREE.MeshStandardMaterial({ color: 0x2a0d05, emissive: 0xff5a1a, emissiveIntensity: 1.1 })
    )
    coals.position.set(D.x - 1.6, 0.68, D.z - 1.1)
    for (let i = 0; i < 3; i++) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.04), new THREE.MeshStandardMaterial({ color: 0x2b2b2b }))
      const a = (i / 3) * Math.PI * 2
      leg.position.set(D.x - 1.6 + Math.cos(a) * 0.2, 0.07, D.z - 1.1 + Math.sin(a) * 0.2)
      group.add(leg)
    }
    group.add(drum, coals)
  }
  // three players crouched round the board, the first one throws
  const players = [
    { char: 'micheale', ang: 3.6 },
    { char: 'lady', ang: 5.6, desktopOnly: true },
    { char: 'micheale', ang: 1.3 },
  ]
  const squatters = []
  players.forEach((p, i) => {
    if (!included(p)) return
    const x = D.x + Math.cos(p.ang) * 0.75
    const z = D.z + Math.sin(p.ang) * 0.75
    const a = addActor({ char: p.char, lines: 'gamble' }, x, z, Math.atan2(D.x - x, D.z - z), ['walk'], {
      kind: 'squat',
      thrower: i === 0,
      phase: Math.random() * 6,
      onReady: (act) => {
        sitDown(SQUAT)(act)
        act.spine = findBone(act.bones, ['spine'])
        act.spineBase = act.spine?.quaternion.clone()
      },
    })
    squatters.push(a)
  })
  for (const [i, w] of [
    { char: 'criminal', ang: 2.4 },
    { char: 'skaterM', ang: 0.2, desktopOnly: true },
  ].entries()) {
    if (!included(w)) continue
    const x = D.x + Math.cos(w.ang) * 1.75
    const z = D.z + Math.sin(w.ang) * 1.75
    addStander({ char: w.char, x, z, face: [D.x, D.z], lines: 'gamble' }, { watch: true, phase: i })
  }
  let throwT = 2 + Math.random() * 2
  let diceLanded = true
  /** A line someone shouts when the dice land; pollBark hands it out first. */
  let pendingShout = null

  const throwDice = () => {
    const thrower = squatters.find((s) => s.thrower) ?? squatters[0]
    const fx = thrower ? thrower.x + Math.sin(thrower.yaw) * 0.3 : D.x
    const fz = thrower ? thrower.z + Math.cos(thrower.yaw) * 0.3 : D.z
    for (const d of dice) {
      d.from.set(fx, 0.45, fz)
      d.to.set(D.x + (Math.random() - 0.5) * 0.45, 0.075, D.z + (Math.random() - 0.5) * 0.35)
      d.t = 0
      d.spin.set(8 + Math.random() * 10, 6 + Math.random() * 8, 5 + Math.random() * 6)
    }
    if (thrower) thrower.throwT = 0.6
    diceLanded = false
  }

  const updateDice = (dt) => {
    throwT -= dt
    if (throwT <= 0) {
      throwT = 3.5 + Math.random() * 2.5
      throwDice()
    }
    for (const d of dice) {
      if (d.t >= 1) continue
      d.t = Math.min(1, d.t + dt / 0.55)
      const t = d.t
      d.mesh.position.lerpVectors(d.from, d.to, t)
      d.mesh.position.y += Math.sin(Math.PI * t) * 0.3 + Math.abs(Math.sin(Math.PI * 3 * t)) * 0.05 * (1 - t)
      if (t < 1) {
        d.mesh.rotation.x += d.spin.x * dt
        d.mesh.rotation.y += d.spin.y * dt
        d.mesh.rotation.z += d.spin.z * dt
      } else {
        // settle flat on a face
        const q = Math.PI / 2
        d.mesh.rotation.set(Math.round(d.mesh.rotation.x / q) * q, d.mesh.rotation.y, Math.round(d.mesh.rotation.z / q) * q)
      }
    }
    if (!diceLanded && dice.every((d) => d.t >= 1)) {
      diceLanded = true
      if (Math.random() < 0.6) pendingShout = LINES.gamble[(Math.random() * LINES.gamble.length) | 0]
    }
  }

  // --- grannies gossiping -----------------------------------------------------
  const grannyPalettes = [
    { doek: 0xc62f3b, shawl: ['#7a1f2b', '#d9a441', '#1e4f7a', '#d9a441'], skirt: 0x2c3f6b },
    { doek: 0x2a6b9e, shawl: ['#355e3b', '#e3c26b', '#8a2f2f', '#e3c26b'], skirt: 0x5a2d4a },
  ]
  const grannies = GOSSIP.map((g, i) => {
    const other = GOSSIP[1 - i]
    const yaw = Math.atan2(other.x - g.x, other.z - g.z) + (i ? -0.5 : 0.5) // side by side, half-turned in
    return addActor({ char: g.char, lines: 'granny' }, g.x, g.z, yaw, ['idle'], {
      kind: 'gossip',
      partner: null,
      talking: i === 0,
      swapT: 2.5 + Math.random() * 2,
      onReady: (a) => {
        dressGranny(a.model, grannyPalettes[i], { skirt: true, yaw: a.yaw }, textures)
        const bones = boneMap(a.model)
        a.head = findBone(bones, ['head'])
        a.spine = findBone(bones, ['spine2', 'spine1', 'spine'])
      },
    })
  })
  if (grannies.length === 2) {
    grannies[0].partner = grannies[1]
    grannies[1].partner = grannies[0]
  }

  // --- Gogo's vetkoek stall ---------------------------------------------------
  {
    const S = LEVEL8_STALL_SPOT
    const stall = new THREE.Group()
    const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra })
    const table = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.75), mat(0xe9e5dc))
    table.position.set(0, 0.76, 0.35)
    stall.add(table)
    for (const [lx, lz] of [[-0.7, 0.05], [0.7, 0.05], [-0.7, 0.65], [0.7, 0.65]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.76, 0.04), mat(0x777b7e, { metalness: 0.5 }))
      leg.position.set(lx, 0.38, lz)
      stall.add(leg)
    }
    // basins of vetkoek, bananas, chip packets, a cooler box
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.1, 14), mat(0x2f6fb5))
    basin.position.set(-0.4, 0.84, 0.35)
    stall.add(basin)
    for (let i = 0; i < 8; i++) {
      const v = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), mat(0xb7782f))
      v.scale.set(1, 0.7, 1)
      v.position.set(-0.4 + (Math.random() - 0.5) * 0.3, 0.9 + Math.random() * 0.03, 0.35 + (Math.random() - 0.5) * 0.25)
      stall.add(v)
    }
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.16, 3, 6), mat(0xf2d035))
      b.rotation.z = Math.PI / 2
      b.position.set(0.15 + i * 0.06, 0.82, 0.3 + i * 0.05)
      stall.add(b)
    }
    for (let i = 0; i < 4; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.17, 0.04), mat([0xd62e2e, 0x2e7dd6, 0xf2c230, 0x2aa84a][i]))
      p.position.set(0.5, 0.87, 0.15 + i * 0.13)
      p.rotation.x = -0.4
      stall.add(p)
    }
    const cooler = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.35), mat(0x2f6fb5))
    cooler.position.set(0.9, 0.18, -0.2)
    stall.add(cooler)
    // striped umbrella
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.2, 6), mat(0xcfd3d6, { metalness: 0.5 }))
    pole.position.set(0.75, 1.1, -0.05)
    const canopyTex = shawlTexture(['#e2302f', '#f4efe2', '#e2302f', '#f4efe2', '#e2302f', '#f4efe2'])
    canopyTex.rotation = Math.PI / 2
    textures.push(canopyTex)
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(1.2, 0.45, 12, 1, true),
      new THREE.MeshStandardMaterial({ map: canopyTex, roughness: 0.8, side: THREE.DoubleSide })
    )
    canopy.position.set(0.75, 2.25, -0.05)
    stall.add(pole, canopy)
    // gogo's crate seat
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.42, 0.35), mat(0xc8561e))
    crate.position.set(-0.1, 0.21, -0.45)
    stall.add(crate)
    stall.position.set(S.x, 0, S.z)
    stall.rotation.y = S.ry
    stall.traverse((o) => {
      if (o.isMesh) o.castShadow = true
    })
    group.add(stall)
    // gogo sits on the crate facing her customers (stall-local +Z)
    const c = Math.cos(S.ry)
    const s = Math.sin(S.ry)
    const gx = S.x + -0.1 * c + -0.45 * s
    const gz = S.z - -0.1 * s + -0.45 * c
    addActor({ char: 'lady', lines: 'gogo' }, gx, gz, S.ry, ['walk'], {
      kind: 'sit',
      onReady: (a) => {
        sitDown({ ...SEAT, drop: 0.52, back: 0.12 })(a)
        dressGranny(a.model, { doek: 0x7a2f8a, shawl: ['#1f6b4a', '#e8c35a', '#a8332b', '#e8c35a'], skirt: 0x333 }, { skirt: false, doekScale: 1.05, yaw: a.yaw }, textures)
      },
    })
  }

  // --- dancers on the tavern stoep -------------------------------------------
  for (const d of DANCERS) {
    if (!included(d)) continue
    const a = addStander({ char: d.char, x: d.x, z: d.z, yaw: Math.PI, lines: 'dancer' }, { kind: 'dance', phase: d.phase })
    a.holder.position.y = 0.2
  }

  // --- kid rolling a tyre with a stick ---------------------------------------
  {
    const p = { ...TYRE_KID, char: 'kid', clip: 'run', lines: 'kid' }
    const yaw = Math.atan2(p.b[0] - p.a[0], p.b[1] - p.a[1])
    const a = addActor(p, p.a[0], p.a[1], yaw, ['run', 'walk'], {
      kind: 'patrol',
      spec: { ...p, animScale: 0.75 },
      t: Math.random(),
      dir: 1,
      mode: 'move',
      modeT: 0,
      phase: 0,
    })
    a.moveScale = 0.75
    const tyrePivot = new THREE.Group()
    tyrePivot.position.set(0.1, 0.32, 0.95)
    const tyre = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.085, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.95 })
    )
    tyre.rotation.y = Math.PI / 2
    tyrePivot.add(tyre)
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.95, 5),
      new THREE.MeshStandardMaterial({ color: 0x7a6248, roughness: 0.9 })
    )
    stick.position.set(0.15, 0.55, 0.6)
    stick.rotation.x = 1.05
    a.holder.add(tyrePivot, stick)
    a.tyre = tyrePivot
  }

  // --- smoke from the braais and the imbawula ---------------------------------
  const smokeTex = smokeTexture()
  textures.push(smokeTex)
  const smokeSources = [
    new THREE.Vector3(27.8, 1.0, 49.3), // Ekasi Tavern braai drum
    new THREE.Vector3(-15.8, 1.15, -43.4), // Khaya Bar braai stand
    new THREE.Vector3(D.x - 1.6, 0.75, D.z - 1.1), // imbawula at the dice game
  ]
  const puffs = []
  for (const src of smokeSources) {
    for (let i = 0; i < 12; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 })
      )
      sp.position.copy(src)
      group.add(sp)
      puffs.push({ sp, src, age: Math.random() * 3, life: 2.6 + Math.random() * 1.2, drift: Math.random() * 6 })
    }
  }
  const updateSmoke = (dt) => {
    for (const p of puffs) {
      p.age += dt
      if (p.age >= p.life) {
        p.age = 0
        p.drift = Math.random() * 6
      }
      const k = p.age / p.life
      p.sp.position.set(
        p.src.x + Math.sin(p.drift + k * 2) * 0.25 + k * 0.6,
        p.src.y + k * 2.4,
        p.src.z + Math.cos(p.drift + k * 1.5) * 0.25 + k * 0.3
      )
      const s = 0.35 + k * 1.3
      p.sp.scale.set(s, s, s)
      p.sp.material.opacity = 0.42 * Math.sin(Math.PI * k)
    }
  }

  // --- more everyday kasi life ---------------------------------------------
  const propMat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra })
  const beerBottle = () => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.24, 8), propMat(0x4a2a10, { roughness: 0.2 }))
    return b
  }
  const uncleLook = [
    { cap: 0x2b2b2b, cardigan: 0x7a5a3a },
    { cap: 0x6b5a45, cardigan: 0x3d4a5c },
    { cap: 0x1f3a2a, cardigan: 0x8a3b2b },
  ]
  const gogoLook = [
    { doek: 0xd38b1f, shawl: ['#5a2d7a', '#e0b84a', '#2e6b4a', '#e0b84a'], skirt: 0x6b2f2f },
    { doek: 0x1f7a5a, shawl: ['#9e2b2b', '#e8d08a', '#2b4a7a', '#e8d08a'], skirt: 0x2b3b55 },
    { doek: 0xb0235a, shawl: ['#1e4f7a', '#e3c26b', '#7a1f2b', '#e3c26b'], skirt: 0x3d2b1f },
  ]

  /** Two gogos gossiping (same behaviour as the first pair). */
  const gossipPair = (pair, looks) => {
    const made = pair.map((g, i) => {
      const other = pair[1 - i]
      const yaw = Math.atan2(other.x - g.x, other.z - g.z) + (i ? -0.5 : 0.5)
      return addActor({ char: g.char, lines: 'granny' }, g.x, g.z, yaw, ['idle'], {
        kind: 'gossip',
        talking: i === 0,
        swapT: 2.5 + Math.random() * 2,
        onReady: (a) => {
          dressGranny(a.model, looks[i], { skirt: true, yaw: a.yaw }, textures)
          const bones = boneMap(a.model)
          a.head = findBone(bones, ['head'])
          a.spine = findBone(bones, ['spine2', 'spine1', 'spine'])
        },
      })
    })
    made[0].partner = made[1]
    made[1].partner = made[0]
  }
  gossipPair(GOSSIP_2, [gogoLook[0], gogoLook[1]])

  // gogos on plastic chairs outside a house, half-turned to each other
  {
    const G = GOGO_CHAIRS
    const chairMat = propMat(0xe9e6de, { roughness: 0.55 })
    ;[-0.6, 0.6].forEach((side, i) => {
      const yaw = G.yaw + (i ? 0.4 : -0.4)
      const x = G.x + Math.cos(G.yaw) * side
      const z = G.z - Math.sin(G.yaw) * side
      const chair = new THREE.Group()
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.44), chairMat)
      seat.position.y = 0.44
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.04), chairMat)
      back.position.set(0, 0.66, -0.21)
      chair.add(seat, back)
      for (const [lx, lz] of [[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 0.04), chairMat)
        leg.position.set(lx, 0.22, lz)
        chair.add(leg)
      }
      chair.position.set(x, 0, z)
      chair.rotation.y = yaw
      group.add(chair)
      if (!included({ desktopOnly: i === 1 })) return
      addActor({ char: i ? 'micheale' : 'lady', lines: 'granny' }, x, z, yaw, ['walk'], {
        kind: 'sit',
        onReady: (a) => {
          sitDown(SEAT)(a)
          dressGranny(a.model, gogoLook[2 - i], { skirt: false, doekScale: 1.05, yaw: a.yaw }, textures)
        },
      })
    })
  }

  // a gogo walking home with her shopping bag
  {
    const p = { ...GOGO_WALK, char: 'granny1', clip: 'walk', lines: 'granny', animScale: 0.6 }
    const yaw = Math.atan2(p.b[0] - p.a[0], p.b[1] - p.a[1])
    const a = addActor(p, p.a[0], p.a[1], yaw, ['walk', 'idle'], {
      kind: 'patrol',
      spec: p,
      t: Math.random(),
      dir: 1,
      mode: 'move',
      modeT: 0,
      phase: 0,
      onReady: (act) => {
        dressGranny(act.model, gogoLook[2], { skirt: true, yaw: act.yaw }, textures)
        const bag = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), propMat(0xf2f0ea, { roughness: 0.4 }))
        bag.scale.set(1, 1.2, 0.7)
        holdInHand(act.model, bag, new THREE.Vector3(0, -0.2, 0), act.yaw)
      },
    })
    a.moveScale = 0.6
  }

  // uncles playing morabaraba on a crate, one standing over them with a beer
  {
    const M = MORABARABA
    const boardTex = morabarabaTexture()
    textures.push(boardTex)
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.45), propMat(0x2f6fb5))
    crate.position.set(M.x, 0.21, M.z)
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.5), new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.8 }))
    board.position.set(M.x, 0.43, M.z)
    group.add(crate, board)
    ;[[0, -0.75, 0], [1, 0.75, Math.PI]].forEach(([i, dz, yaw]) => {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.4, 0.35), propMat(0xc8561e))
      seat.position.set(M.x, 0.2, M.z + dz)
      group.add(seat)
      addActor({ char: i ? 'criminal' : 'skaterM', lines: 'adult' }, M.x, M.z + dz, yaw, ['walk'], {
        kind: 'sit',
        onReady: (a) => {
          sitDown({ ...SEAT, drop: 0.52, back: 0.1 })(a)
          dressUncle(a.model, uncleLook[i], { yaw: a.yaw })
        },
      })
    })
    if (included({ desktopOnly: true })) {
      addStander(
        { char: 'skaterM', x: M.x + 1.15, z: M.z + 0.2, face: [M.x, M.z], lines: 'adult' },
        {
          watch: true,
          onReady: (a) => {
            dressUncle(a.model, uncleLook[2], { yaw: a.yaw })
            holdInHand(a.model, beerBottle(), new THREE.Vector3(0, -0.08, 0), a.yaw)
          },
        }
      )
    }
  }

  // uncles with their beers outside Khaya Bar
  BEER_UNCLES.forEach((u, i) => {
    if (!included(u)) return
    addStander(
      { ...u, lines: 'adult' },
      {
        watch: true,
        onReady: (a) => {
          dressUncle(a.model, uncleLook[i], { yaw: a.yaw })
          holdInHand(a.model, beerBottle(), new THREE.Vector3(0, -0.08, 0), a.yaw)
        },
      }
    )
  })

  // a street fight: two men squaring off, a ring of people cheering
  const fight = { ang: 0, rad: 0.7, t: 0, turn: 0.4 }
  ;['criminal', 'skaterM'].forEach((char, side) => {
    addActor({ char, lines: 'boxer' }, FIGHT.x, FIGHT.z, 0, ['jab'], { kind: 'fight', side, wantScale: 1.15 })
  })
  ;[
    { char: 'skaterF', ang: 0.3 },
    { char: 'cyborgF', ang: 1.5 },
    { char: 'granny2', ang: 2.6, gogo: true },
    { char: 'skaterM', ang: 3.7, desktopOnly: true },
    { char: 'criminal', ang: 4.9, desktopOnly: true },
  ].forEach((s, i) => {
    if (!included(s)) return
    const x = FIGHT.x + Math.cos(s.ang) * 2.3
    const z = FIGHT.z + Math.sin(s.ang) * 2.3
    addActor({ char: s.char, lines: 'adult' }, x, z, Math.atan2(FIGHT.x - x, FIGHT.z - z), ['idle'], {
      kind: 'cheer',
      phase: i * 1.7,
      onReady: s.gogo ? (a) => dressGranny(a.model, gogoLook[1], { skirt: true, yaw: a.yaw }, textures) : undefined,
    })
  })

  // hopscotch: a chalk grid, one kid hopping up and back, one waiting her turn
  {
    const H = HOPSCOTCH
    const hopTex = hopscotchTexture()
    textures.push(hopTex)
    const grid = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 3.15),
      new THREE.MeshStandardMaterial({ map: hopTex, transparent: true, depthWrite: false, roughness: 0.9 })
    )
    grid.rotation.x = -Math.PI / 2
    grid.rotation.z = -Math.PI / 2 // grid runs along +x
    grid.position.set(H.x, 0.03, H.z)
    group.add(grid)
    addActor({ char: 'kid', lines: 'kid' }, H.x - 1.5, H.z, Math.PI / 2, ['walk'], {
      kind: 'hopscotch',
      step: 0,
      dir: 1,
      hopT: 0,
      restT: 1,
      onReady: (a) => holdStill(a),
    })
    addActor({ char: 'kid', lines: 'kid' }, H.x - 2.3, H.z + 0.7, Math.PI / 2 + 0.6, ['walk'], {
      kind: 'still',
      onReady: (a) => {
        holdStill(a)
        a.mixer.update(0)
        a.frozen = true
      },
    })
  }

  // a second game of tag
  for (let i = 0; i < 2; i++) {
    addActor({ char: 'kid', lines: 'kid' }, TAG_2.x, TAG_2.z, 0, ['run'], {
      kind: 'circle',
      cx: TAG_2.x,
      cz: TAG_2.z,
      r: TAG_2.r,
      spd: TAG_2.speed,
      angle: i * 1.6,
      want: 'run',
      wantScale: 0.8,
    })
  }

  /** Fighters circle each other, lunging in and out. */
  const updateFightState = (dt) => {
    fight.t += dt
    if (Math.random() < dt * 0.4) fight.turn = (Math.random() - 0.5) * 1.2
    fight.ang += fight.turn * dt
    fight.rad = 0.62 + Math.sin(fight.t * 1.9) * 0.14
  }

  // ---------------------------------------------------------------------------

  const updatePatrol = (a, dt) => {
    const p = a.spec
    const ax = p.a[0]
    const az = p.a[1]
    const bx = p.b[0]
    const bz = p.b[1]
    const len = Math.hypot(bx - ax, bz - az)
    const heading = Math.atan2((bx - ax) * a.dir, (bz - az) * a.dir)
    const canStand = Boolean(a.actions.walk || a.actions.idle)
    if (a.talkT > 0) {
      // stop and face the player while they talk
      holdStill(a)
      turnToward(a, yawTo(a, player.x, player.z), dt, 3)
    } else if (a.mode === 'pause') {
      a.modeT -= dt
      if (a.modeT <= 0) a.mode = 'turn'
    } else if (a.mode === 'turn') {
      if (a.actions.walk) play(a, 'walk', 0.45)
      if (turnToward(a, heading, dt, 2.4)) {
        a.mode = 'move'
        play(a, p.clip, a.moveScale)
      }
    } else {
      play(a, p.clip, a.moveScale)
      a.t += (a.dir * p.speed * dt) / len
      if (a.t >= 1 || a.t <= 0) {
        a.t = Math.max(0, Math.min(1, a.t))
        a.dir *= -1
        // stand for a moment at the end of the route, then turn round
        if (canStand && p.pause !== false) {
          a.mode = 'pause'
          a.modeT = 1.2 + Math.random() * 2.5
          holdStill(a)
        } else a.mode = 'turn'
      }
      turnToward(a, heading, dt, 4)
      if (a.tyre) a.tyre.rotation.x += (p.speed * dt) / 0.3
    }
    a.x = ax + (bx - ax) * a.t
    a.z = az + (bz - az) * a.t
    if (p.sway) {
      // stumbling: drift side to side and wobble
      a.phase += dt
      const side = Math.sin(a.phase * 1.3) * p.sway
      a.x += Math.cos(heading) * side
      a.z -= Math.sin(heading) * side
      a.holder.rotation.z = Math.sin(a.phase * 2.1) * 0.05
    }
  }

  const updateStand = (a, dt) => {
    const dPlayer = Math.hypot(player.x - a.x, player.z - a.z)
    if (a.talkT > 0 || (dPlayer < NOTICE_RADIUS && !a.watch)) {
      // notice the player and look at them
      turnToward(a, yawTo(a, player.x, player.z), dt, 2.2)
      return
    }
    a.lookT -= dt
    if (a.lookT <= 0) {
      a.lookT = 3 + Math.random() * 6
      a.lookTo = a.baseYaw + (Math.random() - 0.5) * 0.9
    }
    turnToward(a, a.lookTo, dt, 0.8)
  }

  const updateDance = (a, dt) => {
    const beat = clock * (TAVERN_BPM / 60) * Math.PI + a.phase
    a.holder.position.y = 0.2 + Math.abs(Math.sin(beat)) * 0.07
    a.holder.rotation.z = Math.sin(beat / 2) * 0.08
    if (a.talkT > 0) turnToward(a, yawTo(a, player.x, player.z), dt, 2)
    else a.yaw = a.baseYaw + Math.sin(beat / 4) * 0.45
  }

  const updateSoccer = (dt) => {
    soccer.x += soccer.vx * dt
    soccer.z += soccer.vz * dt
    const k = Math.exp(-1.4 * dt)
    soccer.vx *= k
    soccer.vz *= k
    if (soccer.x < field.minX || soccer.x > field.maxX) {
      soccer.vx *= -0.7
      soccer.x = THREE.MathUtils.clamp(soccer.x, field.minX, field.maxX)
    }
    if (soccer.z < field.minZ || soccer.z > field.maxZ) {
      soccer.vz *= -0.7
      soccer.z = THREE.MathUtils.clamp(soccer.z, field.minZ, field.maxZ)
    }
    ball.position.set(soccer.x, 0.11, soccer.z)
    ball.rotation.x += (soccer.vz * dt) / 0.11
    ball.rotation.z -= (soccer.vx * dt) / 0.11
  }

  const updateSoccerKid = (a, dt, kidsList) => {
    a.kickCd = Math.max(0, a.kickCd - dt)
    // the nearest kid chases the ball; the others drift to open space near it
    let nearest = kidsList[0]
    for (const k of kidsList) {
      if (Math.hypot(k.x - soccer.x, k.z - soccer.z) < Math.hypot(nearest.x - soccer.x, nearest.z - soccer.z)) nearest = k
    }
    const chase = a === nearest
    const tx = soccer.x + (chase ? 0 : a.offset.x * 3)
    const tz = soccer.z + (chase ? 0 : a.offset.y * 3)
    const dx = tx - a.x
    const dz = tz - a.z
    const d = Math.hypot(dx, dz)
    const want = d > 0.6 ? Math.min(chase ? 3.2 : 2.0, d * 1.4) : 0
    a.speed += (want - a.speed) * Math.min(1, dt * 3)
    if (a.speed > 0.15 && d > 0.01) {
      a.x += (dx / d) * a.speed * dt
      a.z += (dz / d) * a.speed * dt
      turnToward(a, Math.atan2(dx, dz), dt, 5)
    } else {
      // standing: just watch the ball
      turnToward(a, yawTo(a, soccer.x, soccer.z), dt, 2.5)
    }
    for (const o of kidsList) {
      if (o === a) continue
      const sx = a.x - o.x
      const sz = a.z - o.z
      const sd = Math.hypot(sx, sz)
      if (sd < 0.7 && sd > 0.001) {
        a.x += (sx / sd) * (0.7 - sd) * 0.3
        a.z += (sz / sd) * (0.7 - sd) * 0.3
      }
    }
    if (chase && a.kickCd <= 0 && Math.hypot(a.x - soccer.x, a.z - soccer.z) < 0.6) {
      // kick toward a team-mate or a random spot in the street
      const mates = kidsList.filter((k) => k !== a)
      const m = mates[(Math.random() * mates.length) | 0]
      const gx = m ? m.x : field.minX + Math.random() * (field.maxX - field.minX)
      const gz = m ? m.z : field.minZ + Math.random() * (field.maxZ - field.minZ)
      const kd = Math.max(0.1, Math.hypot(gx - soccer.x, gz - soccer.z))
      const power = 4 + Math.random() * 4
      soccer.vx = ((gx - soccer.x) / kd) * power + (Math.random() - 0.5) * 2
      soccer.vz = ((gz - soccer.z) / kd) * power + (Math.random() - 0.5) * 2
      a.kickCd = 1.1
    }
    setGait(a, a.speed)
  }

  /** Squatting dice players: the thrower lunges forward on a throw; everyone bobs a little. */
  const updateSquat = (a, dt) => {
    a.phase += dt
    a.throwT = Math.max(0, (a.throwT ?? 0) - dt)
    if (!a.spine || !a.spineBase) return
    const lunge = a.throwT > 0 ? Math.sin((1 - a.throwT / 0.6) * Math.PI) * 0.45 : 0
    const bob = Math.sin(a.phase * 1.7) * 0.04
    a.spine.quaternion.copy(a.spineBase)
    a.spine.rotateX(lunge + bob)
  }

  /** Gossip: the talker turns her head to her friend and nods; they swap every few seconds. */
  const updateGossip = (a, dt) => {
    a.swapT -= dt
    if (a.swapT <= 0 && a.partner) {
      a.swapT = 2.5 + Math.random() * 3
      a.talking = !a.talking
      a.partner.talking = !a.talking
      a.partner.swapT = a.swapT
    }
    if (a.talkT > 0) turnToward(a, yawTo(a, player.x, player.z), dt, 2)
    else if (a.partner) {
      const toFriend = yawTo(a, a.partner.x, a.partner.z)
      turnToward(a, a.talking ? toFriend : a.baseYaw, dt, 0.9)
    }
  }
  /** Runs right after this actor's mixer has posed it (so bone tweaks don't stack up). */
  const postGossip = (a) => {
    if (!a.head) return
    const t = clock * (a.talking ? 6 : 1.4)
    a.head.rotateX(Math.sin(t) * (a.talking ? 0.12 : 0.05))
    a.head.rotateY(a.talking ? Math.sin(clock * 0.9) * 0.2 : 0)
    if (a.spine) a.spine.rotateZ(Math.sin(clock * 0.7 + (a.talking ? 0 : 1)) * 0.04)
  }

  const updateFighter = (a) => {
    const ang = fight.ang + a.side * Math.PI
    a.x = FIGHT.x + Math.cos(ang) * fight.rad
    a.z = FIGHT.z + Math.sin(ang) * fight.rad
    a.yaw = yawTo(a, FIGHT.x, FIGHT.z)
  }

  /** Spectators bounce and sway facing the fight; the cheering comes in waves. */
  const updateCheer = (a) => {
    const t = clock * 4.5 + a.phase
    const wave = Math.max(0, Math.sin(clock * 0.9 + a.phase))
    a.holder.position.y = Math.abs(Math.sin(t)) * 0.12 * wave
    a.yaw = yawTo(a, FIGHT.x, FIGHT.z) + Math.sin(t * 0.5) * 0.15
  }

  /** Hopscotch: hop square by square to the end, rest, turn, hop back. */
  const updateHop = (a, dt) => {
    const heading = a.dir > 0 ? Math.PI / 2 : -Math.PI / 2
    if (a.restT > 0) {
      a.restT -= dt
      a.holder.position.y = 0
      turnToward(a, heading, dt, 3)
      return
    }
    a.hopT += dt / 0.42
    const p = Math.min(1, a.hopT)
    const from = a.step
    const to = a.step + a.dir
    a.x = HOPSCOTCH.x - 1.4 + (from + (to - from) * p) * 0.4
    a.z = HOPSCOTCH.z
    a.holder.position.y = Math.sin(Math.PI * p) * 0.22
    turnToward(a, heading, dt, 6)
    if (a.hopT >= 1) {
      a.hopT = 0
      a.step = to
      if (a.step >= 7 || a.step <= 0) {
        a.dir *= -1
        a.restT = 1.2 + Math.random() * 1.5
      }
    }
  }

  const kickers = () => actors.filter((a) => a.kind === 'soccer')

  const updateActor = (a, dt, ctx) => {
    a.talkT = Math.max(0, a.talkT - dt)
    if (a.kind === 'patrol') updatePatrol(a, dt)
    else if (a.kind === 'stand') updateStand(a, dt)
    else if (a.kind === 'dance') updateDance(a, dt)
    else if (a.kind === 'soccer') updateSoccerKid(a, dt, ctx.kids)
    else if (a.kind === 'squat') updateSquat(a, dt)
    else if (a.kind === 'gossip') updateGossip(a, dt)
    else if (a.kind === 'fight') updateFighter(a)
    else if (a.kind === 'cheer') updateCheer(a)
    else if (a.kind === 'hopscotch') updateHop(a, dt)
    else if (a.kind === 'circle') {
      const cx = a.cx ?? TAG.x
      const cz = a.cz ?? TAG.z
      const r = a.r ?? TAG.r
      a.angle += ((a.spd ?? TAG.speed) / r) * dt
      a.x = cx + Math.cos(a.angle) * r
      a.z = cz + Math.sin(a.angle) * r
      a.yaw = Math.atan2(-Math.sin(a.angle), Math.cos(a.angle))
    }
    if (a.hop) a.holder.position.y = ctx.hopY
    a.holder.position.x = a.x
    a.holder.position.z = a.z
    a.holder.rotation.y = a.yaw
  }

  const nearestDist = (px, pz) => {
    let best = 99
    for (const a of actors) best = Math.min(best, Math.hypot(a.x - px, a.z - pz))
    return best
  }

  /** Nearest actor within reach that has something to say. */
  const nearestTalker = (px, pz) => {
    let best = null
    let bestD = TALK_RADIUS
    for (const a of actors) {
      if (!TALK[a.lines]) continue
      const d = Math.hypot(a.x - px, a.z - pz)
      if (d < bestD) {
        best = a
        bestD = d
      }
    }
    return best
  }

  let barkCooldown = 3

  return {
    group,
    /**
     * @param {number} dt
     * @param {number} px player x
     * @param {number} pz player z
     */
    update(dt, px = 0, pz = 0) {
      const step = Math.min(dt, 0.1)
      clock += step
      player.x = px
      player.z = pz
      barkCooldown = Math.max(0, barkCooldown - step)
      updateSoccer(step)
      updateDice(step)
      updateFightState(step)
      updateSmoke(step)
      ropeAngle = (ropeAngle + step * ((Math.PI * 2) / 0.8)) % (Math.PI * 2)
      ropePivot.rotation.z = ropeAngle
      const ctx = { kids: kickers(), hopY: 0.3 * Math.max(0, Math.cos(ropeAngle)) ** 1.5 }
      for (const a of actors) {
        updateActor(a, step, ctx)
        a.barkAt -= step
        if (!a.mixer || a.frozen) continue
        // full-rate animation near the player (and for the grannies), quarter-rate further away
        const near = a.kind === 'gossip' || Math.hypot(a.x - px, a.z - pz) < MIXER_NEAR
        if (near) {
          a.mixer.update(step)
          if (a.kind === 'gossip') postGossip(a)
        } else {
          a.farT += step
          if (a.farT >= FAR_STEP) {
            a.mixer.update(a.farT)
            a.farT = 0
          }
        }
      }
    },
    /** One line from someone close by (at most one every few seconds), or null. */
    pollBark(px, pz, storm = false) {
      if (barkCooldown > 0) return null
      if (pendingShout && Math.hypot(LEVEL8_DICE_SPOT.x - px, LEVEL8_DICE_SPOT.z - pz) < 14) {
        const text = pendingShout
        pendingShout = null
        barkCooldown = 5
        return { kind: 'adult', text, x: LEVEL8_DICE_SPOT.x, z: LEVEL8_DICE_SPOT.z }
      }
      pendingShout = null
      for (const a of actors) {
        if (a.barkAt > 0) continue
        a.barkAt = 10 + Math.random() * 14
        if (Math.hypot(a.x - px, a.z - pz) > 14) continue
        const pool = storm && a.lines === 'adult' ? LINES.storm : LINES[a.lines] ?? LINES.adult
        barkCooldown = 5
        return {
          kind: a.lines === 'kid' ? 'kid' : 'adult',
          text: pool[(Math.random() * pool.length) | 0],
          x: a.x,
          z: a.z,
        }
      }
      return null
    },
    /** Is someone close enough to talk to? */
    canTalk: (px, pz) => Boolean(nearestTalker(px, pz)),
    /** Talk to the nearest person: they stop, face you and answer. */
    talk(px, pz) {
      const a = nearestTalker(px, pz)
      if (!a) return null
      a.talkT = 4.5
      a.barkAt = Math.max(a.barkAt, 8)
      barkCooldown = 4.5
      const pool = TALK[a.lines]
      return { kind: a.lines === 'kid' ? 'kid' : 'adult', text: pool[(Math.random() * pool.length) | 0] }
    },
    nearestDistance: nearestDist,
    /** Dev aid: what each actor is and whether its character + clips loaded. */
    stats: () => actors.map((a) => ({ kind: a.kind, char: a.char, loaded: Boolean(a.model), clips: Object.keys(a.actions) })),
    setVisible(on) {
      group.visible = on
    },
    dispose() {
      cancelled = true
      for (const a of actors) a.mixer?.stopAllAction()
      parent.remove(group)
      disposeObject3D(group)
      trolleyMats.wire.dispose()
      for (const t of textures) t.dispose()
      lib.dispose()
    },
  }
}
