// =============================================================
// 16 - Regional Statistics: reduceRegion()
// =============================================================
// Key concepts:
//   .reduceRegion(reducer, geometry, scale) – compute a statistic
//      over all pixels within a geometry
//   ee.Reducer.mean() – average pixel value in the region
//   Results are returned as an ee.Dictionary
//
// This script computes mean NDVI over several land cover types
// in Stuttgart, Germany, using a greenest-pixel composite.
// Comparing NDVI across forest, urban, and water points
// demonstrates how NDVI distinguishes land cover classes.

/**** Start of imports. If edited, may not auto-convert in the playground. ****/
var geometry  = ee.Geometry.Polygon(     // Stuttgart city polygon
        [[[8.927331934261701, 48.620292326512654],
          [8.871027002621076, 48.60485721850843],
          [8.913599024105451, 48.57760728138826],
          [8.986383447933576, 48.546706252554856],
          [9.056421289730451, 48.54761537580736],
          [9.123712549496076, 48.53215805933759],
          [9.206110010433576, 48.61212138652339],
          [9.192377100277326, 48.64661191521426],
          [9.126459131527326, 48.63935271036191],
          [9.049554834652326, 48.620292326512654],
          [8.967157373714826, 48.620292326512654],
          [8.942438135433576, 48.62392343090264]]]);
var geometry2 = ee.Geometry.Polygon(     // Small polygon: old town
        [[[9.041303234815814, 48.527853357606546],
          [9.041303234815814, 48.5210318728762],
          [9.055207806349017, 48.5210318728762],
          [9.055207806349017, 48.527853357606546]]], null, false);
var geometry4 = ee.Geometry.Point([9.052203732252337, 48.5204065241393]);  // Forest
var geometry5 = ee.Geometry.Point([9.166877881601295, 48.479744703733495]); // Water (Neckar)
var geometry3 = ee.Geometry.Point([9.065970364821624, 48.517806393933945]); // Urban centre
/***** End of imports. *****/

function addNDVI(image) {
  return image.addBands(image.normalizedDifference(['B5', 'B4']));
}

Map.centerObject(geometry);

// Build greenest-pixel composite for Stuttgart, 2018.
var greenest = ee.ImageCollection('LANDSAT/LC08/C02/T1_TOA')
      .filterDate('2018-02-01', '2018-09-01')
      .map(addNDVI)
      .qualityMosaic('nd');

// ---- reduceRegion() -----------------------------------------
// scale: 100m (faster). For production use the native 30m.
// Each call returns an ee.Dictionary with key 'nd' → mean NDVI.
var statsCity     = greenest.select('nd').reduceRegion(ee.Reducer.mean(), geometry,  100);
var statsOldTown  = greenest.select('nd').reduceRegion(ee.Reducer.mean(), geometry2, 100);
var statsUrban    = greenest.select('nd').reduceRegion(ee.Reducer.mean(), geometry3, 100);
var statsForest   = greenest.select('nd').reduceRegion(ee.Reducer.mean(), geometry4, 100);
var statsWater    = greenest.select('nd').reduceRegion(ee.Reducer.mean(), geometry5, 100);

print('Stuttgart city NDVI:', statsCity);
print('Old town NDVI:', statsOldTown);
print('Urban point NDVI:',  statsUrban);
print('Forest point NDVI:', statsForest);
print('Water point NDVI:',  statsWater);

// Expected interpretation:
//   Forest  → high NDVI  (0.5–0.8)
//   Urban   → low NDVI   (0.1–0.3)
//   Water   → negative NDVI or near 0
