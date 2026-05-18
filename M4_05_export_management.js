// =============================================================
// M4_05 — Export Management: Drive, Assets, CRS, Pyramiding
// =============================================================
// GEE has three export destinations:
//   1. Google Drive        — for sharing, GIS software, Python
//   2. GEE Asset           — for reuse inside GEE workflows
//   3. Google Cloud Storage— for large-scale pipelines (not covered here)
//
// Key parameters shared by all export types:
//   description     — task name shown in the Tasks tab
//   scale           — output pixel size in metres
//   crs             — output coordinate reference system
//   region          — spatial extent (ee.Geometry)
//   maxPixels       — safety limit (default 1e8; raise for large areas)
//
// Additional parameters for Asset exports:
//   pyramidingPolicy — how overview levels are computed
//   assetId          — full GEE asset path

var aoi = ee.Geometry.Polygon(
  [[[8.9, 48.45],[8.9, 48.65],[9.25, 48.65],[9.25, 48.45]]], null, false);

var image = ee.ImageCollection('COPERNICUS/S2_SR')
  .filterBounds(aoi)
  .filterDate('2021-06-01','2021-09-01')
  .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
  .median()
  .divide(10000)
  .clip(aoi);

var ndvi = image.normalizedDifference(['B8','B4']).rename('ndvi');

// ============================================================
// EXPORT 1: Raster image to Google Drive
// ============================================================
Export.image.toDrive({
  image:       ndvi,
  description: 'Stuttgart_NDVI_S2_2021',    // name in Tasks tab + filename
  folder:      'GEE_exports',               // Drive folder (created if absent)
  fileNamePrefix: 'Stuttgart_NDVI_S2_2021', // actual file name
  region:      aoi,
  scale:       10,                           // S2 native 10m
  crs:         'EPSG:32632',                // UTM zone 32N — metric, correct for Germany
  maxPixels:   1e9,                          // raise default (1e8) for larger areas
  fileFormat:  'GeoTIFF'                    // default; also 'TFRecord' for ML
});

// ============================================================
// EXPORT 2: Raster image to GEE Asset
// ============================================================
// Assets stay inside GEE — useful when you need the output
// as input to another GEE script (e.g. as training image).
// Replace 'YOUR_USERNAME' with your GEE username.

Export.image.toAsset({
  image:       ndvi,
  description: 'Stuttgart_NDVI_asset',
  assetId:     'users/YOUR_USERNAME/Stuttgart_NDVI_S2_2021',
  region:      aoi,
  scale:       10,
  crs:         'EPSG:32632',
  maxPixels:   1e9,
  // pyramidingPolicy controls how zoom-out overviews are built.
  // 'mean'   → average (default for continuous data like NDVI)
  // 'mode'   → majority class (use for land cover / classification)
  // 'min'/'max'/'sample' → other options
  pyramidingPolicy: {ndvi: 'mean'}
});

// ============================================================
// EXPORT 3: Vector FeatureCollection to Drive
// ============================================================
// (Example: water body polygons from script M5_02b)
var dummyVectors = aoi.buffer(-1000).bounds();
var dummyFC = ee.FeatureCollection([ee.Feature(dummyVectors, {name: 'test'})]);

Export.table.toDrive({
  collection:  dummyFC,
  description: 'water_polygons',
  folder:      'GEE_exports',
  fileFormat:  'SHP'   // also: 'GeoJSON', 'KML', 'CSV'
});

// ============================================================
// EXPORT 4: Multi-band image with mixed pyramiding policy
// ============================================================
// When exporting a classification alongside continuous bands,
// different bands need different pyramiding policies.
var multiband = image.select(['B4','B3','B2']).addBands(ndvi);

Export.image.toAsset({
  image:       multiband,
  description: 'Multiband_asset',
  assetId:     'users/YOUR_USERNAME/Stuttgart_multiband',
  region:      aoi,
  scale:       10,
  crs:         'EPSG:32632',
  maxPixels:   1e9,
  pyramidingPolicy: {
    'B4':   'mean',
    'B3':   'mean',
    'B2':   'mean',
    'ndvi': 'mean'
    // For a classification band: 'classification': 'mode'
  }
});

// ============================================================
// COMMON MISTAKES
// ============================================================
// 1. Exporting in EPSG:4326: pixel sizes vary with latitude.
//    Use a projected CRS (UTM, etc.) for any metric analysis.
//
// 2. forgetting maxPixels: the default 1e8 fails for >100km² at 10m.
//    For national-scale exports at 10m, use 1e13.
//
// 3. Wrong pyramiding policy on classification:
//    'mean' averages class integers → meaningless values.
//    Always use 'mode' for discrete/categorical outputs.
//
// 4. Not clipping before export: the region parameter defines the
//    bounding box but the image may extend beyond it unless you .clip().

print('Check the Tasks tab (top right) and click RUN to start each export.');
