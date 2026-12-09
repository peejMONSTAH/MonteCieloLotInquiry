# Monte Cielo Eternal Gardens · Lot directory

A React 18 and Vite prototype for browsing lot availability at Monte Cielo Eternal Gardens and tracing lot boundaries. It uses Tailwind CSS, an SVG overlay, and react-zoom-pan-pinch.

## Run locally

Use Node.js 22 or later.

```sh
npm install
npm run dev
```

Open the URL printed by Vite. For a production build, run `npm run build`. Run `npm run preview` to serve that build locally.

## Browse lots by block

Click a block on the map, or a block card in the sidebar, to zoom into its full lot grid. The search box finds any lot ID across all blocks from the overview. The supplied wider reference guides the schematic layout for 28 sample blocks, with a separate illustrated layer for the main gate, roundabout, roads, paths, and trees. The central paths separate blocks A–L into individually selectable pairs. Each block has 96 sample lots arranged in 12 rows of 8, for 2,688 lots total. Lot counts, boundaries, statuses, and prices are illustrative. Use the layers button on the map to show or hide roads, trees, and lot colors. Hover over a marked polygon for its status and description. Click it to open the lot details card, which slides in over the map on desktop and opens as a bottom sheet on mobile. Use **Fit block** to return to the block view after zooming in on a lot, or **All blocks** to return to the overview.

## 3D view

The map is an interactive 3D model of the grounds. Lots stand as raised slabs coloured by status, occupied lots carry headstones, and the trees, buildings, gate, the chapel on the roundabout island (`src/components/three/Chapel.jsx`) and the N and P niche walls stand in 3D.

- **Move around:** drag to pan, right-drag (or two fingers on a touch screen) to rotate and tilt, and scroll or pinch to zoom. The buttons zoom, rotate by 45°, turn north up (the compass needle shows which way you face) and reset the view.
- **Explore:** hover a block to highlight it and click to explore it. Inside a block, hover a lot for its details and click it to open the details card. The camera flies to blocks, lots, niches and routes. A selected lot is marked with a brass beacon, and walking routes are drawn with a moving walker.
- **Block labels:** the overview shows labels where they fit without overlapping. Close views show nearby blocks, while hovering or selecting a block gives its label priority. Labels stay clear of the map controls and information panels; entrance, chapel and street views keep the scene uncluttered.
- **Grave inscriptions:** occupied graves have their recorded names engraved on stone plaques and headstones, with matching inscriptions on occupied niches. Choose **Read inscription** in the lot details for a close view. Nearby lettering shares a bounded texture atlas to keep the wider map responsive.
- **Chapel and visitor guide:** the chapel on the roundabout island sits on a striped plaza inside a cement kerb, ringed by white slab bollards. Click it to fly in for a slow orbit and open the visitor guide. The guide explains how to search for a loved one, follow a route, find a lot by ID and move around the map, and its buttons open the matching search. A guide board stands on the plaza too.
- **Niche walls:** in 3D, Blocks N and P are shown standing, and a selected niche lifts out of the wall. **Wall view** in the sidebar still opens the flat front elevation.

The 3D code (`src/components/three/`) loads as a separate chunk. The flat 2D map (`CemeteryMap`) is kept only for admin tracing and as an automatic fallback when a browser cannot run WebGL.

## Find a loved one

On the overview or a block view, choose **Loved one** and start typing a name. Suggestions list each matching person with their years and lot. Choose one to see a walking route from the Main gate to the lot, drawn on the map, with turn-by-turn directions, distance and walking time in the sidebar. The lot details card lists everyone interred in a lot, each with a **Directions** button.

Routes follow a walking network traced from the drawn roads, footpaths and roundabout (`src/lib/navigation.js`). The roundabout is one-way counterclockwise, since traffic keeps right: routes enter it to the right, go around, and directions name the exit to take (1st, 2nd or 3rd). Update its `SEGMENTS` if the map changes. Distances assume `METERS_PER_UNIT` = 0.5 m per map unit; set the real scale once the grounds are surveyed.

Each lot record has a `deceased` list, with at most `interments` entries: `{"name": "…", "born": "YYYY-MM-DD", "died": "YYYY-MM-DD"}`. Dates may be `null`. The names in the demo data are fictional. In admin mode, edit them one per line as `Name; born; died`.

## Share a lot and its directions

Open **Share lot & directions** in either the lot details or the directions sidebar. Copy the link, use the device's share sheet when available, or download the QR code as a PNG. The QR code is generated in the browser and contains the same lot link, with no personal names embedded.

Links such as `?lot=D1-03-04&directions=1#directory` open the directory directly, select the lot, and show walking directions from the main gate after the records load. This also works for niche walls. `directions=0` opens the details without a route. Unknown IDs show a dismissible search prompt. Browser Back and Forward restore the selected lot and route; the Overview link clears the lot parameters when returning home.

The shared address uses the current site's hostname and deployment path. QR codes downloaded from the public site therefore point to that public site. Run the link and label-layout checks with `npm test`.

## Apartment-type blocks (N and P)

Blocks N and P are two-sided niche walls (`APARTMENT_BLOCKS` in `src/constants.js`). The 3D map shows the walls standing. **Wall view** in the sidebar opens a flat front elevation that fills the map area and shows the niches level by level. Each niche holds one interment. Switch between the **West face** and **East face**, select a niche for its details, or choose **Plan view** to return to the map.

The plan data maps to the wall as follows. Plan rows 1–12 are wall columns, numbered north to south. Plan positions 1–4 are the west face and 5–8 the east face, each running from level 1 (ground) to level 4. Lot details, search results and directions show the face, level and column for these lots.

## Lot statuses and interments

In-ground lots hold up to 4 interments (`MAX_INTERMENTS` in `src/constants.js`). Niches in the apartment-type blocks hold 1 (`capacity` in `APARTMENT_BLOCKS`), so a niche is never partially occupied. Each lot record has an `interments` count, and the count must match the lot's status:

| Status | `status` value | Interments |
| --- | --- | --- |
| Available | `available` | 0 |
| Reserved | `reserved` | 0 |
| Candidate | `candidate` | 0 |
| Partially occupied | `partial` | 1–3 |
| Occupied (full) | `occupied` | 4, or 1 for a niche |

The lot details card and the hover tooltip show the count and the remaining spaces. Block and grounds totals show the interments recorded against total capacity. Files without an `interments` field still load: occupied lots count as full and all other lots as 0.

## Replace the map image

The prototype displays a schematic grid and sample lot records. The supplied 582 × 784 aerial photo remains available at `public/cemetery.png` for a later rollout.

1. Place your aerial photo in `public/`.
2. Update `MAP.image`, `MAP.width`, and `MAP.height` in `src/constants.js` to match the file name and native pixel dimensions. Keep the relative image URL, such as `./cemetery.png`.
3. Clear `src/data/lots.json` to `[]` and trace lots on the new image, or transform existing vertices if the new image preserves the same framing. Each vertex is an `[x, y]` pair measured from the upper-left corner of the image. Update `BLOCK_BOUNDS` in `src/constants.js` to match the block extents on the photo.

The image and SVG share a single transform for zoom and pan. The SVG uses native image dimensions as its viewBox.

## Trace lots

1. Add `?admin=1` to the URL. Zoom to the working area, then choose **Draw a lot**. Drag-to-pan pauses during tracing. Zoom controls remain available.
2. Click or tap the corners in order. Double-click the final corner or choose **Finish polygon** after adding it. Use **Undo vertex** to remove the last point.
3. Enter the lot ID, section, row, number, interment count, status, and type. Add a PHP price and notes if known. Choose **Save lot**.
4. Use **Edit** to change metadata. To replace a boundary, export a backup, delete the lot, then trace it again.
5. Choose **Export JSON** before reloading. **Import JSON** validates the full file and replaces the current in-memory list. To change the default dataset, copy the export to `src/data/lots.json` and rebuild.

Admin mode is a development tool exposed by a query parameter. Edits are kept in memory until exported. The inquiry form logs submissions to the browser console and shows a local confirmation.

## Swap in a real API

The app reads all lots through the asynchronous `getLots()` in `src/lib/lotsApi.js`. Replace the JSON import in `getLots()` with a fetch to your API endpoint. Check the HTTP response and pass the parsed array through `validateLots()`. Keep the same IDs, status and type values, and image-space coordinate convention. Prices are in Philippine pesos and can be `null` when unknown. The admin import uses the same validation, so keep its format compatible with the API response.

For a live rollout, verify lot boundaries and availability against cemetery records, and connect the inquiry form to an approved submission endpoint.
