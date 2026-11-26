// level8People.js — Level 8 street traffic (parked + moving taxis, parked cars) and the
// animated crowd (see level8Crowd.js).

import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { preloadTaxi, whenTaxiReady, getTaxiTemplate } from './level1TaxiCache.js'
import {
  createLevel2CarInstance,
  loadLevel2CarTemplate,
} from './level2CarCache.js'
import { loadLevel2HazardCarTemplate } from './level2HazardCarCache.js'
import { cloneObstacleInstance, cloneTaxiInstance } from './modelPrep.js'
import { disposeObject3D } from './threeDispose.js'
import { createLevel8Crowd } from './level8Crowd.js'
import { LEVEL8_BUMP_HEIGHT, LEVEL8_BUMP_LENGTH, LEVEL8_SPEED_BUMPS } from './level8City.js'

/** Curb of the 18-wide ridge road (lanes ±4, road edge ±9). */
const TAXI_SPOTS = [
  { x: 7.1, z: 86, ry: 0 },
  { x: -7.1, z: 68, ry: Math.PI },
  { x: 7.1, z: 28, ry: 0 },
  { x: -7.1, z: -12, ry: Math.PI },
  { x: 7.1, z: -46, ry: 0 },
  { x: -7.1, z: -78, ry: Math.PI },
]

const PARKED_CARS = [
  { id: 'polo', source: 'player', x: -7.1, z: 88, ry: Math.PI },
  { id: 'gusheshe', source: 'player', x: 7.1, z: 58, ry: 0 },
  { id: 'jmpd', source: 'player', x: -7.1, z: 22, ry: Math.PI },
  { id: 'car', source: 'player', x: -7.1, z: -68, ry: Math.PI },
  { id: 'mazda', source: 'hazard', x: 28, z: 45.2, ry: Math.PI / 2 },
  { id: 'suzuki', source: 'hazard', x: -7.1, z: -46, ry: Math.PI },
  { id: 'cherry', source: 'hazard', x: 7.1, z: -84, ry: 0 },
]

const LANE_E = 4.05
const LANE_W = -4.05
const STREET_Z0 = 102
const STREET_Z1 = -96

const MOVING_TAXIS = [
  { pts: [[LANE_E, STREET_Z0], [LANE_E, STREET_Z1]], speed: 7.4 },
  { pts: [[LANE_W, STREET_Z1], [LANE_W, STREET_Z0]], speed: 6.6 },
  { pts: [[12, 40], [50, 40]], speed: 6.1 },
  { pts: [[-12, 70], [-48, 70]], speed: 5.7 },
]

function makeTaxiFallback() {
  const g = new THREE.Group()
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 2.15, 5.4),
    new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.45, metalness: 0.2 })
  )
  body.position.y = 1.15
  body.castShadow = true
  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.28, 5.42),
    new THREE.MeshStandardMaterial({ color: 0x1565c0 })
  )
  stripe.position.y = 1.35
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.85, 2.1),
    new THREE.MeshStandardMaterial({
      color: 0x87c8e8,
      roughness: 0.3,
      transparent: true,
      opacity: 0.7,
    })
  )
  cabin.position.set(0, 2.15, -0.35)
  g.add(body, stripe, cabin)
  return g
}

function makeCarFallback() {
  const g = new THREE.Group()
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 1.55, 4.5),
    new THREE.MeshStandardMaterial({ color: 0x455a64, roughness: 0.5, metalness: 0.25 })
  )
  body.position.y = 0.85
  body.castShadow = true
  g.add(body)
  return g
}

function swapChild(holder, next) {
  while (holder.children.length) {
    const old = holder.children[0]
    holder.remove(old)
    if (old.userData.placeholder) disposeObject3D(old)
  }
  holder.add(next)
}

/** Level 1/2 vehicles are runner-scale; lift them so they read bigger than 1.7m people. */
function fitStreetVehicle(root, { minHeight, length }) {
  root.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(root)
  const size = box.getSize(new THREE.Vector3())
  const long = Math.max(size.x, size.z)
  const s = Math.max(minHeight / Math.max(size.y, 0.001), length / Math.max(long, 0.001))
  root.scale.multiplyScalar(s)
  root.updateMatrixWorld(true)
  const grounded = new THREE.Box3().setFromObject(root)
  root.position.y -= grounded.min.y
  return root
}

function swapTaxi(holder, next) {
  swapChild(holder, fitStreetVehicle(next, { minHeight: 2.25, length: 5.6 }))
}

function swapCar(holder, next) {
  swapChild(holder, fitStreetVehicle(next, { minHeight: 2.05, length: 4.7 }))
}

// ---------------------------------------------------------------------------
// Blender drop-ins: public/Level8Assets/vehicles/Taxi*.glb and Car*.glb replace the
// borrowed Level 1/2 models (see docs/level8-vehicles-blender-guide.md).
// ---------------------------------------------------------------------------

const VEHICLE_DIR = '/Level8Assets/vehicles'
export const LEVEL8_TAXI_FILES = ['Taxi.glb', 'Taxi2.glb', 'Taxi3.glb']
export const LEVEL8_CAR_FILES = ['Car1.glb', 'Car2.glb', 'Car3.glb', 'Car4.glb', 'Car5.glb', 'Car6.glb']
/** Real-world length in metres; a model far off this (wrong units) is rescaled. */
const VEHICLE_LENGTH = { taxi: 5.4, car: 4.3 }

function loadCustomVehicles(files) {
  const loader = new GLTFLoader()
  const draco = new DRACOLoader()
  draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/')
  loader.setDRACOLoader(draco)
  return Promise.all(
    files.map(
      (f) =>
        new Promise((resolve) =>
          loader.load(`${VEHICLE_DIR}/${f}`, (g) => resolve(g.scene), undefined, () => resolve(null))
        )
    )
  ).then((scenes) => {
    draco.dispose()
    return scenes.filter(Boolean)
  })
}

/**
 * Keep the Blender size if it's sensible (modelled in metres), otherwise scale to a
 * real length. Centre on x/z, sit on the ground, front along +Z (Blender -Y).
 */
function prepareCustomVehicle(scene, kind) {
  scene.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(scene)
  const size = box.getSize(new THREE.Vector3())
  const len = Math.max(size.x, size.z, 0.001)
  const want = VEHICLE_LENGTH[kind]
  if (len / want < 0.6 || len / want > 1.6) scene.scale.multiplyScalar(want / len)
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

/** Wheels named "Wheel…" in Blender, with their radius (for rolling speed). */
function findWheels(root) {
  const wheels = []
  root.updateMatrixWorld(true)
  root.traverse((o) => {
    if (!/wheel/i.test(o.name) || o.isBone) return
    // skip children of a wheel that is already listed (hub caps, tyres inside a wheel group)
    let p = o.parent
    while (p) {
      if (wheels.some((w) => w.node === p)) return
      p = p.parent
    }
    const b = new THREE.Box3().setFromObject(o)
    const r = Math.max(0.15, (b.max.y - b.min.y) / 2)
    wheels.push({ node: o, r })
  })
  return wheels
}

/** Faded township paint jobs for cars whose Blender material is named "Paint". */
const CAR_PAINTS = [0xe8e4da, 0x8e1c1c, 0x23466e, 0x6b6f72, 0x2f2f30, 0xc9b27a, 0x3f6b4a, 0xb35a2a, 0x9aa3a8]

/** Give this copy its own paint colour (only materials named "Paint…" change). */
function repaint(model, i) {
  const color = CAR_PAINTS[(i * 4 + 1) % CAR_PAINTS.length]
  const done = new Map()
  model.traverse((o) => {
    if (!o.isMesh) return
    const swap = (mat) => {
      if (!/paint/i.test(mat.name)) return mat
      if (!done.has(mat)) {
        const m = mat.clone()
        m.color.setHex(color)
        done.set(mat, m)
      }
      return done.get(mat)
    }
    o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material)
  })
}

function addVehicleCollider(addCollider, x, z, ry, kind = 'car') {
  if (!addCollider) return
  const alongZ = Math.abs(Math.cos(ry)) >= Math.abs(Math.sin(ry))
  const wide = kind === 'taxi' ? 1.4 : 1.25
  const long = kind === 'taxi' ? 2.95 : 2.5
  addCollider({
    x,
    z,
    hw: alongZ ? wide : long,
    hd: alongZ ? long : wide,
    h: kind === 'taxi' ? 2.4 : 2.15,
    active: true,
  })
}


/**
 * @param {THREE.Object3D} parent
 * @param {{
 *   addCollider?: (c: { x: number, z: number, hw: number, hd: number, h: number, active: boolean }) => void
 *   mobileMode?: boolean
 * }} [opts]
 */
export function createLevel8People(parent, opts = {}) {
  const addCollider = opts.addCollider
  const mobileMode = opts.mobileMode === true
  const group = new THREE.Group()
  group.name = 'level8-people'
  parent.add(group)

  const crowd = createLevel8Crowd(group, { mobileMode })

  const taxis = TAXI_SPOTS.map((spot) => {
    const holder = new THREE.Group()
    holder.add(makeTaxiFallback())
    holder.position.set(spot.x, 0, spot.z)
    holder.rotation.y = spot.ry
    group.add(holder)
    addVehicleCollider(addCollider, spot.x, spot.z, spot.ry, 'taxi')
    return { mesh: holder, x: spot.x, z: spot.z, honkAt: 6 + Math.random() * 10 }
  })

  const parked = PARKED_CARS.map((spot) => {
    const holder = new THREE.Group()
    holder.add(makeCarFallback())
    holder.position.set(spot.x, 0, spot.z)
    holder.rotation.y = spot.ry
    group.add(holder)
    addVehicleCollider(addCollider, spot.x, spot.z, spot.ry, 'car')
    return { mesh: holder, id: spot.id, source: spot.source }
  })

  const moving = MOVING_TAXIS.map((path) => {
    const holder = new THREE.Group()
    holder.add(makeTaxiFallback())
    const pts = path.pts.map(([x, z]) => new THREE.Vector3(x, 0, z))
    holder.position.copy(pts[0])
    group.add(holder)
    holder.rotation.order = 'YXZ' // so the bump pitch tilts the nose, whatever the heading
    return { mesh: holder, pts, seg: 0, t: Math.random(), speed: path.speed, base: path.speed, honkAt: 8 + Math.random() * 10 }
  })

  let cancelled = false

  // Taxis: your Blender Taxi*.glb if present (mixed across the street), else the Level 1 taxi.
  const useLevel1Taxi = () => {
    void preloadTaxi()
    whenTaxiReady(() => {
      if (cancelled) return
      const template = getTaxiTemplate()
      if (!template) return
      for (const taxi of taxis) swapTaxi(taxi.mesh, cloneTaxiInstance(template))
      for (const taxi of moving) swapTaxi(taxi.mesh, cloneTaxiInstance(template))
    })
  }
  void loadCustomVehicles(LEVEL8_TAXI_FILES).then((scenes) => {
    if (cancelled) return
    if (!scenes.length) {
      useLevel1Taxi()
      return
    }
    const templates = scenes.map((s) => prepareCustomVehicle(s, 'taxi'))
    ;[...taxis, ...moving].forEach((taxi, i) => {
      const model = templates[i % templates.length].clone(true)
      swapChild(taxi.mesh, model)
      taxi.wheels = findWheels(model)
    })
  })

  // Parked cars: your Blender Car*.glb if present, else the Level 2 cars.
  const useLevel2Cars = () => {
    if (mobileMode) {
    void loadLevel2CarTemplate('polo').then((template) => {
      if (cancelled || !template) return
      for (const car of parked) {
        const instance = createLevel2CarInstance('polo')
        if (instance) swapCar(car.mesh, instance)
      }
    })
  } else {
    for (const car of parked) {
      if (car.id && car.source === 'hazard') {
        void loadLevel2HazardCarTemplate(car.id).then((template) => {
          if (cancelled || !template) return
          swapCar(car.mesh, cloneObstacleInstance(template))
        })
        continue
      }
      void loadLevel2CarTemplate(car.id).then(() => {
        if (cancelled) return
        const inst = createLevel2CarInstance(car.id)
        if (inst) swapCar(car.mesh, inst)
      })
    }
  }
  }
  void loadCustomVehicles(LEVEL8_CAR_FILES).then((scenes) => {
    if (cancelled) return
    if (!scenes.length) {
      useLevel2Cars()
      return
    }
    const templates = scenes.map((s) => prepareCustomVehicle(s, 'car'))
    parked.forEach((car, i) => {
      const model = templates[i % templates.length].clone(true)
      repaint(model, i)
      swapChild(car.mesh, model)
    })
  })

  const stepPath = (item, dt) => {
    const a = item.pts[item.seg]
    const b = item.pts[(item.seg + 1) % item.pts.length]
    item.t += (item.speed * dt) / Math.max(0.5, a.distanceTo(b))
    if (item.t >= 1) {
      item.t -= 1
      item.seg = (item.seg + 1) % item.pts.length
    }
    const a2 = item.pts[item.seg]
    const b2 = item.pts[(item.seg + 1) % item.pts.length]
    item.mesh.position.lerpVectors(a2, b2, item.t)
    const dx = b2.x - a2.x
    const dz = b2.z - a2.z
    item.mesh.rotation.y = Math.atan2(dx, dz)
  }

  /** Signed distance to the nearest speed bump on this taxi's road (negative = crossing it). */
  const bumpAhead = (item) => {
    const a = item.pts[item.seg]
    const b = item.pts[(item.seg + 1) % item.pts.length]
    const len = Math.max(0.001, Math.hypot(b.x - a.x, b.z - a.z))
    const dx = (b.x - a.x) / len
    const dz = (b.z - a.z) / len
    const px = item.mesh.position.x
    const pz = item.mesh.position.z
    let best = Infinity
    for (const bump of LEVEL8_SPEED_BUMPS) {
      let ahead = Infinity
      if (bump.axis === 'z' && Math.abs(dz) > 0.7 && Math.abs(px - bump.x) < bump.w / 2) {
        ahead = (bump.z - pz) * Math.sign(dz)
      } else if (bump.axis === 'x' && Math.abs(dx) > 0.7 && Math.abs(pz - bump.z) < bump.w / 2) {
        ahead = (bump.x - px) * Math.sign(dx)
      }
      if (ahead > -LEVEL8_BUMP_LENGTH / 2 && ahead < best) best = ahead
    }
    return best
  }

  /** Brake for bumps, crawl over them (rocking the body), then pull away. */
  const driveOverBumps = (item, dt) => {
    const ahead = bumpAhead(item)
    const crawl = 2.2
    let target = item.base
    if (ahead < 16) target = crawl + (item.base - crawl) * Math.min(1, Math.max(0, (ahead - 2) / 14))
    item.speed += (target - item.speed) * Math.min(1, dt * (target < item.speed ? 3 : 1.4))
    if (Math.abs(ahead) < LEVEL8_BUMP_LENGTH / 2) {
      const k = Math.cos((Math.PI * ahead) / LEVEL8_BUMP_LENGTH)
      item.mesh.position.y = LEVEL8_BUMP_HEIGHT * k * k
      item.mesh.rotation.x = -Math.sin((2 * Math.PI * ahead) / LEVEL8_BUMP_LENGTH) * 0.05
    } else {
      item.mesh.position.y = 0
      item.mesh.rotation.x = 0
    }
  }

  return {
    group,
    taxis,
    /**
     * @param {number} dt
     * @param {number} [px] player x — crowd animation level-of-detail
     * @param {number} [pz]
     */
    update(dt, px, pz) {
      crowd.update(dt, px, pz)
      for (const taxi of moving) {
        stepPath(taxi, dt)
        driveOverBumps(taxi, dt)
        if (taxi.wheels) for (const w of taxi.wheels) w.node.rotation.x += (taxi.speed * dt) / w.r
        taxi.honkAt -= dt
      }
      for (const taxi of taxis) taxi.honkAt -= dt
    },
    pollBark: (px, pz, storm = false) => crowd.pollBark(px, pz, storm),
    /** Someone within talking distance? */
    canTalk: (px, pz) => crowd.canTalk(px, pz),
    /** Talk to the nearest person (E). Returns { text } or null. */
    talk: (px, pz) => crowd.talk(px, pz),
    hitMovingTaxi(px, pz, radius = 2.4) {
      for (const taxi of moving) {
        const d = Math.hypot(taxi.mesh.position.x - px, taxi.mesh.position.z - pz)
        if (d < radius) {
          return { x: taxi.mesh.position.x, z: taxi.mesh.position.z }
        }
      }
      return null
    },
    pollHonk() {
      for (const taxi of [...taxis, ...moving]) {
        if (taxi.honkAt > 0) continue
        taxi.honkAt = 9 + Math.random() * 14
        return { x: taxi.mesh.position.x, z: taxi.mesh.position.z }
      }
      return null
    },
    nearestDistance: (px, pz) => crowd.nearestDistance(px, pz),
    /** Dev aid: crowd load state. */
    crowdStats: () => crowd.stats(),
    setVisible(on) {
      group.visible = on
    },
    dispose() {
      cancelled = true
      crowd.dispose()
      parent.remove(group)
      disposeObject3D(group)
    },
  }
}
