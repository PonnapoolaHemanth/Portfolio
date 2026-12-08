Optional Custom 3D Character Model
=================================

You can drop a custom rigged character at:
  frontend/public/models/character.glb

Requirements if you provide character.glb:
- Format: binary glTF (.glb), scaled roughly ~1.7m tall with feet at y = 0, facing +Z or standard rig orientation.
- Optional animation clip names recognized automatically (case-insensitive substring match):
  * "Walk" (e.g., "Walk", "Walking", "walk_loop")
  * "Idle" (e.g., "Idle", "Standing", "idle")
- If character.glb is absent, the app automatically renders the built-in procedural humanoid character without errors.
