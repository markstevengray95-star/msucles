# Brain Explorer — Phase 1 / Blender asset pipeline

## Run on Windows

1. Install Blender 4.2 LTS or a later compatible Blender 4.x version.
2. In GitHub Desktop, fetch and switch to `brain-explorer-blender`.
3. Open this `brain-explorer` folder and double-click `BUILD-BRAIN.bat`.
4. Wait for the success message and the generated folder to open. If the build fails, retain `build-brain.log`.

No separate Python installation is needed. First run downloads the source meshes. Do not publish an incomplete build. Open `generated/brain.blend` in Blender to review the full-resolution geometry, toggle the cortex and internal collections, and inspect alignment, names, and anatomy. Use `generated/brain.glb` for the web viewer only after review.

## Scientific scope and licensing

Source: Brain for Blender by Anderson Winkler, https://brainder.org/brain-for-blender/ (CC BY-SA 3.0 Unported). The source is MRI-derived, not a fabricated brain. The derived geometry must retain attribution and the same or compatible licence; the SPARK application code is separate. The generated manifest records source archive hashes and original source labels. Do not represent ventricular space meshes as solid brain tissue. Anatomical orientation, structure naming, alignment and missing structures require review. These are static, educational models, not clinical imaging. The source archive downloads and Blender execution have not yet been verified.

## Outputs

- `brain.blend` — editable full-resolution model.
- `brain.glb` — browser-oriented geometry with separate mesh objects and basic tissue materials.
- `brain-manifest.json` — geometry metadata, SHA-256 provenance and scope.
- `ATTRIBUTION.txt` — source and licence terms.

The build applies a single spatial normalization to all source objects; it does not independently centre them. A face budget limits large meshes for web use. The GLB is not automatically published or registered in the existing gallery.

## Next development gates

- Review the generated models and accurate anatomical orientation in Blender.
- Add separately selectable MRI atlas cortical regions, verified deep-structure names, cerebellum, brainstem, and missing structures.
- Improve materials with subtle baked texture detail and studio lighting; verify on school hardware.
- Add a browser viewer using existing Anatomy Lab Three.js controls, clipping, isolation and labels, then integrate into SPARK.
- Add separately validated neuron, action-potential and synapse simulations.

Current phase: asset builder authored; execution and anatomical review pending.

## Phase 3 — realistic tissue upgrade

After successfully building brain.blend, double-click UPGRADE-BRAIN.bat. It uses the existing MRI geometry offline and writes separate brain-realistic.blend, brain-realistic.glb and brain-realistic-manifest.json files in generated. Original files are preserved. Open OPEN-BRAIN.html and choose the upgraded GLB. Baked vertex colours must appear in every exported mesh primitive or the script reports an error. The colours are illustrative, not acquired from MRI. No anatomy or vessels are added in this upgrade. Blender execution and visual quality require desktop verification. If the upgrade fails, send upgrade-brain.log.

## Phase 5 — cerebral circulation

Run BUILD-CIRCULATION.bat (no downloads required) and then open OPEN-CIRCULATION.html. Choose generated/circulation/circulation.glb. This separate Blender model is an illustrative reconstruction, not registered to the MRI data. It shows named cerebral arteries, communicating pathways, venous drainage and a magnified parallel capillary bed. The viewer animates biconcave red cells along embedded centerlines, with wall transparency, pause, speed, selection, isolation and optional educational colours. The flow speeds are arbitrary, with no fixed direction assigned to communicating arteries. This is not a continuous haemodynamic simulation. Desktop build and visual testing remain outstanding. If the build fails, send build-circulation.log.

## Phase 10 — neural network lab

Open START-EXPLORER.bat and select Neural network lab. OPEN-NETWORK.html reuses the generated Blender pyramidal neuron geometry from neurons.glb, with schematic edges and a five-neuron deterministic leaky integrate-and-fire circuit. Presets and manual pulses demonstrate spatial and temporal summation, inhibition and refractory behaviour. The voltage graph and raster update with simulated time. Use the 2D schematic if WebGL is unavailable. Core model tests: run `node -e "require('./brain-explorer/neural-circuit.js'); console.log(NeuralCircuit.tests())"` from the repository root. Tests cover single subthreshold input, coincident and repeated inputs, inhibitory cancellation, refractory behaviour, periodic firing, and reset. This is an illustrative circuit, not measured cortical connectivity or realistic ion-channel kinetics. Full browser testing remains outstanding. No additional Blender asset generation is needed.

## Phase 11 — brain-to-body pathways

The published Blender pathway asset contains 32 mesh components and four signal routes. Open START-EXPLORER.bat and choose Brain-to-body pathways. Compare withdrawal reflexes, touch perception and voluntary movement; interrupt sensory, ascending, descending, local relay or motor pathways. Students can make predictions and check them after completing the trial. Run `node brain-explorer/test-body-pathways.cjs` from the repository root to verify all 96 experiment/interruption combinations. All passed in code-level testing. The Blender model is schematic and not MRI-registered; timing is illustrative. Full browser testing and verification of SPARK integration remain outstanding.

## Phase 13 — tissue material overhaul

The shared `tissue_finish.py` module adds seamless packed tangent-space normal textures, tissue-specific roughness, and subtle native Blender subsurface scattering. The MRI brain retains its original anatomical source labels and positions and gains a wider illustrative tissue-colour palette. Ventricular space meshes deliberately receive no tissue microtexture. Neurones, myelin, vessels, synaptic structures and the schematic body pathways receive appropriate material profiles without geometry changes. The normal textures are analytic procedural detail, not microscopy or measured tissue texture. Subsurface scattering is for Blender only; the web uses glTF PBR roughness, vertex colour (where applicable), and packed normal maps.

GitHub regenerates the models when the shared module changes. Export validation requires embedded normal maps and texture coordinates; all regenerated assets must also pass Chromium render and interaction smoke tests before being committed to `web-assets`. Existing published assets remain unchanged on a failed build. Source MRI attribution and licence remain mandatory. No manual Blender step is required. Review screenshots for appearance and seam artifacts before updating the SPARK source pin; full classroom-device visual review remains necessary.

## Phases 14–15 — unified studio rendering and interface

All six viewers now share `anatomy-studio-ui.js`. The rendering rig uses a procedural studio environment (no external HDR image), key/fill/rim lights, ACES tone mapping, adjustable exposure and background, and optional PCF soft self-shadows in High mode. Balanced is the default; Low caps pixel ratio and disables environment reflections and shadows. These settings are shared locally across modules. Ambient occlusion is not implemented as a screen-space effect in this release; native Blender subsurface scattering does not transfer to glTF. Each viewer keeps its existing scientific controls and model data. The common header provides a six-module selector, a return link, and consistent display settings. Embedded SPARK navigation returns to its native hub. Chromium regression tests exercise the lighting, quality, exposure, background and reset controls in addition to the original model tests. Actual visual quality and classroom-device performance still need review.

## Phase 16 — journey through biological scales

Open `OPEN-SCALE.html` (or select Journey through scales). Seven levels reuse the published pathway, MRI atlas, pyramidal neurone and synapse GLBs. Within a dataset the camera moves towards the chosen structure; between datasets an explicit fade changes to the new model in the same viewport. A scale indicator and scope notice distinguish MRI-derived anatomy from schematic cellular and molecular reconstructions. Students can choose a cortical region, jump directly to a level, move backwards, disable animated transitions, reset the camera and open the full interactive module. Only the active model and the next model during transitions are retained; replaced geometries, materials and textures are disposed. No new Blender generation is required. This is an educational multiscale journey, not continuous physically calibrated zoom or microscopy registered to a single specimen. Dense neural tissue is reserved for Phase 17. The browser suite now checks the complete traversal and return journey.

## Phase 17 — immersive microscopic tissue

`build_tissue.py` produces a deterministic Blender teaching scene with 120 simplified neurones, 240 synthetic directed connections, 20 astrocytes and five schematic capillary segments. Existing Phase 13 normal maps and tissue finishes are applied. `OPEN-TISSUE.html` supports cell selection, local neighbourhood and isolated-cell views, layer toggles, a non-repeating tracked signal route of up to ten connections, pause/step/reset and optional camera tracking. The multiscale journey now has eight levels, inserting synthetic tissue between the MRI atlas region and an individual pyramidal neurone. This is not observed histology, reconstructed connectomics, measured firing or real tissue density; capillary segments do not constitute a flow model. The Blender workflow exports and validates the GLB (48 MiB maximum), then tests all eight explorers in Chromium before publishing assets. No local Blender generation is necessary. Browser and visual verification of the new generated tissue remain required.

## Phase 18 — advanced virtual dissection

The brain atlas now uses `brain-dissection.js` to remove individual source structures or cortical/internal layers, separate structures radially, drag a structure in the camera plane and undo/redo dissection actions. Reassemble restores original mesh transforms and clears dissection removals. Section controls allow two oblique rotations and reversing the retained side. Clipping remains an open geometric cut, not a filled tissue section or clinically oriented MRI slice. All edits are reversible display operations; original source anatomy, labels and Blender assets remain unchanged. Chromium regression checks exercise layer removal, undo/redo, exploded transforms and exact restoration, and oblique plane reversal. Manual drag and classroom-device visual review remain necessary. No additional Blender generation is required.

## Phase 19 — interactive MRI viewer

`prepare_mri.py` downloads the TemplateFlow ICBM 152 2009c asymmetric T1w 2 mm population-average MRI and its licence, verifies RAS orientation and voxel spacing, records source and output SHA-256 digests, and creates an 8-bit intensity volume (display-only quantisation). `OPEN-MRI.html` renders three linked orthogonal slices with shared crosshairs, coordinate readout, contrast/brightness, keyboard and pointer navigation, and synchronized 3D slice planes from the same volume. The separate Blender anatomy atlas is not registered to this template; no anatomical overlay, diagnostic measurement or patient data is implied. GitHub's dedicated MRI workflow generates the assets and requires Chromium regression tests before publishing. No local Blender generation is required. Source copyright notice and references appear in the viewer and accompanying assets.

## Phase 20 — functional brain activity

`OPEN-FUNCTION.html` uses the existing MRI-derived anatomical GLB and `functional-brain.js` to illustrate seven activities: reaching, object recognition, hearing, speech, reading, episodic recollection and calculation. Students can highlight all example regions or inspect one group, hide surrounding anatomy, optionally display dashed illustrative relationships, pulse highlights, focus the camera and reveal a learning explanation. All scenario labels were checked against the published atlas manifest. The teaching walkthrough is not a time-resolved neural firing sequence; colours are not measured fMRI values, functional boundaries, quantified activity or verified tractography. References are provided in the viewer. No new Blender geometry is needed. The Chromium suite covers every activity and its controls; new browser results must pass before release. The SPARK integration branch still needs the updated source pin and additional asset allowlist and hub entries before production deployment.

## Phase 21 — molecular synapse overhaul

The Blender builder adds 28 molecular-detail meshes: phospholipid bilayer strips, symbolic SNARE four-helix bundles and synaptotagmin domains, fusion pores, separate tetrameric AMPA and pentameric GABA-A receptor representations and mitochondrial cristae. Existing synapse geometry and educational kinetics are preserved. The viewer offers a molecular-detail toggle, stage timeline scrubbing, close-up focus, visible fusion pore markers and illustrative postsynaptic ion motion. Calcium-channel blockade prevents the triggered transmitter release and graded potential in this simplified experiment. These are symbolic, not atomically resolved structures; the cleft, lipid arrangement, pore geometry and timings are not to scale. Molecular reference: https://www.ncbi.nlm.nih.gov/books/NBK10843/. Automated Blender export checks require all 28 details, then Chromium exercises both receptor variants, ion flow, blockade and the legacy display toggle before asset publication. No local Blender generation is needed. New asset rendering and the SPARK source-pin update remain release gates.

## Phase 22 — glial cells and microcirculation

`build_neurovascular.py` generates an independent cutaway capillary teaching model with endothelial cells, tight junctions, basement membrane, pericytes, astrocytes and end-feet, an oligodendrocyte supplying two axons, myelin, microglia and symbolic glucose transporters. `OPEN-NEUROVASCULAR.html` provides selectable structures, layer visibility and focus, animated intraluminal red blood cells and qualitative oxygen, glucose and large hydrophilic tracer investigations with intact or illustratively disrupted junctions. The model does not predict permeability, pharmacology, perfusion or disease outcomes; geometry and particle scale are symbolic. The generation workflow exports the new GLB and tests all six transport combinations in Chromium before publication. No manual Blender generation is needed. Phase 21 and 22 assets require successful generation and browser validation before the SPARK integration pin is updated.

## Phases 23–26 — whole-body, conditions, challenges and narrated tours

`OPEN-BODY.html` switches between existing independent nervous, muscular and skeletal system models and the enlarged animated signal-pathway model. `OPEN-CONDITIONS.html` offers qualitative comparison examples for MS, Parkinson’s, Alzheimer’s, ischaemic stroke and epilepsy, not diagnostic or clinical simulations. `OPEN-CHALLENGES.html` includes 12 original questions with identification, ordering, choice, hints, feedback and missed-question retry; results are session-local, not SPARK teacher analytics. `OPEN-SCALE.html` now includes guided tours through its eight existing levels, with three teaching routes and 17 stops in `anatomy-tours.js`. Narration is opt-in through the browser speech synthesis API and restricted to installed local English voices; no cloud speech service is required. Captions and recall questions are always usable even without a compatible voice. Learners choose the pace; moving to a new stop or exiting cancels audio. Tests validate tour data and exercise navigation, captions, answer reveal and speech fallback. Audible quality must be checked on the target device; the latest full browser suite remains a release gate.
