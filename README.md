# Avian Anatomy Studio V14

Interactive anatomy and biomechanics explorer. The repository includes editable Blender models, a GLB gallery, the original mesh library and the browser application.

## Open the latest version (Windows)

1. Fetch/pull the latest main branch in GitHub Desktop.
2. Open the repository folder and double-click **OPEN_STUDIO.bat**. Keep its terminal window open. The launcher serves the app on localhost and opens it in your browser.
3. Select Avian Flight. Check the asset-source text in the avian controls. V8 imports the eight named mesh geometries from the Blender GLB; incompatible assets fall back individually to the original mesh library. Gallery object transforms are deliberately not used.
4. Enable Blood Flow and optionally Pulmonary circuit and heart chambers. Turn on Breathing & air sacs to see a tracer follow two breaths through posterior sacs, rigid lungs, anterior sacs and out of the trachea. Focus organs hides wing structures; Fit wing restores the wing view. The organ model groups air sacs rather than depicting every individual sac; the valves and airflow are educational approximations, not physiological timing or computational fluid dynamics.

The earlier standalone avian_anatomy_studio.html is preserved as a fallback. The new index.html is the entry point for V8; use a local HTTP server rather than opening index.html directly from disk.

## Blender workflow

Open avian_anatomy_assets.blend to edit the gallery. Preserve the named meshes and their original local coordinate systems. Export as GLB with the same filename, avian_blender_assets.glb, then reload V8. Geometry and vertex colours are imported; application materials, animation, and transforms remain controlled by Three.js. Commit and push your edited BLEND and GLB via GitHub Desktop.

BUILD_IN_BLENDER.bat regenerates the original assets and overwrites the generated BLEND/GLB; **do not rerun it after custom modelling unless you have backed up those edits**.

The template and studio-loader.js are the editable web source. The build script also creates a standalone HTML using the embedded original geometry. Three.js and Tailwind use CDN connections. Anatomical proportions, vessel size, and circulation speeds are educational approximations. Full live browser testing remains to be completed.

## Anatomy references
- Avian respiratory structure and function: https://pmc.ncbi.nlm.nih.gov/articles/PMC11864839/
- Chicken heart and right muscular atrioventricular valve: https://pmc.ncbi.nlm.nih.gov/articles/PMC6742899/

## V8 tissue exploration
Select Avian Flight and use Tissue exploration to remove feathers, expose 19 schematic fascicles per flight muscle, inspect the skeleton, or enter the magnified sliding-filament model. Use Animate contraction or the manual slider to change Z-disc separation; filament lengths are held constant. Fit wing returns to full anatomy. These models are procedural and magnified for teaching, not histological reconstructions. The existing GLB geometry and V6 organ features are retained. Run OPEN_STUDIO.bat to load the latest template; the old generated standalone file is not automatically rebuilt.

## V8 bone and joint laboratories
Choose Joint laboratory to manipulate a schematic avian elbow, compare articular cartilage with the joint capsule and inspect radio-ulnar ligament bridges. Choose Bone laboratory to explore a long-bone cutaway with a movable section, compact cortical wall, trabecular lattice and air-filled versus marrow-filled cavity. The models are deliberately magnified and not specimen-accurate or mechanical simulations. Actual humeral pneumaticity varies across birds. The elbow is a simplified articulation, not a human collateral-ligament model.

References: https://pmc.ncbi.nlm.nih.gov/articles/PMC10015330/ and https://doi.org/10.1080/01652176.2014.905731 .

## V9 external appearance and studio lighting
In Tissue exploration, External wing shows the articulated one-wing model with skin and layered flight feathers, plus 200 lightweight instanced coverts on both surfaces. Skin & patagium removes feathers to expose an approximate skin envelope and a dynamically shaped leading-edge fold. The Natural studio, Surface detail and Bright classroom presets adjust lighting; Shadows may be turned off for performance. View changes use a short camera transition that stops when the camera is manually moved. Switching away from the avian model releases its owned GPU resources. The base Blender GLB workflow is unchanged; the new surface layers and detail maps are generated in the browser. This is an educational reconstruction rather than a species-specific or whole-bird scan. Use OPEN_STUDIO.bat, not the older generated standalone file. Syntax and DOM references checked; desktop rendering must be confirmed.

## V10 comparative anatomy
Mammal Biped: continuous bone profiles, sculpted unilateral pelvis, fibula, paired menisci, foot bones, layered quadriceps and calf muscle forms. Insect Jump: tapered locust-like cuticle, tibial spines, segmented tarsus and simplified tracheal branches. Vertebrate blood overlays are suppressed for insect muscle. Snake Spine: short illustrative series of sculpted vertebrae, neural spines, paired curved ribs, and tapered muscles. Fish Thrust: generic bony fish head and gill arches/filaments, operculum, folded myomere approximations and a ray-supported tail fin. The existing gait and locomotion animations are retained; spine transforms are updated before muscle attachment positions. All five tabs now receive model-specific camera framing. Geometry is generated in Three.js, not newly exported from Blender; the existing avian GLB is preserved. All reconstructions remain schematic teaching models, not specimen scans, and the gill filaments do not model respiratory flow yet. Syntax, DOM IDs and swept-mesh winding/index checks passed; live browser testing is still required.

References: https://pmc.ncbi.nlm.nih.gov/articles/PMC9119618/ (fish myomeres), https://pubmed.ncbi.nlm.nih.gov/32396605/ (snake ribs), https://askabiologist.asu.edu/locust-anatomy (locust anatomy), https://pubmed.ncbi.nlm.nih.gov/9319226/ (locust jumping).

## V11 external anatomy and oxygen delivery
In the non-avian tabs, use Anatomy exploration to choose internal anatomy, external appearance or gas exchange / oxygen delivery. The mammal and insect remain limb-only models; mammalian oxygen delivery uses the existing local muscle blood overlay, and the insect shows tracheal branches, not a whole-body circulation. Fish and snake have continuous moving body envelopes with generated scale textures. Fish respiration shows water flowing over the gills and a schematic single circuit from heart to gills to tissues to heart; the tail connection represents distributed systemic exchange. The snake shows tidal air movement and a simplified elongated right lung, not a complete reptilian cardiovascular system. Animated flow tracers can be disabled. No new Blender export is needed. Syntax, 120 DOM IDs and body mesh index/winding checks passed; live rendering has not been tested.

Respiratory references: https://pubmed.ncbi.nlm.nih.gov/25555231/ ; https://pmc.ncbi.nlm.nih.gov/articles/PMC3242868/ ; https://academic.oup.com/icb/article/54/2/307/638038 ; https://marinewaters.fish.wa.gov.au/mwwp/wp-content/uploads/2019/02/2842-17-Bony-Fish-internal-anatomy-labelling-w-info-MAY19.pdf .

## V12 learning studio
The Learning studio adds 23 guided oxygen-journey stages across five animal models, guided dissection with seven avian stages and four stages per other model, a shared magnified gas exchange lab with gradient and barrier thickness sliders, a five-animal comparison table, and 15 original knowledge-check questions (seven per animal session). Close the learning studio to restore the previous camera and layer settings. The journey moves between anatomical viewpoints; it is not a continuous first-person journey inside a vessel. The diffusion index is illustrative (gradient divided by relative thickness), not a measured physiological rate. The microscope is a general blood-based exchange model, not an insect tracheal reconstruction. No new Blender export is required. Syntax, 141 DOM IDs, question keys and species lesson coverage checked; live rendering has not been tested.

## V13 immersive missions
Choose Learning Studio > Immersive mission in any animal tab. Vertebrate missions contain seven stages; insects contain three stages following the tracheal pathway rather than blood. Each stage is a separately magnified 3D environment with a tracked cell or oxygen parcel, first-person following camera and orbit cutaway. Pause, scrub or change speed; reach the end and answer the checkpoint correctly to proceed. Fish blood follows heart-to-gills-to-body ordering. Mammalian erythrocytes are biconcave and the other displayed vertebrate erythrocytes have illustrative nuclei. Oxygen and carbon dioxide are color-coded particles, not measured molecular dynamics. The cell scene depicts an oxygen parcel rather than a red blood cell entering a cell. The route is not a seamless specimen-specific anatomical vessel network: scenes use simplified geometry and illustrative speeds. No Blender rebuild required. JavaScript syntax, 149 DOM IDs and all 31 species-stage combinations/checkpoint keys validated. Live desktop rendering and interaction testing remain necessary.

## V14 immersive visual detail
Immersive mission now includes deterministic surface relief, instanced endothelial cells, artery/vein cutaways with illustrative muscular and connective layers, six branching pathways with moving blood cells in arterial/exchange scenes, reversible red-cell deformation and local interior lighting. Detailed tissue layers can be switched off; orbit mode reveals the outer layers. Mitochondria show partial outer/inner membranes and schematic folded cristae. The separate Haemoglobin laboratory uses four idealised globin subunits, haem sites and oxygen pairs; vary availability to see 0–4 occupied sites. It is not an oxygen dissociation curve, molecular dynamics simulation or an exact protein structure. Insect missions still follow the tracheal route. All new geometry is browser-generated; Blender exports are unchanged. JavaScript syntax, 156 unique DOM IDs and references, 11 representative mocked scene build/update/dispose cases (including both camera modes and detail toggle), and five haemoglobin slider values passed. Mocked logic testing does not verify actual Three.js rendering or browser interaction. No new Blender rebuild is required; use OPEN_STUDIO.bat.
