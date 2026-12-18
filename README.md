# DXF Coordinate Forge

**English** · [Deutsch](README.de.md)

[Open app](https://dxf-coordinate-forge.netlify.app/) · [Public source](https://github.com/mradeck/dxf-gk4-utm-converter)

Inspect and clean DXF model space in the browser. Choose source and target independently from 78 projected systems in [catalog.json](catalog.json). X is easting, Y is northing in metres and Z is unchanged by default.

## Run

```sh
npm ci
npm run dev
npm run build
```

Static Netlify deployment uses `dist/`. No server-side CAD processing, API keys or uploads. Pyodide 0.27.7 and its compiled scientific packages are downloaded from jsDelivr on first conversion; ezdxf 1.4.4 and BeTA2007 are shipped with the app. Internet is required for initial runtime loading. A worker keeps heavy operations off the UI thread; Cancel terminates it.

## Geodesy

The filename and model-space coordinate ranges suggest a source. Verify the suggestion. Six-digit UTM eastings default to zone 32 without a hint. DHDN and DB_REF share coordinate ranges. Explicit PROJ pipelines support UTM32 ↔ UTM33, DHDN with BeTA2007 and DB_REF with seven parameters. EPSG 9928–9935 filename hints select the horizontal DB_REF component only. No GNTRANS height conversion is applied. Historical datum shifts may differ by metres. Verify control points and area of use. Keep the same source and target for cleanup alone.

### Local XY drawings

In step 02 choose Local XY and the projected target before pairing points. Filenames containing `lok_KS` suggest this mode. Pick the same point in the drawing and on the map, or enter measured coordinates in metres. Add at least two well-separated pairs. The 2D similarity estimates translation, rotation and uniform scale. Lock scale to 1 if appropriate. The default 2D mode preserves heights.

For **2D + height offset**, enter both heights for each pair. The mean target minus source height shifts all elevations, including zero. **3D-Helmert** requires at least three non-collinear XYZ pairs and fits a spatial rotation, translation and uniform scale. Use widely distributed controls. Snapping reads the DXF elevation. Enter surveyed target heights in metres using a consistent reference. Map clicks provide XY only. Neither mode performs a vertical datum conversion. ΔZ is fitted minus measured height. RMS XY and RMS Z exclude check points.

Check the overlay and reserve a third point as a check. Its error is excluded from the fit and RMS. Two pairs alone can fit perfectly even at the wrong location. Map clicks are approximate. Changing the target clears the pairs. Export the DXF and JSON report to retain the result and control data.

BeTA2007 is a **decimetre-level geotopographic transformation**, not an assured cadastral transformation. BY-KanU was withdrawn at the end of 2024; LDBV's public explanation is only “aus fachlichen Gründen”. BY-SAPOS has different geodetic foundations and cannot automatically replace a cadastral grid. A new empirical grid needs suitable common points and independent validation; this app does not manufacture accuracy by resampling.

Sources (checked 2026-09-22):

- https://www.ldbv.bayern.de/vermessung/utm_umstellung/trans_geofach.html
- https://www.ldbv.bayern.de/produkte/dienste/transformationen.html
- https://proj.org/en/stable/operations/transformations/hgridshift.html
- https://ezdxf.readthedocs.io/en/stable/
- https://pyodide.org/en/stable/usage/packages-in-pyodide.html

## Deliberate CAD scope

The output is a **new model-space drawing**, not a full document migration. Layer, line-type and text-style tables are imported. Simple and nested positive uniformly scaled INSERTs are expanded, attributes become text; renderable DIMENSION/MULTILEADER entities become their display primitives with unchanged label content. Curves and polylines become 3D polylines, with configurable flattening tolerance and subdivision of long edges (maximum 20 m). This tolerance is not a certified global error bound or absolute geodetic accuracy.

POINT, LINE, LWPOLYLINE, POLYLINE, CIRCLE, ARC, ELLIPSE, SPLINE, TEXT, MTEXT, 3DFACE, SOLID, TRACE, MESH and horizontal non-gradient HATCH are handled with entity-specific logic. Text uses an exact anchor and local rotation/scale approximation; large text is checked against its bounding box. Hatch boundaries are transformed and pattern rotation/scale approximated locally; associativity is removed. Mesh/face vertices are transformed without tessellating face interiors. Paper layouts, viewports, extended metadata, dependencies, source block structure and editable dimension semantics are not retained. External fonts are not bundled.

Unsupported or ambiguous geometry is **omitted per top-level source object**, including XREF/proxies/ACIS solids, recursive/dynamic/XCLIP/nonuniform/mirrored blocks, tilted text/hatches, gradient hatches, physical polyline widths and nonzero thickness. Per-object staging rolls back partial block/hatch geometry and preview bounds on failure. The full report lists omitted source handles, layers and reasons; limitations and omissions are shown before download, without extra confirmation clicks, because the export is always a new file. No original is overwritten.

Fatal errors still prevent export: unreadable files, invalid grids, incompatible drawing units, no remaining geometry and a failing output structural audit. Source DXF recovery/audit repairs are reported because they may remove content before inventory.

## Workflow

The interface guides four numbered steps in reading order; a step bar with a “next step” hint shows the current state and links to each panel:

1. **Choose & inspect a drawing** – drop a DXF (or use the sample); the preflight starts immediately.
2. **Preflight & selection** – review the preselection (exact duplicate copies are excluded by default).
3. **Set the transformation** – For a DHDN datum change use BeTA2007 or a custom NTv2 grid. Click *Transform selection*.
4. **Check result & download** – inspect the map/drawing preview and download the DXF and report.

## Preflight and cleanup

1. Read the DXF locally, review the source CRS and inspect model-space objects **before transformation**.
2. Review counts, spatial groups and implausible coordinates. Check duplicates; optionally exclude standalone POINTs, groups, layer/type combinations or individual objects. POINT filtering also applies inside decomposed blocks, without removing polyline/mesh vertices.
3. Transform the selection. Review omissions and download a new DXF plus a complete JSON inspection report.

Spatial policy is based on [Geodata Inspector & Cleaner](https://github.com/mradeck/geodata-inspector-cleaner/tree/e4a2721de903b5aedca6be469d8d51ff4a51621e): transitive object-centre clustering (default 1,000 m), a 60% main-area threshold, extent-inflation hints and no automatic deletion. The single cluster plausible in the source system is preferred as a main-area candidate; otherwise the largest cluster is used. Equally weighted groups remain ambiguous. Blocks/text use approximate anchors; this is a review aid, not proof of validity. Z=0 is only flagged alongside materially elevated geometry. INSERTs of QGIS symbol blocks (`symbolLayer<n>`, written by a QGIS DXF export with symbology) are flagged with their marker size; their size follows the symbology scale, not the drawing. They can be converted to POINTs at their insertion point (Z, layer and colour kept; circle/fill dropped; the POINT filter applies) or excluded in one click; re-exporting from QGIS with “No symbology” keeps points as POINT objects. Exact duplicates follow the Geodata Inspector policy (`src/duplicates/dxfDuplicates.ts`): numerically exact comparison of the entity’s DXF tags including Z, properties and all vertices, ignoring only handles (owner references canonicalized); groups are split into same-layer and cross-layer matches, A is the first object found and B a further copy. Every copy B is left out of the export by default (A stays; the loaded file is never changed); one button keeps the duplicates after all, and the individual object list shows each finding (“object duplicate of #… – removed/kept”). Step 04 counts removed copies in their own tile; the partial-export notice appears only when objects are really missing (other exclusions, conversion failures, audit losses). Spatial hashing avoids quadratic work for dense point sets; exhausting the cross-cell comparison budget conservatively merges neighbours and disables outlier recommendations.

## DXF and map viewer

The preflight map shows a sample of bounds and anchors per cluster. Compare groups together or focus one at a time. Blue marks selected objects and red marks exclusions. Unprojectable groups stay in plan view. Both viewers share the OpenStreetMap switch. The inset grid shows eastings along the top, northings on the right and the current interval. Zooming adjusts the spacing. The grid can be hidden. The interactive viewer opens on import and switches to the result after transformation. Toggle source and result, drawing and map, fullscreen, labels, individual layers or the entire overlay. “Selection only” follows the selected source handles. Viewer layer visibility never changes the export. Use “Fit all” to frame visible geometry.

The viewer supports up to 50,000 geometries per view. The source view reads points, lines, polylines, curves, faces and text directly. Unsupported source objects such as block references are counted separately. The result can show expanded block geometry. Very long result paths are sampled for display. DHDN source previews use BeTA2007. Check the result when using a custom grid. Map views omit unprojectable source objects. Local drawings remain available in plan view.

OpenStreetMap is enabled by default and can be turned off before import. The optional Bavarian ALKIS parcel layer has four styles and independent opacity. Active services receive the IP address and visible extent. DXF files remain local. Map credits go to [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and [Bayerische Vermessungsverwaltung](https://www.ldbv.bayern.de/produkte/weitere/opendata.html) under [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0).

Limits: 25 MB DXF, 256 MB NTv2, 200,000 expanded entities, 1,000,000 coordinate evaluations. Full multi-GB BY-KanU files need a smaller regional extract and professional validation. Custom NTv2 headers/ellipsoids/direction are checked, but this does not certify their datum realization, licensing or quality.

## Tests

```sh
python3 -m venv .venv
.venv/bin/pip install ezdxf==1.4.4 pyproj==3.7.2 pytest
.venv/bin/pytest tests -q
npm test
```

GitHub Actions (`.github/workflows/tests.yml`) runs the build, the Python tests and the Node/WebAssembly tests on every pull request and on pushes to `main`; it uploads no artifacts. Runtime tests exercise the same engine in actual Pyodide/WebAssembly. Native tests inspect exported DXF structures, coordinates, height preservation and safety failures. User-specific AutoCAD Map 3D comparison still requires an original/transformed sample pair. Always check independent known control points before production use.

## Versioning

Versions follow `YY.MM.major.subversion` (currently `26.12.1.3`). Small features and fixes increment the subversion. Major features or an explicit request increment the major version and reset the subversion to 0. Pushing alone does not change the version.

Until 26.11.16.0 the scheme was `YY.MM.feature.fix`.

## License

MIT for original app code. Third-party licenses and grid provenance: `public/THIRD-PARTY-NOTICES.txt`.

## Multiple drawings and merged export

Add DXFs together or one at a time. The eye beside each filename toggles visibility in drawing and map views. Click a filename to edit its selection. The merge uses each file’s object selection.

Merging converts DATAflor `DFDTMVISPOINT` entities with a single XYZ position into standard 3D points. Coincident points are retained. The graphical elevation label is omitted.

Open “Merge DXFs”, tick at least two files, choose a common target CRS and select “Merge drawings”. Visibility does not determine export selection. Register local drawings first. Check that height references agree before merging.

The result is an R2018 model-space DXF in metres. Prefixes such as `D01$0$` separate layers with identical names. The JSON report lists the corresponding filenames and omissions. There is no cross-file deduplication.

Hover within seven pixels of visible DXF geometry in map or drawing view to see the file, layer, entity type and horizontal XY length. Closed boundaries display perimeter and area. Approximate measurements carry an ≈ sign.

For 3D polylines the tooltip also shows the spatial length and interpolated Z at the nearest location on the segment. Segment grade is 100 × ΔZ / horizontal distance in vertex order. Vertical segments show their elevation range and a dash for grade. Drawing units are assumed to be metres.
