# GOLDEN ROUTES — replaceable city assets

Six original starter illustrations are installed under `public/assets/cities/` and shown by the city scene UI. Replace the files with your own art while keeping the filenames.

| City | Asset filename | Suggested custom content |
|---|---|---|
| Yangon | `city-yangon.svg` | Cargo cranes, river ferries and busy market lanes |
| Mandalay | `city-mandalay.svg` | Craft workshops and bustling merchant stalls |
| Bagan | `city-bagan.svg` | Brick pagodas rising above dusty trade paths |
| Pathein | `city-pathein.svg` | Rice boats and colorful umbrella workshops |
| Taunggyi | `city-taunggyi.svg` | Tea gardens, cool hills and mountain produce |
| Mawlamyine | `city-mawlamyine.svg` | Fishing boats, seafood stalls and coastal cargo |

## Replacing art
1. Replace the city SVG file with your PNG, JPG, WebP or SVG (keep the filename, or edit the asset registry in `src/game/CityScene.tsx`).
2. Use landscape 16:9 (960×540 or larger). The scene uses `object-fit: cover`.
3. GLB is not yet rendered in the current city-scene component. Model placeholders are reserved in `public/assets/models/cities/`, `characters/`, `props/`, and `vehicles/`. Add your models there as you build the future 3D renderer.
4. Artwork is starter vector illustration—not photorealistic or final 3D art. You can freely replace it.

## Model asset naming convention (reserved)
- `models/cities/<city-id>.glb` — city environment
- `models/characters/<npc-id>.glb` — character models
- `models/props/<prop-id>.glb` — homes, shops, furniture, warehouses
- `models/vehicles/<vehicle-id>.glb` — transport models
