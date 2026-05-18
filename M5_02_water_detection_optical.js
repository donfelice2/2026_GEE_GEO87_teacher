// =============================================================
// 17b - Water Mapping with Optical Data: NDWI from Sentinel-2
// =============================================================
// Key concepts:
//   NDWI (Normalized Difference Water Index) = (Green - NIR) / (Green + NIR)
//      Bands: Green = B3, NIR = B8 (Sentinel-2)
//      Water pixels typically have NDWI > 0.
//   .divide(10000) – convert S2 DN to surface reflectance (0–1 range)
//   .clip(AOI)     – cut the image to the area of interest
//
// Area: Cyprus (eastern Mediterranean)
// NOTE: The original script had two issues:
//   1. A variable 'ndwi' was declared inside the function scope using
//      'var ndwi = ...' but then also referenced in the outer scope —
//      fixed by returning the expression and assigning outside.
//   2. The composite was scaled before NDWI calculation, but the
//      function was mapped over the unscaled collection — now consistent.

/**** Start of imports. If edited, may not auto-convert in the playground. ****/
var AOI =
    ee.Geometry.Polygon(
        [[[32.810701989527786, 34.85869444932843],
          [32.810701989527786, 34.49277849250102],
          [33.313326501246536, 34.49277849250102],
          [33.313326501246536, 34.85869444932843]]], null, false);
/***** End of imports. *****/

// Load S2 TOA collection and apply cloud cover filter.
// NOTE: For production work, prefer 'COPERNICUS/S2_SR' (surface reflectance).
var collection = ee.ImageCollection('COPERNICUS/S2')
    .filterDate('2020-01-01', '2020-12-31')
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20));

// Median composite scaled to reflectance [0–1] and clipped.
var composite = collection.median().divide(10000).clip(AOI);

// Display the scaled RGB composite.
Map.centerObject(AOI, 10);
Map.addLayer(composite, {bands: ['B4','B3','B2'], min: 0, max: 0.3}, 'S2 RGB');

// ---- Compute NDWI ------------------------------------------
// NDWI = (Green - NIR) / (Green + NIR)
// Water: NDWI > 0  |  Land: NDWI < 0
function addNDWI(image) {
  return image.normalizedDifference(['B3', 'B8']).rename('ndwi').clip(AOI);
}

// Map over the collection to get per-image NDWI, then take the mean.
// This is more robust than computing NDWI on a single median composite
// because it averages out remaining noise.
var ndwi_mean  = collection.map(addNDWI).mean();
var waterMask  = ndwi_mean.gt(0);  // threshold: NDWI > 0 = water

// Display: show only the water pixels (mask non-water).
Map.addLayer(waterMask.updateMask(waterMask), {palette: 'blue'}, 'NDWI water mask');

// NOTES:
// 1. The -17 dB SAR threshold (script 17a) and NDWI > 0 are both simple
//    but often adequate. More robust methods use Otsu thresholding.
// 2. NDWI > 0 will also pick up some wet soils. Fine-tuning the threshold
//    (e.g. > 0.1) reduces false positives.
