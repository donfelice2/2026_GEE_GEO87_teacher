// =============================================================
// 20d - Classification Using LUCAS Field Survey Data (Austria)
// =============================================================
// Key concepts:
//   LUCAS (Land Use and Coverage Area frame Survey) – EU field survey
//      with GPS-located land use/cover observations.
//      Asset used: users/felixgeooperations/LUCAS_2015_AUT
//      Class property: 'Class' (integer codes differ from scripts 20a–c)
//   Resubstitution accuracy – confusionMatrix() on the TRAINING data.
//      This is optimistically biased — always report test-set accuracy.
//   Export.table.toDrive() – export vector data (SHP, KML, CSV).
//   Export.image.toDrive() – export the classified raster.
//
// The key difference from 20a–c: training data comes from a publicly
// available EU survey rather than manually digitised points.
// This demonstrates how existing reference datasets can be used in GEE.

/**** Start of imports ****/
var AUT      = ee.FeatureCollection('users/felixgeooperations/LUCAS_2015_AUT');
var geometry = ee.Geometry.Polygon(
        [[[9.514349141100288, 47.60141471870733],
          [9.514349141100288, 46.851618790481446],
          [10.330084004381538, 46.851618790481446],
          [10.330084004381538, 47.60141471870733]]], null, false);
/***** End of imports. *****/

// ---- Feature stack (same structure as 20b/c) ----------------
function cloudMask(im) {
  var mask = ee.Image(0).where(im.select('QA60').gte(1024), 1).not();
  return im.addBands(im.normalizedDifference(['B8','B4'])).updateMask(mask);
}

var imageColl = ee.ImageCollection('COPERNICUS/S2_SR')
    .filterBounds(geometry)
    .filterDate('2020-05-01', '2020-10-30')
    .map(cloudMask);

var sentinel1 = ee.ImageCollection('COPERNICUS/S1_GRD')
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VV'))
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VH'))
  .filter(ee.Filter.eq('instrumentMode', 'IW'))
  .filter(ee.Filter.eq('orbitProperties_pass', 'ASCENDING'))
  .filterDate('2020-05-01', '2020-10-30')
  .filterBounds(geometry);

var s1Median = sentinel1.median();
var s2Median = imageColl.median();
var s2StdDev = imageColl.reduce(ee.Reducer.sampleStdDev());
var image    = s2Median.addBands(s2StdDev).addBands(s1Median).clip(geometry);

Map.addLayer(image, {bands: ['B4','B3','B2'], min: 500, max: 1000}, 'Input RGB');
print('Feature stack:', image);

// ---- LUCAS training data ------------------------------------
// Filter LUCAS points to the study area geometry.
var newfc = AUT.filterBounds(geometry);
print('LUCAS points in AOI:', newfc);
Map.addLayer(newfc, {}, 'LUCAS points');

var bands = [
  'B2','B3','B4','B5','B6','B7','B8','B8A','B11','B12','nd',
  'B2_stdDev','B3_stdDev','B4_stdDev','B5_stdDev','B6_stdDev',
  'B7_stdDev','B8_stdDev','B8A_stdDev','B11_stdDev','B12_stdDev','nd_stdDev',
  'VH','VV'
];

// NOTE: LUCAS uses 'Class' as the class property (not 'landcover').
// geometries:true retains the point geometry in the output
// (needed for later spatial export).
var allSamples = image.select(bands).sampleRegions({
  collection:  newfc,
  properties:  ['Class'],
  scale:       10,
  geometries:  true
});
print('Samples:', allSamples);

// ---- Train/test split ----------------------------------------
var withRandom = allSamples.randomColumn('random');
var split      = 0.6;
var trainSet   = withRandom.filter(ee.Filter.lt('random', split));
var testSet    = withRandom.filter(ee.Filter.gte('random', split));
print('Training set:', trainSet);
print('Testing set:',  testSet);

// ---- Train CART classifier ----------------------------------
// NOTE: classProperty is 'Class' (LUCAS naming), not 'landcover'.
var classifier = ee.Classifier.smileCart().train({
  features:        trainSet,
  classProperty:   'Class',
  inputProperties: bands
});
print('Decision tree:', classifier.explain());

// ---- Classify -----------------------------------------------
// 8 LUCAS classes (palette covers codes 1–8).
var classified = image.select(bands).classify(classifier);
Map.addLayer(classified, {min: 1, max: 8,
  palette: ['red','yellow','darkgreen','green','lightgreen','brown','blue','lightblue']},
  'LUCAS Classification');

// ---- Resubstitution accuracy (WARNING: overfit) -------------
// confusionMatrix() on the TRAINING data. This is optimistically biased
// because the same data was used for training. Only use as a sanity check.
var trainAccuracy = classifier.confusionMatrix();
print('Resubstitution confusion matrix:', trainAccuracy);
print('Training OA (optimistic):',        trainAccuracy.accuracy());

// ---- Export -------------------------------------------------
// Export test point shapefile (for external accuracy assessment).
Export.table.toDrive({
  collection:  testSet,
  description: 'LUCAS_test_points',
  fileFormat:  'SHP'
});

Export.table.toDrive({
  collection:  testSet,
  description: 'LUCAS_test_points_KML',
  fileFormat:  'KML'
});

Export.image.toDrive({
  image:       classified,
  description: 'LUCAS_classification_Austria',
  scale:       10,
  region:      geometry,
  maxPixels:   1e9
});
