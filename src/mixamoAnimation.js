import * as THREE from 'three'

/**
 * Mixamo / glTF animations use track names like "mixamorigHips.quaternion".
 * Mixamo also prefixes a download index: "mixamorig7:Hips", "mixamorig9:Hips".
 * Some pipelines use ".bones[Name].quaternion" instead.
 * This module maps those tracks onto a target skeleton by bone name.
 */
export function findFirstSkinnedMesh(root) {
  let out = null
  root.traverse((o) => {
    if (!out && o.isSkinnedMesh && o.skeleton) out = o
  })
  return out
}

/**
 * Prefer a skin that includes Hips and the most joints. Mixamo multi-mesh
 * characters (e.g. Adam body/pants/hoodie) put incomplete subsets first —
 * retargeting against those drops hip/spine tracks and the gait looks broken.
 * @param {THREE.Object3D} root
 * @returns {THREE.SkinnedMesh | null}
 */
export function findPrimarySkinnedMesh(root) {
  /** @type {THREE.SkinnedMesh | null} */
  let best = null
  let bestScore = -1
  root.traverse((o) => {
    if (!o.isSkinnedMesh || !o.skeleton?.bones?.length) return
    const bones = o.skeleton.bones
    const hasHips = bones.some((b) => canonicalBoneKey(b.name) === 'hips')
    const score = bones.length + (hasHips ? 1000 : 0)
    if (score > bestScore) {
      bestScore = score
      best = o
    }
  })
  return best ?? findFirstSkinnedMesh(root)
}

/**
 * Every Bone under the model root — safer retarget target than one partial skin.
 * @param {THREE.Object3D} root
 * @returns {THREE.Bone[]}
 */
export function collectSceneBones(root) {
  /** @type {THREE.Bone[]} */
  const bones = []
  root.traverse((o) => {
    if (o.isBone) bones.push(o)
  })
  return bones
}

/**
 * Retarget a clip onto all Mixamo bones in a character root.
 * @param {THREE.AnimationClip} clip
 * @param {THREE.Object3D} root
 */
export function retargetClipToRoot(clip, root) {
  const bones = collectSceneBones(root)
  if (bones.length === 0) {
    const sm = findPrimarySkinnedMesh(root)
    if (!sm?.skeleton) {
      return new THREE.AnimationClip(clip.name || 'run', clip.duration, [])
    }
    return retargetClipToBones(clip, sm.skeleton)
  }
  return retargetClipToBones(clip, { bones })
}

/**
 * Strip Mixamo namespaces so mixamorig7:Hips and mixamorig9:Hips both become "hips".
 * @param {string} name
 */
export function canonicalBoneKey(name) {
  return String(name)
    .replace(/^.*[|/]/, '')
    .replace(/^mixamorig\d*[_:]?/i, '')
    .replace(/^mixamo[_:]/i, '')
    .toLowerCase()
}

/**
 * Prefer a clip named like Run; otherwise the first clip in the file.
 */
export function pickRunClip(animations) {
  if (!animations?.length) return null
  const named = animations.find((c) => /run|jog|sprint/i.test(c.name || ''))
  return named ?? animations[0]
}

/**
 * Find the Mixamo / common hips bone under a model root.
 * @param {THREE.Object3D} root
 * @returns {THREE.Object3D | null}
 */
export function findHipsBone(root) {
  let hips = null
  root.traverse((o) => {
    if (hips || !o.name) return
    if (canonicalBoneKey(o.name) === 'hips') hips = o
  })
  return hips
}

/**
 * Drop hips translation tracks so Mixamo run cycles loop in place.
 * Root motion on Hips.position snaps back at each loop and looks like a hitch.
 * @param {THREE.AnimationClip} clip
 * @returns {THREE.AnimationClip}
 */
export function stripHipRootMotion(clip) {
  if (!clip?.tracks?.length) return clip
  const tracks = clip.tracks.filter((t) => {
    const name = t.name
    const mBones = name.match(/^\.bones\[([^\]]+)\]\.position$/)
    if (mBones) return canonicalBoneKey(mBones[1]) !== 'hips'
    if (!name.endsWith('.position')) return true
    const bone = name.slice(0, name.lastIndexOf('.'))
    return canonicalBoneKey(bone) !== 'hips'
  })
  if (tracks.length === clip.tracks.length) return clip
  return new THREE.AnimationClip(clip.name || 'run', clip.duration, tracks)
}

/**
 * Keep hips XZ on the bind pose after mixer updates (thug / player root-motion lock).
 * @param {THREE.Object3D | null | undefined} hips
 * @param {{ x: number, z: number } | null | undefined} bind
 */
export function pinHipsXZ(hips, bind) {
  if (!hips || !bind) return
  hips.position.x = bind.x
  hips.position.z = bind.z
}

/**
 * Prefer a locomotion clip (walk / run / sneak / drunk); otherwise the longest clip.
 */
export function pickLocomotionClip(animations) {
  if (!animations?.length) return null
  const named = animations.find((c) =>
    /run|walk|sneak|drunk|jog|sprint|forward|locomotion|torch/i.test(c.name || '')
  )
  if (named) return named
  return animations.reduce((a, b) => (b.duration > (a.duration ?? 0) ? b : a))
}

/**
 * @param {string} srcName
 * @param {Map<string, string>} boneMap lowerCaseName -> actual bone name
 */
function mapBoneNameToTarget(srcName, boneMap) {
  const tryKey = (key) => {
    const k = String(key).toLowerCase()
    if (boneMap.has(k)) return boneMap.get(k)
    const canon = canonicalBoneKey(k)
    if (canon && boneMap.has(canon)) return boneMap.get(canon)
    return null
  }
  let t = tryKey(srcName)
  if (t) return t

  const afterPath = String(srcName).replace(/^.*[|/]/, '')
  t = tryKey(afterPath)
  if (t) return t

  const cleaned = canonicalBoneKey(afterPath)
  t = tryKey(cleaned)
  if (t) return t

  if (!cleaned) return null
  for (const [lk, name] of boneMap) {
    if (lk === cleaned) return name
    if (lk.endsWith(`:${cleaned}`) || lk.endsWith(cleaned)) return name
  }
  return null
}

/**
 * Play a clip authored on another skeleton without adopting that skeleton's
 * rest pose. Mixamo torch walks sit near identity on the hips; Kenney hips
 * stand up only when their rest quaternion (180° around Z) is kept.
 * @param {THREE.AnimationClip} clip retargeted onto the target bone names
 * @param {Map<string, THREE.Quaternion>} sourceRest canonical bone key -> rest
 * @param {Record<string, THREE.Quaternion>} targetRest target bone name -> rest
 */
export function rebaseClipOntoBindPose(clip, sourceRest, targetRest) {
  if (!clip?.tracks?.length || !sourceRest?.size || !targetRest) return clip
  const qk = new THREE.Quaternion()
  const out = new THREE.Quaternion()
  const tracks = clip.tracks.map((track) => {
    if (!track.name.endsWith('.quaternion')) return track
    const boneName = track.name.slice(0, track.name.lastIndexOf('.'))
    const targetQ = targetRest[boneName]
    const sourceQ = sourceRest.get(canonicalBoneKey(boneName))
    if (!targetQ || !sourceQ) return track
    const invS = sourceQ.clone().invert()
    const values = track.values.slice()
    for (let i = 0; i < values.length; i += 4) {
      qk.set(values[i], values[i + 1], values[i + 2], values[i + 3])
      out.copy(targetQ).multiply(invS).multiply(qk).normalize()
      values[i] = out.x
      values[i + 1] = out.y
      values[i + 2] = out.z
      values[i + 3] = out.w
    }
    const next = track.clone()
    next.values = values
    return next
  })
  return new THREE.AnimationClip(clip.name || 'loco', clip.duration, tracks)
}

/**
 * Remaps {@link AnimationClip} tracks from one rig's naming convention to
 * {@link THREE.Skeleton} bone names on the target character.
 */
export function retargetClipToBones(clip, skeleton) {
  const boneMap = new Map()
  for (const b of skeleton.bones) {
    boneMap.set(b.name.toLowerCase(), b.name)
    const canon = canonicalBoneKey(b.name)
    if (canon && !boneMap.has(canon)) boneMap.set(canon, b.name)
  }
  const tracks = []
  for (const track of clip.tracks) {
    const name = track.name

    // FBX-style: .bones[LeftArm].quaternion
    const mBones = name.match(/^\.bones\[([^\]]+)\](.+)$/)
    if (mBones) {
      const target = mapBoneNameToTarget(mBones[1], boneMap)
      if (!target) continue
      const t = track.clone()
      t.name = `.bones[${target}]${mBones[2]}`
      tracks.push(t)
      continue
    }

    // glTF / Three: "NodeName.position" | ".quaternion" | ".scale"
    const lastDot = name.lastIndexOf('.')
    if (lastDot <= 0) continue
    const prop = name.slice(lastDot + 1)
    if (prop !== 'position' && prop !== 'quaternion' && prop !== 'scale') continue
    const srcName = name.slice(0, lastDot)
    const target = mapBoneNameToTarget(srcName, boneMap)
    if (!target) continue
    const t = track.clone()
    t.name = `${target}.${prop}`
    tracks.push(t)
  }
  return new THREE.AnimationClip(clip.name || 'run', clip.duration, tracks)
}

/** Weak link from a loaded clip to the scene it was authored on (for world retarget). */
const clipSourceRoots = new WeakMap()

/**
 * Remember which loaded scene a clip belongs to so {@link retargetClipWorldSpace}
 * can sample it on its own skeleton.
 * @param {THREE.AnimationClip | null | undefined} clip
 * @param {THREE.Object3D} root
 */
export function setClipSourceRoot(clip, root) {
  if (clip && root) clipSourceRoots.set(clip, root)
}

/** @param {THREE.AnimationClip | null | undefined} clip */
export function getClipSourceRoot(clip) {
  return clip ? clipSourceRoots.get(clip) ?? null : null
}

/**
 * Retarget a clip between skeletons whose bones share Mixamo-style names but
 * have different rest orientations (e.g. a Blender-built A-pose rig vs a
 * Mixamo T-pose). The clip is sampled on its source skeleton; each bone's
 * root-relative rotation away from rest is transferred onto the target, after
 * first aligning the target bone's rest direction with the source bone's.
 * Hips position tracks are not transferred (root motion stays in place).
 *
 * @param {THREE.AnimationClip} clip
 * @param {THREE.Object3D} sourceRoot scene the clip was authored on
 * @param {THREE.Object3D} targetRoot character to drive
 * @param {{ fps?: number }} [opts]
 * @returns {THREE.AnimationClip}
 */
export function retargetClipWorldSpace(clip, sourceRoot, targetRoot, opts = {}) {
  const fps = opts.fps ?? 30
  const name = clip?.name || 'loco'
  if (!clip || !sourceRoot || !targetRoot) {
    return new THREE.AnimationClip(name, clip?.duration ?? 0, [])
  }

  /** @type {Map<string, THREE.Object3D>} */
  const srcByKey = new Map()
  sourceRoot.traverse((o) => {
    if (!o.name || o.isMesh || o.isCamera || o.isLight || o === sourceRoot) return
    const k = canonicalBoneKey(o.name)
    if (k && !srcByKey.has(k)) srcByKey.set(k, o)
  })
  /** @type {THREE.Bone[]} target bones in parent-first order */
  const tgtBones = collectSceneBones(targetRoot)
  const tgtSet = new Set(tgtBones)
  const pairs = tgtBones
    .map((b) => ({ bone: b, key: canonicalBoneKey(b.name) }))
    .map((p) => ({ ...p, src: srcByKey.get(p.key) ?? null }))

  const rootRelQ = (root, o, out) => {
    const rq = root.getWorldQuaternion(new THREE.Quaternion()).invert()
    return out.copy(rq).multiply(o.getWorldQuaternion(new THREE.Quaternion()))
  }
  const rootRelPos = (root, o) => {
    const p = o.getWorldPosition(new THREE.Vector3())
    return root.worldToLocal(p)
  }

  // Source rest (bind) pose snapshot so we can restore after sampling.
  const srcRestLocal = new Map()
  for (const o of srcByKey.values()) {
    srcRestLocal.set(o, { q: o.quaternion.clone(), p: o.position.clone() })
  }
  sourceRoot.updateMatrixWorld(true)
  targetRoot.updateMatrixWorld(true)

  const firstMappedChild = (bone) =>
    bone.children.find(
      (c) => c.isBone && srcByKey.has(canonicalBoneKey(c.name))
    ) ?? null

  for (const p of pairs) {
    p.tgtRestLocal = p.bone.quaternion.clone()
    p.tgtRestWorld = rootRelQ(targetRoot, p.bone, new THREE.Quaternion())
    p.align = new THREE.Quaternion()
    if (!p.src) continue
    p.srcRestWorldInv = rootRelQ(sourceRoot, p.src, new THREE.Quaternion()).invert()
    const child = firstMappedChild(p.bone)
    const srcChild = child ? srcByKey.get(canonicalBoneKey(child.name)) : null
    if (child && srcChild) {
      const dt = rootRelPos(targetRoot, child).sub(rootRelPos(targetRoot, p.bone))
      const ds = rootRelPos(sourceRoot, srcChild).sub(rootRelPos(sourceRoot, p.src))
      if (dt.lengthSq() > 1e-10 && ds.lengthSq() > 1e-10) {
        p.align.setFromUnitVectors(dt.normalize(), ds.normalize())
      }
    }
  }

  // Parent rest frames for target bones whose parent is not a bone (armature).
  const parentStaticWorld = new Map()
  for (const p of pairs) {
    const par = p.bone.parent
    if (par && !tgtSet.has(par)) {
      parentStaticWorld.set(p.bone, rootRelQ(targetRoot, par, new THREE.Quaternion()))
    }
  }

  const mixer = new THREE.AnimationMixer(sourceRoot)
  const action = mixer.clipAction(clip)
  action.play()

  const duration = Math.max(clip.duration, 1 / fps)
  const frames = Math.max(2, Math.round(duration * fps) + 1)
  const times = new Float32Array(frames)
  const valuesByBone = new Map(pairs.map((p) => [p.bone, new Float32Array(frames * 4)]))
  /** @type {Map<THREE.Object3D, THREE.Quaternion>} */
  const worldNow = new Map()
  const tmp = new THREE.Quaternion()
  const local = new THREE.Quaternion()

  for (let f = 0; f < frames; f++) {
    const t = (f / (frames - 1)) * duration
    times[f] = t
    mixer.setTime(t)
    sourceRoot.updateMatrixWorld(true)
    worldNow.clear()
    for (const p of pairs) {
      const parentWorld =
        worldNow.get(p.bone.parent) ??
        parentStaticWorld.get(p.bone) ??
        new THREE.Quaternion()
      let world
      if (p.src) {
        // delta = srcNow * srcRest^-1 ; target = delta * align * tgtRest
        world = rootRelQ(sourceRoot, p.src, new THREE.Quaternion())
          .multiply(p.srcRestWorldInv)
          .multiply(p.align)
          .multiply(p.tgtRestWorld)
      } else {
        world = parentWorld.clone().multiply(p.tgtRestLocal)
      }
      worldNow.set(p.bone, world)
      local.copy(tmp.copy(parentWorld).invert()).multiply(world).normalize()
      const arr = valuesByBone.get(p.bone)
      arr[f * 4] = local.x
      arr[f * 4 + 1] = local.y
      arr[f * 4 + 2] = local.z
      arr[f * 4 + 3] = local.w
    }
  }

  action.stop()
  mixer.uncacheRoot(sourceRoot)
  for (const [o, r] of srcRestLocal) {
    o.quaternion.copy(r.q)
    o.position.copy(r.p)
  }
  sourceRoot.updateMatrixWorld(true)

  const tracks = pairs
    .filter((p) => p.src)
    .map(
      (p) =>
        new THREE.QuaternionKeyframeTrack(
          `${p.bone.name}.quaternion`,
          times,
          valuesByBone.get(p.bone)
        )
    )
  return new THREE.AnimationClip(name, duration, tracks)
}
