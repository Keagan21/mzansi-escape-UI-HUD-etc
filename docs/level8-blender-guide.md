# Level 8: Building the township in Blender

The goal is to move Level 8 away from "Roblox": no more flat, saturated, perfectly clean boxes. A real kasi street looks lived in. Zinc is rusty, paint is faded and patched, signs are hand-painted, and every yard has plastic chairs, crates, a Jojo tank and a washing line.

The game already has stand-ins for every model below. When you export a `.glb` with the right file name into `public/Level8Assets/`, the game swaps your model in automatically. If a file is missing, the stand-in stays, so you can do one model at a time.

---

## 1. The models the game is waiting for

| File (exact name) | What it is | Real size | Front faces |
| --- | --- | --- | --- |
| `SpazaContainer.glb` | Shipping-container spaza with a barred serving hatch | 6.06 × 2.44 × 2.6 m | Hatch side |
| `Tavern.glb` | Face-brick tavern with a zinc veranda and stoep | ~10 × 9 m with stoep | Door / veranda |
| `BreadTruck.glb` | Box truck delivering bread | ~6.6 × 2.3 × 3.4 m | Cab |
| `BreadCrate.glb` | Plastic bread crate with loaves | 0.6 × 0.45 × 0.4 m | Any |
| `Dog.glb` | Kasi mongrel ("pavement special"), rigged | ~0.95 m long, 0.55 m at shoulder | Nose |

Positions are set in [src/game/level8Township.js](../src/game/level8Township.js) (`TOWNSHIP_SPAZAS`, `TOWNSHIP_TAVERN`, `TOWNSHIP_DOGS`). The game places, rotates and adds collision for you. You only model the object.

---

## 2. Scene setup (do this once)

1. **Units:** Scene Properties → Units → Metric, Unit Scale `1.0`. 1 Blender unit = 1 metre. The game keeps your real size, and only rescales a model that is more than 2× off.
2. **Facing:** model the front of every object pointing at **-Y** (Blender's "Front" view, numpad 1, looks at it). The glTF exporter turns -Y into the game's forward direction.
3. **Origin:** put the origin at the **bottom centre** of the object (on the ground, Z = 0). The game re-centres anyway, but this keeps your Blender scene sane.
4. **Apply transforms** before export: select all → Ctrl+A → All Transforms. Unapplied scale is the most common reason a model shows up tiny, huge or sideways.

---

## 3. Phone budgets (important)

The game runs on Android phones. On phones it already turns off shadows and lowers resolution, so a heavy model will stutter.

| Model | Triangles | Textures | Materials |
| --- | --- | --- | --- |
| Spaza container | ≤ 3,000 | one 1024² atlas | ≤ 3 |
| Tavern | ≤ 6,000 | one or two 1024² | ≤ 4 |
| Bread truck | ≤ 5,000 | one 1024² | ≤ 4 |
| Bread crate | ≤ 400 | shares the truck atlas or 256² | 1 |
| Dog | ≤ 3,000, ≤ 30 bones | one 512² | 1 |

Check triangle counts with Overlay → Statistics. If you sculpt or download something heavy, use a **Decimate** modifier (Collapse, ratio 0.2–0.5) and bake the detail into a normal map (section 5).

**Few materials matter more than few triangles.** Every material is a separate draw call. Put all the spaza's textures in one image (an atlas) and use one material.

---

## 4. What makes it look real and not "Roblox"

The low-poly stand-ins look like toys because of **flat colour, sharp perfect edges and no wear**. Fix those three things and simple shapes start to read as real.

1. **Bevel edges.** Add a Bevel modifier (0.01–0.03 m, 2 segments, Limit Method: Angle) to walls, containers and crates. Real edges catch light. Perfect 90° edges look like toy blocks.
2. **Textures, not colours.** Never ship a material that is only a colour. Use photo textures (free CC0 from ambientCG.com or Poly Haven) for:
   - corrugated iron (zinc), rusted and painted
   - face brick (the red-brown brick of Soweto houses and taverns)
   - plaster with damp stains, concrete, dirt
3. **Dirt and wear.** Add rust streaks under every bolt and roof edge, faded paint, mud splashed up the bottom 30 cm of walls and truck sides, and chipped paint on burglar bars. In Blender: Texture Paint mode, a dark brown brush at low strength, painted along the bottom and under edges.
4. **Hand-painted signs.** Spaza and tavern signs are usually painted by hand on board or the wall itself. Make the lettering slightly uneven and the paint a bit faded. Paint it in Krita/Photoshop/GIMP and use it as an image texture on a plane.
5. **Imperfection.** Rotate things a few degrees, sag the washing line, let one sheet of zinc be a different colour, add a patched panel. Nothing in a kasi is perfectly straight.
6. **Muted, real colours.** Use faded versions of the colours: sun-bleached blue, chalky green, washed-out red. Avoid pure saturated RGB colours.
7. **Roughness variation.** Wet zinc is shiny, dry brick is matte. In the Principled BSDF, set Roughness from a texture (or at least different values per material). Metal parts get Metallic ~0.6.

### Details that say "South African township"

- **Spaza:** burglar bars over the hatch, propped-up zinc flap as an awning, chalkboard prices (Bread R18, Amagwinya R3, Loosies, Airtime), cold-drink fridge visible inside, plastic chair for the owner, a paraffin container.
- **Tavern:** face-brick walls, zinc veranda on steel poles, plastic chairs and round tables, stacked beer crates, a braai drum (half oil-drum on legs), a big speaker on the stoep, string lights, "No credit" painted on the wall.
- **Bread truck:** white box truck, painted bread branding on the sides (use an invented bakery, not a real brand), roller door at the back, mud on the lower panels, dented bumper.
- **Dogs:** thin, short-haired mixed breeds in tan, black, brindle and patchy colours. Ears half-up. Not fluffy cartoon dogs.

---

## 5. Texturing workflow (simple version)

1. **UV unwrap:** Edit Mode → select all → U → Smart UV Project (angle 66, island margin 0.02).
2. **Materials:** Principled BSDF with Image Texture → Base Color, plus a Roughness map and a Normal map (through a Normal Map node) if you have them.
3. **Bake to one atlas** (when you have several materials):
   - Make a new 1024×1024 image and a second UV map for it.
   - Render engine Cycles → Bake → type **Diffuse** (untick Direct/Indirect, keep Color).
   - Optionally also bake **Ambient Occlusion** and multiply it into the colour. Baked AO is the single biggest cheap win for realism, because the game has no real-time shadows on phones.
   - Replace all materials with one material using the baked image.
4. **Normal map** from a high-poly version: bake type Normal, Selected to Active, small extrusion. This keeps bolts, corrugation ridges and brick bumps visible on a low-poly mesh.

---

## 6. Special rules for animated models

### Bread truck (`BreadTruck.glb`)

- Name each wheel object with **"Wheel"** in the name (`Wheel_FL`, `Wheel_FR`, `Wheel_RL`, `Wheel_RR`). The game spins anything named like that. Put each wheel's origin at its centre (Object → Set Origin → Origin to Geometry) so it spins in place.
- Optional: add an action named **`DoorOpen`** that rolls the back door up (about 1 second). The game plays it forward when the truck stops at the spaza and backward when it leaves. Without it, the truck still works and the door just stays shut.
- The game drives the truck itself. Don't animate the body moving.

### Dog (`Dog.glb`)

Rig the dog with an Armature (Rigify's quadruped meta-rig works, or a simple custom one under 30 bones). Then make these **actions**. The game looks for these words in the action names:

| Action name contains | Used when | Tips |
| --- | --- | --- |
| `Idle` | standing, watching | slow breathing, tail wag, head turns |
| `Walk` (or `Trot`) | wandering / trotting to you | 0.6–0.8 s loop, in place (no root motion) |
| `Bark` | barking at you or the truck | ~0.4 s: head jerks up, jaw opens, front legs brace |
| `Lie` (or `Rest`, `Sleep`, `Sit`) | resting in the sun | lying down, slow breathing |

Missing actions fall back to `Idle`. Animate **in place**: the game moves the dog. In the NLA editor, press "Push Down" on each action (or tick the fake-user shield) so every action gets exported, not just the active one.

Free shortcut: Mixamo has no dogs, but Sketchfab and Quaternius have CC0/CC-BY rigged low-poly dogs you can re-texture. Check the licence and credit the author in `Characters/License.txt`.

---

## 7. Exporting

File → Export → **glTF 2.0 (.glb)**:

- Format: **glTF Binary (.glb)**
- Include: Selected Objects only (select the model and, for the dog, its armature)
- Transform: **+Y Up** ✔
- Data → Mesh: Apply Modifiers ✔, UVs ✔, Normals ✔
- Data → Material: Export; Images: **JPEG** for colour textures (much smaller), keep PNG only for textures that need transparency
- Animation (truck/dog only): Animation ✔, Group by NLA Track ✔, Always Sample Animations ✔
- Compression: leave Draco **off** in Blender. Run the project optimiser afterwards instead (below).

Save straight into `public/Level8Assets/` with the exact file name from section 1.

### Shrink it for phones

From the project folder:

```bash
node scripts/optimize-glbs.mjs --ratio=0.5 --tex=1024 public/Level8Assets SpazaContainer.glb Tavern.glb BreadTruck.glb
```

This compresses geometry and resizes textures. Aim for **under 800 KB per model**. Don't run it on `Dog.glb`, because simplifying can break the rig; keep the dog light in Blender instead.

---

## 8. Testing your model

1. `npm run dev`, start Level 8.
2. Find your model:
   - Spazas: west of spawn (Mama Thandi's), Spaza Lane south side (Sizwe Tuckshop), School Road west end (Kasi Corner)
   - Tavern: north side of Clinic Road
   - Bread truck: Spaza Lane, stopping at the Spaza Shop door
   - Dogs: along Vilakazi Ridge, and a friendly one outside Home
3. If it doesn't appear, open the browser console (F12). A failed load means a wrong file name or a broken export. The stand-in stays visible when loading fails.
4. Wrong way round? Rotate it 180° on Z in Blender, apply rotation, export again.
5. Before the Android build: `npm run build` then `npx cap sync android`, and test on a real mid-range phone, not just your PC.

---

## 9. Sounds (optional)

Drop these into `public/game audio/level8/` to replace the synthesized versions:

| File | Sound |
| --- | --- |
| `dog-bark.mp3` | a single bark, ~0.3 s, no silence at the start |
| `tavern-music.mp3` | a seamless amapiano/kwaito loop (use music you have rights to) |

Freesound.org has CC0 dog barks. Keep them short and mono; the game sets the volume by distance.

---

## Suggested order

1. **SpazaContainer**: a box with a hatch, the easiest win, used 3 times.
2. **BreadCrate**: tiny, good practice for UV + texture.
3. **Tavern**: the biggest visual upgrade.
4. **BreadTruck**: wheels named, then the door action.
5. **Dog**: rigging and animation are the hardest part, so do it last.

After these, the next biggest realism upgrade is replacing the background houses in `level8City.js` with 3–4 house models (RDP house, matchbox house, backyard shack, Jojo tank), then letting phones load the detailed shop models.
