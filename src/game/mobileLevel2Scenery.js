import * as THREE from 'three'

const SHOP_PALETTES = [
  { wall: 0xc99b62, roof: 0x4c382b, sign: 0xffd54f },
  { wall: 0x8caa86, roof: 0x35463c, sign: 0xfff0a8 },
  { wall: 0xc97954, roof: 0x50342e, sign: 0xffdb72 },
  { wall: 0xa59b78, roof: 0x454239, sign: 0xd9edb1 },
]

export function createMobileLevel2Shop(sideSign, variant) {
  const palette = SHOP_PALETTES[variant % SHOP_PALETTES.length]
  const shop = new THREE.Group()
  const wall = new THREE.MeshStandardMaterial({ color: palette.wall, roughness: 0.9 })
  const roof = new THREE.MeshStandardMaterial({ color: palette.roof, roughness: 0.85 })
  const glass = new THREE.MeshStandardMaterial({
    color: 0x5f8792,
    roughness: 0.35,
    metalness: 0.08,
  })
  const sign = new THREE.MeshStandardMaterial({ color: palette.sign, roughness: 0.8 })
  const door = new THREE.MeshStandardMaterial({ color: 0x4e3b2d, roughness: 0.8 })
  const roadSide = -sideSign * 3.03

  const body = new THREE.Mesh(new THREE.BoxGeometry(6, 5, 4), wall)
  body.position.y = 2.5
  shop.add(body)

  const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.3, 4.4), roof)
  roofSlab.position.y = 5.15
  shop.add(roofSlab)

  const window = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.3, 2.2), glass)
  window.position.set(roadSide, 2.8, 0.35)
  shop.add(window)

  const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.1, 0.85), door)
  doorMesh.position.set(roadSide, 1.1, -1.05)
  shop.add(doorMesh)

  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.6, 2.7), sign)
  signBoard.position.set(roadSide, 4.25, 0)
  shop.add(signBoard)

  return shop
}

export function createMobileSowetoTowers() {
  const towers = new THREE.Group()
  const concrete = new THREE.MeshStandardMaterial({
    color: 0x89857c,
    roughness: 0.88,
  })

  for (const [index, sideSign] of [-1, 1].entries()) {
    const tower = new THREE.Group()
    const baseRadius = 5.8
    const topRadius = 4.4
    const height = 72
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(topRadius, baseRadius, height, 8),
      concrete
    )
    body.position.y = height / 2
    tower.add(body)

    const colors =
      index === 0
        ? [0x2d8e72, 0xf0c744, 0x3477a8, 0xe9e1d1]
        : [0xd45b47, 0x33928a, 0xf0c744, 0x587fb2]
    for (let band = 0; band < colors.length; band++) {
      const y = 13 + band * 14
      const radius = baseRadius - ((baseRadius - topRadius) * y) / height + 0.08
      const stripe = new THREE.Mesh(
        new THREE.CylinderGeometry(radius - 0.12, radius + 0.12, 2.2, 8),
        new THREE.MeshStandardMaterial({ color: colors[band], roughness: 0.75 })
      )
      stripe.position.y = y
      tower.add(stripe)
    }

    const mural = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 12, 3.2),
      new THREE.MeshStandardMaterial({
        color: index === 0 ? 0xf2bc3c : 0x4c9a89,
        roughness: 0.8,
      })
    )
    mural.position.set(-sideSign * (baseRadius + 0.1), 34, 0)
    tower.add(mural)
    tower.position.x = sideSign * 44
    towers.add(tower)
  }

  return towers
}
