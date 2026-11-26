# Level 8: Designing taxis and cars in Blender

Level 8 currently borrows its vehicles from other levels (the Level 1 taxi and the Level 2 cars). When you export your own model into the folder below with the right name, the game uses yours instead. If a file is missing, the old model stays, so you can do one vehicle at a time.

General Blender setup (units, texturing, baking, exporting) is in [level8-blender-guide.md](level8-blender-guide.md). This guide covers what is specific to vehicles.

---

## 1. File names and where they appear

Save into `public/Level8Assets/vehicles/`:

| File | Used for | How many on the street |
| --- | --- | --- |
| `Taxi.glb` | minibus taxis, parked and driving | 10 in total |
| `Taxi2.glb`, `Taxi3.glb` | optional extra taxi designs, mixed in with `Taxi.glb` | |
| `Car1.glb` … `Car6.glb` | parked cars along the kerbs | 7 in total, repeated in turn |

With one taxi file, every taxi uses it. With two or three, the game alternates them down the street. The same goes for cars.

---

## 2. Scene setup

1. **Units:** Metric, unit scale 1.0, so 1 Blender unit = 1 metre. The game keeps your real size. It only rescales a model that is badly off, for example one built in centimetres.
2. **Front faces −Y** (Blender's Front view, numpad 1, should look at the bonnet / nose).
3. **Origin at the bottom centre**, with the tyres resting on Z = 0.
4. **Apply all transforms** before export: select all → Ctrl+A → All Transforms.

### Real sizes to aim for

| Vehicle | Length | Width | Height |
| --- | --- | --- | --- |
| Minibus taxi | 5.3–5.4 m | 1.9 m | 2.1–2.3 m |
| Small hatchback | 3.8–4.0 m | 1.65 m | 1.45 m |
| Sedan | 4.3–4.5 m | 1.7 m | 1.45 m |
| Bakkie (pickup) | 5.0–5.3 m | 1.8 m | 1.75 m |
| Old panel van | 4.6–4.9 m | 1.8 m | 1.95 m |

Use the default cube as a size reference: scale it to these dimensions in the N panel and model inside it.

---

## 3. Wheels (important for the driving taxis)

The game spins any object whose **name starts with `Wheel`** on the moving taxis.

1. Make each wheel a **separate object**: `Wheel_FL`, `Wheel_FR`, `Wheel_RL`, `Wheel_RR`.
2. Put each wheel's **origin at the centre of the wheel**: select the wheel → right-click → Set Origin → Origin to Geometry.
3. The wheel must roll around **Blender's X axis** (the left–right axle). If your wheels point along Y, rotate them 90° and apply rotation.
4. If a wheel is made of several parts (tyre, rim, hub cap), either join them into one object (Ctrl+J), or parent them under an Empty called `Wheel_FL`. Don't give every sub-part a "Wheel" name.

The rolling speed is worked out from the wheel's height, so real-sized wheels (about 0.6–0.7 m across) roll at the right rate.

---

## 4. Materials (keep it to 3 or 4)

| Material name | What it is | Notes |
| --- | --- | --- |
| `Paint` | the body colour | **Cars only:** every parked copy gets its own colour (white, maroon, navy, grey, black, sand, bottle green, orange, silver). Make the `Paint` base colour **white**, or use a light greyscale dirt texture, because the game tints it. |
| `Glass` | windows | Opaque, very dark blue-grey, roughness ~0.1, metallic ~0.3. Don't use transparency: it's slow on phones and looks glitchy. |
| `Trim` | bumpers, grille, rubber, tyres | Dark grey / black, roughness ~0.8 |
| `Lights` | headlights / tail lights | Set Emission in Blender (strength 1–3). glTF exports it and the lights glow in the game. |

Taxis are not tinted, so paint the taxi's real colours and decals into its texture.

### Phone budgets

| Vehicle | Triangles | Textures |
| --- | --- | --- |
| Taxi | ≤ 8,000 | one 1024² atlas |
| Car | ≤ 5,000 | one 512² or 1024² atlas |

There are 17 vehicles on screen, so this matters more than for the buildings.

---

## 5. How to model one (simple workflow)

1. **Reference:** take your own photos of real taxis and cars from the side, front and back. Add them as background images (Add → Image → Reference) in the side and front views.
2. **Block out the body** from a cube scaled to the real size. Add a **Mirror modifier** on X so you only model one half.
3. **Shape it** with loop cuts (Ctrl+R) and by moving edges to follow the photo: the bonnet slope, windscreen angle, roof line and the tall flat sides of a minibus.
4. **Wheel arches:** add a cylinder at each wheel position, use it with a **Boolean** (Difference) to cut the arch, then apply and clean up.
5. **Windows:** inset the window faces (I), push them in slightly, and give them the `Glass` material.
6. **Details** that sell it: bumpers, mirrors, door seams (one loop pushed in), door handles, a number plate, mud flaps. For a taxi, add the sliding side door seam.
7. **Bevel** the main body edges (Bevel modifier, 0.02–0.04 m, 2 segments, Limit Method: Angle) and apply it before export.
8. **Wheels:** cylinder with 16–20 sides for the tyre, an inset for the rim. Duplicate it for all four and name them (section 3).
9. **Apply the Mirror modifier**, UV unwrap (Smart UV Project), and texture or bake as in the main guide.

---

## 6. Making them look South African (not "Roblox")

**Minibus taxis**
- A white or cream body with coloured stripes or decals along the sides. Make up your own route-company name or slogan; South African taxis often carry sayings painted on the back.
- Tinted windows, a route sign or destination board in the windscreen corner, a sliding side door, and a roof that is often slightly scuffed.
- Wear and tear: dust on the lower third, a slightly mismatched door or bumper panel, rust starting at the wheel arches, worn tyres.

**Cars on a kasi street**
- An old boxy hatchback (the classic township runabout), a small sedan, a double-cab bakkie, maybe an old panel van, and one car on bricks with a wheel missing (make it a separate `Car` file).
- Faded paint, a slightly dented panel, mismatched hubcaps, aftermarket rims, a "for sale" sign on a back window.

**Keep it original:** design your own vehicle shapes and badges inspired by South African taxis and cars. Don't copy a real manufacturer's logo, badge or exact body design. It keeps the game safe to publish, and your own design will look more distinctive anyway.

---

## 7. Export and test

1. Select the vehicle (all parts, including wheels) → File → Export → glTF 2.0 (.glb).
2. Format: glTF Binary. Include: Selected Objects. Transform: +Y Up ✔. Mesh: Apply Modifiers ✔. Materials: Export, images as JPEG. (No animation is needed.)
3. Save to `public/Level8Assets/vehicles/` with the exact name (`Taxi.glb`, `Car1.glb` …).
4. Shrink it for phones: `node scripts/optimize-glbs.mjs --ratio=0.6 --tex=1024 public/Level8Assets/vehicles Taxi.glb`
5. `npm run dev` → Level 8:
   - parked taxis line both kerbs of Vilakazi Ridge
   - moving taxis drive both lanes of Vilakazi Ridge, Clinic Road and Chris Hani Drive (check the wheels turn)
   - parked cars are along the kerbs, and one is on Clinic Road
6. Facing the wrong way? Rotate 180° around Z in Blender, apply rotation, export again. Wheels spinning the wrong way or wobbling? Check the wheel origin is at its centre and the axle is along X.
