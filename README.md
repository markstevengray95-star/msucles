# Avian Anatomy Studio V4

Interactive anatomy and biomechanics explorer with a shared procedural mesh library and editable Blender asset workflow.

## Windows desktop
Clone this repository using GitHub Desktop. Run `BUILD_IN_BLENDER.bat` to generate mesh data, the standalone web app, and an editable `.blend` asset gallery. The script requires Blender installed locally and clears the scene when run inside Blender. Open the generated `avian_anatomy_assets.blend` to edit the assets.

The generated app is `avian_anatomy_studio.html`; it uses the existing Three.js and Tailwind CDNs. The mesh library is generated from source, not a species-specific scan. The circulation and movement are educational approximations. Blender edits do not automatically propagate back into the web app. Native Blender and live browser rendering have not yet been tested in this environment.
