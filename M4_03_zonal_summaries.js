// =============================================================
// 18b - Time-Series Chart with QA-Based Cloud Masking
// =============================================================
// Key concepts:
//   QA_PIXEL band     – Landsat 8 quality assessment band (bit-packed)
//   Bit masking       – extract specific quality flags using bit shifts
//     Bit 3 (value 8)  = cloud shadow
//     Bit 5 (value 32) = cloud
//   .bitwiseAnd()     – bitwise AND to test if a bit is set
//   .updateMask()     – mask out cloudy pixels per-image before charting
//
// Advantage over CLOUD_COVER filter: pixels from partially cloudy
// scenes are still used where they are cloud-free.
// ui.Chart.image.series with two regions: polygon + multipoint.

/**** Start of imports. If edited, may not auto-convert in the playground. ****/
var geometry =
    ee.Geometry.Polygon(
        [[[8.896598820197141, 48.63282126401099],
          [8.896598820197141, 48.45644278829091],
          [9.242668156134641, 48.45644278829091],
          [9.242668156134641, 48.63282126401099]]], null, false);
var geometry2 = ee.Geometry.MultiPoint(
        [[9.019165043341673, 48.56599404075119],
         [8.972957577243278, 48.56276304654744]]);
/***** End of imports. *****/

Map.centerObject(geometry);

// ---- QA-based cloud mask for Landsat 8 ----------------------
var maskL8 = function(image) {
  // Bit positions in QA_PIXEL (Landsat Collection 2).
  var cloudShadowBit = (1 << 3);  // bit 3 = cloud shadow
  var cloudBit       = (1 << 5);  // bit 5 = cloud
  var qa = image.select('QA_PIXEL');
  // Keep only pixels where BOTH bits are 0 (clear sky).
  var mask = qa.bitwiseAnd(cloudShadowBit).eq(0)
               .and(qa.bitwiseAnd(cloudBit).eq(0));
  return image
    .addBands(image.normalizedDifference(['B5', 'B4']))
    .updateMask(mask);
};

var lt8 = ee.ImageCollection('LANDSAT/LC08/C02/T1_TOA')
      .filterBounds(geometry)
      .filterDate('2018-01-01', '2018-12-31')
      // NOTE: we deliberately do NOT pre-filter by CLOUD_COVER here —
      // the per-pixel QA mask handles it.
      .map(maskL8);

print('Scenes (no pre-filtering):', lt8.size());
print(lt8);

// ---- Charts -------------------------------------------------
// Chart 1: NDVI over the polygon region.
print(ui.Chart.image.series({
  imageCollection: lt8.select('nd'),
  region:          geometry,
  reducer:         ee.Reducer.mean()
}));

// Chart 2: NDVI over a two-point MultiPoint geometry.
// Each point is a separate series in the chart.
print(ui.Chart.image.series({
  imageCollection: lt8.select('nd'),
  region:          geometry2,
  reducer:         ee.Reducer.mean(),
  scale:           30  // specify scale when using point geometries
}));

// NOTE: At point geometries, reduceRegion at the native scale uses
// the single pixel containing the point. Explicitly setting scale=30
// avoids ambiguous scale warnings.
