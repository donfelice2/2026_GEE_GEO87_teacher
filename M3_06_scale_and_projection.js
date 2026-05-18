// =============================================================
// M3_06 — Scale, Projection, and Resampling in GEE
// =============================================================
// This topic causes many silent errors. Understanding it is
// essential before running reduceRegion, exports, or cross-sensor analysis.
//
// KEY CONCEPTS:
//   scale       – the pixel size IN METRES used for a computation.
//                 GEE requests pixels at this scale; it does NOT
//                 mean the native resolution of the dataset.
//   projection  – the CRS (Coordinate Reference System) in which
//                 pixels are gridded. Default in GEE is EPSG:4326
//                 for display but computations use the native CRS.
//   resampling  – how pixel values are interpolated when the scale
//                 requested differs from the native scale.
//   nominal vs  – nominal = the dataset's advertised resolution.
//   request     – request = what GEE actually computes at.
//                 They can differ, silently.

// ============================================================
// PART 1: What is 'scale' in reduceRegion?
// ============================================================

var image = ee.Image('LANDSAT/LC08/C02/T1_TOA/LC08_195026_20190419');
var ndvi  = image.normalizedDifference(['B5','B4']).rename('ndvi');
var aoi   = ee.Geometry.Point([9.19, 48.79]).buffer(5000);

// Scale = 30: uses Landsat's native 30m pixels (correct).
var stats30 = ndvi.reduceRegion({
  reducer:  ee.Reducer.mean(),
  geometry: aoi,
  scale:    30
});

// Scale = 300: resamples to 300m before computing (10× coarser).
// For a mean reducer this gives similar results, but for min/max
// it can differ substantially.
var stats300 = ndvi.reduceRegion({
  reducer:  ee.Reducer.mean(),
  geometry: aoi,
  scale:    300
});

// Scale = 1: requests 1m pixels — GEE resamples UP, wastes memory,
// may time out. Never do this by accident.
print('Mean NDVI at 30m:', stats30);
print('Mean NDVI at 300m:', stats300);
print('NOTE: for mean() results are similar; for min/max they diverge.');

// ============================================================
// PART 2: Inspecting native projection
// ============================================================

// Every band has a native projection. Check it with .projection().
var proj = ndvi.projection();
print('Native projection:', proj);
print('Native scale (metres):', proj.nominalScale());

// Sentinel-2 (10m) vs Landsat-8 (30m) — different native scales.
var s2 = ee.ImageCollection('COPERNICUS/S2_SR')
  .filterBounds(aoi).filterDate('2021-07-01','2021-08-01')
  .sort('CLOUDY_PIXEL_PERCENTAGE').first().select('B4');
print('S2 B4 native scale:', s2.projection().nominalScale());

// ============================================================
// PART 3: Resampling methods
// ============================================================
// Default: bilinear resampling (smooth, good for continuous values).
// For categorical maps (land cover), use nearest-neighbour.

var ndviNearest  = ndvi.resample('nearestNeighbor');
var ndviBilinear = ndvi.resample('bilinear');     // default
var ndviBicubic  = ndvi.resample('bicubic');      // smoother, slower

// These only affect how the image LOOKS at non-native scales.
// The underlying data is the same.
Map.addLayer(ndvi,          {min:0,max:0.8,palette:['white','green']}, 'Original');
Map.addLayer(ndviBilinear,  {min:0,max:0.8,palette:['white','green']}, 'Bilinear');
Map.addLayer(ndviBicubic,   {min:0,max:0.8,palette:['white','green']}, 'Bicubic');
Map.centerObject(aoi, 13);

// ============================================================
// PART 4: Reprojecting — and why to be careful
// ============================================================

// .reproject() forces computation in a specific CRS and scale.
// This is EXPENSIVE and usually wrong to use.
// The only common valid use case: ensuring consistent pixel grids
// when comparing two datasets with different native projections.

// CORRECT WAY to align two datasets: let GEE handle it by
// specifying the same 'scale' in reduceRegion/Export.
// GEE reprojects internally — you don't call .reproject() manually.

// WRONG (forces expensive re-tile of the entire image):
// var reprojected = ndvi.reproject({crs: 'EPSG:32632', scale: 30});

// RIGHT: just specify scale in the computation:
var statsAligned = ndvi.reduceRegion({
  reducer:    ee.Reducer.mean(),
  geometry:   aoi,
  scale:      30,
  crs:        'EPSG:32632'   // UTM zone 32N — consistent with S2
});
print('Stats in UTM32N:', statsAligned);

// ============================================================
// PART 5: Export scale and CRS
// ============================================================

// When exporting, always specify:
//   scale: native resolution of your input data
//   crs:   a projected CRS (NOT EPSG:4326 for rasters >1°)
//          EPSG:4326 uses degrees — pixel sizes vary with latitude.

Export.image.toDrive({
  image:       ndvi,
  description: 'NDVI_scale_demo',
  region:      aoi,
  scale:       30,          // metres — Landsat native
  crs:         'EPSG:32632' // UTM zone 32N — metric, appropriate for central Europe
  // maxPixels: 1e9         // default is 1e8; increase for large exports
});

// SUMMARY:
//   scale     → pixel size for the computation; use the sensor's native scale
//   projection → native CRS of the band; check with .projection()
//   resample  → bilinear (default/continuous), nearest (categorical)
//   reproject → rarely needed; let GEE handle alignment via scale+crs in reducer/Export
