# Brain Explorer V2 — Phase 29 audit and architecture contract

## Baseline

Source baseline `8286bfeb6ae1bd39432c481526ebadb95e20005c`. GitHub Actions run 47333105672 succeeded on the 14-module browser regression. SPARK integration preview `revision-2ssgm0ohh-m-dff0.vercel.app` (commit `d0fff39515dee5b9097e4cb4a7d02020c4fa5293`) is READY. The audit does not change these working pages or production.

## Findings

- All 14 OPEN-*.html viewers own their own WebGLRenderer and camera. The shared anatomy-studio-ui.js manages lighting, quality and navigation, but its singleton init prevents multiple scenes using it independently. The scale explorer replaces and disposes entire assets between stages.
- Brain atlas: 102 source-labelled meshes (70 cortical parcels and 32 internal labels), 17,876,580-byte base GLB and 37,611,068-byte realistic GLB. These are alternative exports, not two superposed layers. Existing registration compares cortical vertices per hemisphere; 2 review warnings, no rejected parcels. No full cerebral white matter tissue volume and no tractography.
- Circulation: 40 schematic vessel paths including a separate capillary example. Not registered to MRI-derived atlas.
- Neurones: 239 objects across motor and pyramidal models; part IDs repeat across meshes. Do not use a part ID as a unique object key.
- Synapse: 65 objects, including 28 additional molecular details. Tissue: 385 objects, including 120 neurones and 240 illustrative connections. Neurovascular: 88 objects in 11 part groups. These are independently generated synthetic environments, not sampled from the MRI atlas.
- Pathways: 32 objects and 4 schematic routes. Body neural, muscular and skeletal models are independent.
- MRI: MNI152 2009c, 97×115×97 voxels, 2 mm RAS spacing. Not registered to the atlas. Its voxel-to-RAS affine must be preserved. No claim of same specimen.
- Current scripts use different metadata keys, mesh-picking rules, local fit, and separate animation clocks. Path JSON for circulation, neurones, tissue and body pathways already uses glTF display coordinates; applying the Blender-to-glTF conversion twice is wrong.

## Architecture for Phase 30

Use one native SPARK brain workspace, one WebGLRenderer, and one persistent organ scene/camera. Add bounded subviews in the same canvas via scissor rendering (or a single focused view on narrow screens). Each subview owns its camera and coordinate frame; controls route only to the active viewport. An organ-level selected parcel can anchor a labelled magnification connector, not a claim that a synthetic tissue sample comes from that parcel.

Separate the responsibilities:

1. Catalogue: unified-catalogue.json is the initial asset/feature registry. Every asset has a scale, frame and registration status. Every legacy investigation has an explicit route and feature inventory.
2. AssetManager: lazy fetch and validate GLBs, deduplicate in-flight requests, provide loading/error/retry status, release unused resources with ownership tracking. Start with the atlas only; load tissue, neurones, synapse and neurovascular views on demand. Never instantiate all fourteen renderers.
3. MetadataAdapter: preserve source_label, structure_id and original extras; make unique per-mesh IDs from asset key and stable node index. Group display names and region/part filters are separate. Transform path points with the owning model matrix when displayed in a different presentation frame.
4. LayerStore: per-layer visibility/opacity, multi-selection, isolated-set, restore snapshot; transparent surfaces do not mutate another layer's shared material. Preserve anatomical transforms and use separate reversible presentation transforms for exploded views.
5. ViewManager: main organ camera, linked magnification panels for tissue, neurone and synapse; independent scene roots and fit bounds. One focus action, return-to-brain, show all, back navigation, responsive layout. Render independent vascular model in a labelled panel pending Phase 31 registration. Never place huge neurones inside the organ as if to scale.
6. Simulation adapters: preserve existing signal-lab, neural-circuit, body-pathways, functional-brain, anatomy-challenges and anatomy-tours logic. Extract rendering/controls incrementally; explicit mount/unmount/pause, one animation scheduler, deterministic model time independent of frame rate.
7. Release compatibility: keep all 14 legacy routes intact until equivalent interactions pass. SPARK links must use same-origin assets, not external embedded sites. Integrate new workspace behind a new entry point initially.

## Acceptance gates for next phases

- Phase 30: main atlas and at least tissue/neurone/synapse magnification panels simultaneously accessible in one workspace, exactly one renderer, select/fit/reset, no forced navigation, clear registration labels, useful missing-asset error and retry.
- Phase 31: reviewed spatial transforms and provenance for any additional organ overlays; no registration based purely on visual similarity or arbitrary bounding box matching.
- Phases 32–38: visual refinements preserve metadata, original anatomy, licensing and existing valid simulation mechanics. Tractography remains explicitly unavailable until a suitable licensed dataset is verified.
- Phases 39–44: independently toggle, isolate, restore, adjust opacity, compare, dissect and animate across scales; all original teaching features checked, school laptop performance measured, full browser suite and deployment checks passed.

## Verification

The release audit now checks the catalogue's 14 investigation routes, model and script dependencies, unique asset identities and required registration distinctions. Phase 29 is an architecture audit, not a new rendered application. Realistic model changes and the new shared renderer begin in later phases.

## Phases 30–31 — implementation and registration gate

`OPEN-UNIFIED.html` creates one renderer and independently controlled scissor-rendered views for the MRI-derived brain, tissue, neurones and synapse. Desktop defaults to simultaneous views; narrow screens use a single focused view. Assets load sequentially with per-view retry. Selection, isolation, layer visibility and opacity, camera fitting and restoration are implemented. Optional independent circulation, neurovascular and pathway views are accessible without navigating away. Existing investigations remain linked as separate legacy pages; their simulation logic is not yet migrated. Geometry and textures are unchanged. `unified-frames.js` validates the cortical registration report, MRI voxel-to-RAS affine and layer classifications, and blocks cross-frame overlays. Atlas alignment remains provisional with two cingulate review warnings. No new atlas-to-vascular or MRI spatial transform has been established, and tractography is unavailable. True organ overlays require compatible licensed data and independently reviewed registration. Automated audit and Chromium tests exercise the architecture and visibility/selection controls; the current release must pass before replacing the legacy entry point.

## Phases 32–33 — refined tissue and interior presentation

The Blender material upgrade now distinguishes nine tissue categories, correctly includes the corpus callosum in white matter, uses continuous world-coordinate colour variation and adds restrained curvature-dependent tone to cortical and cerebellar surfaces while excluding boundary vertices. It records a SHA-256 digest of original vertex positions and loop connectivity per object, and verifies those hashes after both material and normal-map processing. Native Blender subsurface response is illustrative; the web model uses baked colour and PBR materials. Original source geometry is preserved before the existing web decimation step. The unified viewer adds natural and colour-coded modes, internal anatomy, ventricle and corpus callosum presets, and reversible cutaway clipping on display axes. Cutaways are open, not reconstructed tissue-filled sections. No missing cerebral white matter, measured vasculature or clinically oriented section geometry has been invented. Automated Blender generation, release audit and browser tests must succeed before the new asset revision is pinned into SPARK. These are surface/material and presentation improvements, not a replacement MRI dataset or a clinically validated reconstruction.

## Phases 34–35 — data-derived white matter and integrated circulation

The HCP1065 release `hcp1065_avg_tracts_nifti.zip` is published by the original atlas distributor (Yeh 2022, DOI 10.1038/s41467-022-32595-4) under CC BY-SA 4.0 with HCP acknowledgment and data-use terms. `prepare_tractography.py` converts source positive masks into bounded polygonal envelopes, keeps each original source affine and label, applies the RAS-to-glTF rotation exactly once, and records the downloaded archive SHA-256 and per-bundle provenance. This is an ICBM 2009a independent frame, not the MNI2009c MRI or the MRI-derived surface atlas. No fibre counts, streamline paths, or alignment to the cortical model are inferred. The dedicated workflow requires all source-derived assets and browser checks before publishing. The optional white matter view supports layer controls and individual source-envelope isolation; the generated dataset is pending verification.

The unified circulation view now animates biconcave red-cell markers on existing named paths, with independent artery, vein and exchange presets, visibility, pause and speed controls. Communicating arteries have no assigned flow direction. Existing vessel geometry remains schematic and unregistered, and the animation is not haemodynamic. This phase does not yet add anatomically registered vascular branches or measured flow. The original capillary and vessel labs are preserved. New tests check flow visibility, exchange isolation, and the tract view when assets are published. Phase 32–33 publication and the new HCP job remain release gates; do not pin unverified assets into SPARK.

## Phases 36–37 — organic microscopic tissue and detailed neurones

The synthetic tissue builder now uses deterministic minimum-distance rejection sampling rather than a jittered lattice, with variable soma size, tapered irregular dendrites, enlarged illustrative dendritic spines, more highly branched astrocytes and irregular capillary branches. It preserves 120 cell IDs, 240 directed teaching links and their glTF path metadata, 20 astrocytes and five capillary groups (385 mesh objects). Connectivity and density are still not measured. The individual neurone builder adds higher-resolution soma surfaces, finer dendritic curves, a merged pyramidal dendritic spine mesh, fourteen hollow myelin sheath segments with the existing node gaps, and additional axon terminal collaterals and boutons. Motor and pyramidal cell origins, seven sheath positions per axon, two signal paths, and existing part names are retained. The unified viewer adds motor/pyramidal filtering, transparent soma and exposed-axon presets. Tests verify these controls and new model metadata after generation. Source scripts are implemented; fresh Blender export, browser tests and publication are still required. The HCP source conversion encountered an over-budget corpus callosum; the adaptive sampling stride has been extended and source directory grouping preserved. No unverified tract asset is deployed.
