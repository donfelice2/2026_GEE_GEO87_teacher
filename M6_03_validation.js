// =============================================================
// 20c - Classification with Accuracy Assessment
// =============================================================
// Key concepts:
//   .randomColumn()     – add a uniform random number [0,1] to each feature
//   Train/test split    – withRandom < 0.6 → training (60%),
//                         withRandom >= 0.6 → testing (40%)
//   .errorMatrix()      – compare predicted vs reference classes
//   .accuracy()         – Overall Accuracy (OA): % correctly classified
//   .kappa()            – Cohen's Kappa: agreement adjusted for chance
//   .producersAccuracy()– per-class: of all reference pixels in class X,
//                         what % were correctly classified?
//   .consumersAccuracy()– per-class: of all pixels classified as X,
//                         what % actually belong to class X?
//
// Training points and feature stack are identical to 20b.

/**** Start of imports (training points defined in GEE imports panel) ****/
// water, vegetation, urban, fields, roi
/***** End of imports. *****/

// ---- Feature stack (same as 20b) ----------------------------
function cloudMask(im) {
  var mask = ee.Image(0).where(im.select('QA60').gte(1024), 1).not();
  return im.addBands(im.normalizedDifference(['B8','B4'])).updateMask(mask);
}

var imageColl = ee.ImageCollection('COPERNICUS/S2_SR')
    .filterBounds(roi)
    .filterDate('2023-05-01', '2023-10-31')
    .map(cloudMask);

var sentinel1 = ee.ImageCollection('COPERNICUS/S1_GRD')
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VV'))
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VH'))
  .filter(ee.Filter.eq('instrumentMode', 'IW'))
  .filter(ee.Filter.eq('orbitProperties_pass', 'ASCENDING'))
  .filterDate('2023-05-01', '2023-10-31')
  .filterBounds(roi);

var s1Median = sentinel1.median();
var s2Median = imageColl.median();
var s2StdDev = imageColl.reduce(ee.Reducer.sampleStdDev());
var image    = s2Median.addBands(s2StdDev).addBands(s1Median);

Map.addLayer(image, {bands: ['B4','B3','B2'], min: 1800, max: 3000}, 'Input RGB');
print('Feature stack:', image);

// ---- Prepare training / test split --------------------------
var trainingFC = urban.merge(vegetation).merge(water).merge(fields);
print('All features:', trainingFC);

var bands = [
  'B2','B3','B4','B5','B6','B7','B8','B8A','B11','B12','nd',
  'B2_stdDev','B3_stdDev','B4_stdDev','B5_stdDev','B6_stdDev',
  'B7_stdDev','B8_stdDev','B8A_stdDev','B11_stdDev','B12_stdDev','nd_stdDev',
  'VH','VV'
];

// Extract spectral values at all reference points.
var allSamples = image.select(bands).sampleRegions({
  collection:  trainingFC,
  properties:  ['landcover'],
  scale:       10
});

// Add a random number column in [0, 1] to each sample.
var withRandom = allSamples.randomColumn('random');
var split      = 0.6;
var trainSet   = withRandom.filter(ee.Filter.lt('random', split));
var testSet    = withRandom.filter(ee.Filter.gte('random', split));
print('Training samples:', trainSet);
print('Testing samples:',  testSet);

// ---- Train and classify -------------------------------------
var classifier = ee.Classifier.smileCart().train({
  features:        trainSet,
  classProperty:   'landcover',
  inputProperties: bands
});
print('Decision tree:', classifier.explain());

var classified = image.select(bands).classify(classifier);
Map.addLayer(classified, {min: 1, max: 4,
  palette: ['blue','green','red','yellow']}, 'Classification');

// ---- Accuracy assessment ------------------------------------
// Classify the TEST set (not used for training).
var testClassified = testSet.classify(classifier);

// Compare predicted 'classification' vs reference 'landcover'.
var confMatrix = testClassified.errorMatrix('landcover', 'classification');

print('Confusion Matrix:',   confMatrix);
print('Overall Accuracy:',   confMatrix.accuracy());
print('Kappa:',              confMatrix.kappa());
print('Producers Accuracy:', confMatrix.producersAccuracy());
print('Consumers Accuracy:', confMatrix.consumersAccuracy());

// NOTE ON INTERPRETATION:
// Overall Accuracy = fraction of all test samples correctly classified.
// Kappa < 0.4 = poor; 0.4–0.6 = moderate; 0.6–0.8 = good; > 0.8 = very good.
// Producers Accuracy = sensitivity (recall) per class.
// Consumers Accuracy = precision per class.
// For mapping applications, both should exceed ~0.7 per class.
