// =============================================================
// 20a - Supervised Classification: CART with Single Sentinel-2 Image
// =============================================================
// Key concepts:
//   .sampleRegions()         – extract pixel values at training points
//   ee.Classifier.smileCart() – Classification and Regression Trees
//   .train()                 – fit the classifier to training data
//   .classify()              – apply the trained model to an image
//   .explain()               – inspect the decision tree structure
//
// Classes: 1=Water, 2=Vegetation, 3=Urban, 4=Fields/Open soil
// Area: Stuttgart region, Germany
//
// NOTE: Training points are defined as imports (FeatureCollections).
//       Each point has a 'landcover' property with the class integer.
//       This is the minimal, single-image workflow — script 20b and 20c
//       extend it with more features and accuracy assessment.

/**** Start of imports (training points defined in GEE imports panel) ****/
// water, vegetation, urban, fields, roi — defined above as FeatureCollections
/***** End of imports. *****/

// ---- Load image --------------------------------------------
// Use the least-cloudy Sentinel-2 SR image over the ROI.
var image = ee.ImageCollection('COPERNICUS/S2_SR')
    .filterBounds(roi)
    .filterDate('2018-05-01', '2018-09-30')
    .sort('CLOUDY_PIXEL_PERCENTAGE')
    .first();

Map.addLayer(image, {bands: ['B4','B3','B2'], min: 500, max: 1000}, 'S2 image');
print('Input image:', image);

// ---- Prepare training data ----------------------------------
// Merge all class FeatureCollections into one.
// landcover values: Water=1, Vegetation=2, Urban=3, Fields=4
var trainingFC = urban.merge(vegetation).merge(water).merge(fields);
print('Training features:', trainingFC);

// Bands to use as predictor variables.
var bands = ['B2','B3','B4','B5','B6','B7','B8','B8A','B11','B12'];

// Extract pixel values at each training point.
// sampleRegions() returns a FeatureCollection where each feature
// contains the band values as properties.
var training = image.select(bands).sampleRegions({
  collection:  trainingFC,
  properties:  ['landcover'],
  scale:       10
});
print('Training samples:', training);

// ---- Train classifier ----------------------------------------
// CART (Classification and Regression Trees) is simple and interpretable.
// For better accuracy, consider smileRandomForest() or libsvm().
var classifier = ee.Classifier.smileCart().train({
  features:        training,
  classProperty:   'landcover',
  inputProperties: bands
});

// Print the decision tree structure (useful for teaching).
print('Decision tree:', classifier.explain());

// ---- Classify -----------------------------------------------
var classified = image.select(bands).classify(classifier);
Map.addLayer(classified, {min: 1, max: 4,
  palette: ['blue','green','red','yellow']}, 'CART Classification');

// Colour legend: blue=Water, green=Vegetation, red=Urban, yellow=Fields
// NOTE: This classification uses ALL training data for training and
//       NO independent validation — see script 20c for proper accuracy assessment.
