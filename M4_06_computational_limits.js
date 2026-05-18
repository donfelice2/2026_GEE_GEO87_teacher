// =============================================================
// M4_06 — Computational Limits: Memory, maxPixels, tileScale
// =============================================================
// GEE is powerful but has hard limits. Understanding them prevents
// cryptic errors and teaches you to write efficient scripts.
//
// MAIN LIMITS:
//   Memory per tile:  ~256 MB (default tile size ~256×256 px)
//   Computation time: ~5 min per tile; task timeout ~7 days
//   Output pixels:    maxPixels safety limit (default 1e8)
//   reduceRegion:     can fail on large areas with fine scale
//   User memory:      ~10 GB total per user in a session
//
// KEY PARAMETERS:
//   maxPixels   – caps total output pixels in exports/reduceToVectors
//   tileScale   – scales tile size DOWN (1=default, 2=half, 16=tiny)
//                 Higher values use less memory per tile but more tiles.
//   bestEffort  – in reduceRegion: coarsens scale automatically if needed
//   scale       – using too fine a scale triggers OOM errors

var aoi_large = ee.Geometry.Polygon(
  [[[5.0, 47.0],[5.0, 55.0],[15.0, 55.0],[15.0, 47.0]]], null, false);  // ~Germany

var col = ee.ImageCollection('LANDSAT/LC08/C02/T1_TOA')
  .filterBounds(aoi_large)
  .filterDate('2020-06-01','2020-09-01')
  .filter(ee.Filter.lt('CLOUD_COVER', 20));

var composite = col.median();
var ndvi = composite.normalizedDifference(['B5','B4']).rename('ndvi');

// ============================================================
// PART 1: maxPixels in Export
// ============================================================

// This export would FAIL with the default maxPixels (1e8)
// because Germany at 30m exceeds ~100M pixels:
Export.image.toDrive({
  image:       ndvi,
  description: 'Germany_NDVI_CORRECT',
  region:      aoi_large,
  scale:       100,     // coarsen to 100m to keep file manageable
  crs:         'EPSG:32632',
  maxPixels:   1e13     // raised — necessary for large-area exports
});

// ============================================================
// PART 2: reduceRegion — memory errors and fixes
// ============================================================

// This will likely fail over Germany at 30m (too many pixels):
// var stats_fail = ndvi.reduceRegion({
//   reducer:  ee.Reducer.mean(),
//   geometry: aoi_large,
//   scale:    30              // 30m over 800,000 km² → billions of pixels
// });

// FIX 1: Use a coarser scale
var stats_coarse = ndvi.reduceRegion({
  reducer:  ee.Reducer.mean(),
  geometry: aoi_large,
  scale:    1000
});
print('Mean NDVI at 1km:', stats_coarse);

// FIX 2: Use bestEffort — GEE auto-coarsens if needed.
// WARNING: The actual scale used may differ from what you requested.
// Always check: it may silently reduce accuracy.
var stats_bestEffort = ndvi.reduceRegion({
  reducer:    ee.Reducer.mean(),
  geometry:   aoi_large,
  scale:      30,
  bestEffort: true,
  maxPixels:  1e9
});
print('Mean NDVI (bestEffort):', stats_bestEffort);

// FIX 3: Use tileScale to reduce memory per tile.
// tileScale=4 splits each 256px tile into 4 → less memory, more tiles.
var stats_tileScale = ndvi.reduceRegion({
  reducer:   ee.Reducer.mean(),
  geometry:  aoi_large,
  scale:     30,
  tileScale: 4,
  maxPixels: 1e10
});
print('Mean NDVI (tileScale=4):', stats_tileScale);

// ============================================================
// PART 3: reduceToVectors memory limit
// ============================================================

// Vectorising a large binary raster is expensive. Strategies:
//   a) Clip to a small AOI first
//   b) Use a coarser scale
//   c) Set maxPixels and tileScale

var small_aoi = aoi_large.centroid().buffer(50000); // 50km buffer
var waterMask = ndvi.lt(0);

// This is manageable (small area, 100m scale):
var vectors = waterMask.selfMask().reduceToVectors({
  geometry:  small_aoi,
  scale:     100,
  maxPixels: 1e8,
  tileScale: 2
});
print('Vector polygon count:', vectors.size());

// ============================================================
// PART 4: Avoiding unnecessary computation
// ============================================================

// BAD: Mapping a heavy function and then only using .first()
// Every image is processed even though only one is needed.
// var result = col.map(heavyFn).first();  // processes ALL images

// GOOD: Filter/select first, then map.
var result = col.first();  // get one image, process only that one

// BAD: Calling .reproject() on a large collection.
// Reprojects every tile to the requested CRS before any other operation.
// var bad = col.map(function(im){ return im.reproject('EPSG:32632', null, 30); });

// GOOD: Let GEE handle reprojection lazily in the final reducer/export.

// ============================================================
// PART 5: Checking computation without running exports
// ============================================================

// Use print() to inspect before committing to an export.
// If print() times out, the export will certainly fail.
print('Collection size:', col.size());
print('NDVI band names:', ndvi.bandNames());
// If these print quickly, the export is likely to succeed.

// SUMMARY OF FIXES for memory / computation errors:
//   Error: "User memory limit exceeded"   → tileScale++, coarser scale
//   Error: "Output pixel count too large" → raise maxPixels
//   Error: "Computation timed out"        → coarser scale, smaller AOI, bestEffort
//   Error: "Too many pixels in region"    → bestEffort: true
