# Level 8 drop-in 3D models

Put GLB files here. Vite serves this folder at `/Level8Assets/`. The level keeps procedural houses if a file is missing.

## Houses (optional)

| File | Suggested use |
| --- | --- |
| `House1.glb` … `House6.glb` | Extra township houses on the sidewalks |
| `Clinic.glb` | Soweto clinic |
| `School.glb` | Primary school |
| `Spaza.glb` | Spaza landmark |
| `Home.glb` | Family house |

## Street vendors (optional)

| File | Suggested use |
| --- | --- |
| `Vendor1.glb` | Stall / table |
| `Vendor2.glb` | Stall / table |
| `StreetVendor.glb` | Vendor person or stall |
| `VendorCart.glb` | Fruit / vetkoek cart |

The game already plants corridor shops along the ridge sidewalks.

Brand lots: `shell3D.glb`, `engen3D.glb`, `KFC3D.glb` in this folder.
Named streets: Vilakazi Ridge (main), Clinic Road (east), School Road (west), Spaza Lane (east), Chris Hani Drive (west, KFC).

## Township life (level8Township.js)

| File | Use |
| --- | --- |
| `SpazaContainer.glb` | Container spaza, placed 3 times |
| `Tavern.glb` | Face-brick tavern on Clinic Road |
| `BreadTruck.glb` | Delivery truck on Spaza Lane (wheels named "Wheel*", optional "DoorOpen" action) |
| `BreadCrate.glb` | Crates the truck drops at the spaza door |
| `Dog.glb` | Rigged dog with Idle / Walk / Bark / Lie actions |

Model in metres, front facing Blender -Y. Full guide: docs/level8-blender-guide.md
Optional sounds in public/game audio/level8/: dog-bark.mp3, tavern-music.mp3

## Vehicles (level8People.js) — folder: vehicles/

| File | Use |
| --- | --- |
| `vehicles/Taxi.glb` (+ optional `Taxi2.glb`, `Taxi3.glb`) | Minibus taxis, parked and driving (wheels named "Wheel*" spin) |
| `vehicles/Car1.glb` … `Car6.glb` | Parked cars; a material named "Paint" is recoloured per car |

Guide: docs/level8-vehicles-blender-guide.md
