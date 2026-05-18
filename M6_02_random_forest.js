// =============================================================
// M6_02 — Random Forest Classification
// =============================================================
// Extension of M6_01: replaces CART with a Random Forest ensemble.
// RF is less prone to overfitting and provides feature importance.
//
// ee.Classifier.smileRandomForest(numberOfTrees)
//   numberOfTrees: 100–500 typical. More = better accuracy but slower.
//
// Classes: 1=Water, 2=Vegetation, 3=Urban, 4=Fields
// Training points defined in the imports panel.

/**** Start of imports (training points in GEE imports panel) ****/
// water, vegetation, urban, fields, roi
/***** End of imports. *****/

// ---- Feature stack (same as M6_01) --------------------------
function cloudMask(im) {
  var mask = ee.Image(0).where(im.select('QA60').gte(1024), 1).not();
  return im.addBands(im.normalizedDifference(['B8','B4'])).updateMask(mask);
}

var imageColl = ee.ImageCollection('COPERNICUS/S2_SR')
    .filterBounds(roi).filterDate('2023-05-01','2023-10-31').map(cloudMask);

var sentinel1 = ee.ImageCollection('COPERNICUS/S1_GRD')
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation','VV'))
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation','VH'))
  .filter(ee.Filter.eq('instrumentMode','IW'))
  .filter(ee.Filter.eq('orbitProperties_pass','ASCENDING'))
  .filterDate('2023-05-01','2023-10-31').filterBounds(roi);

var image = imageColl.median()
  .addBands(imageColl.reduce(ee.Reducer.sampleStdDev()))
  .addBands(sentinel1.median());

Map.addLayer(image, {bands:['B4','B3','B2'], min:1500, max:4500}, 'Input RGB');

var bands = [
  'B2','B3','B4','B5','B6','B7','B8','B8A','B11','B12','nd',
  'B2_stdDev','B3_stdDev','B4_stdDev','B5_stdDev','B6_stdDev',
  'B7_stdDev','B8_stdDev','B8A_stdDev','B11_stdDev','B12_stdDev','nd_stdDev',
  'VH','VV'
];

// ---- Train/test split ---------------------------------------
var allSamples = image.select(bands).sampleRegions({
  collection: urban.merge(vegetation).merge(water).merge(fields),
  properties: ['landcover'], scale: 10
});
var withRandom = allSamples.randomColumn('random');
var trainSet   = withRandom.filter(ee.Filter.lt('random', 0.6));
var testSet    = withRandom.filter(ee.Filter.gte('random', 0.6));

// ---- Random Forest ------------------------------------------
var rfClassifier = ee.Classifier.smileRandomForest(100).train({
  features: trainSet, classProperty: 'landcover', inputProperties: bands
});

// ---- Feature importance -------------------------------------
var importance = ee.Dictionary(rfClassifier.explain().get('importance'));
print('Feature importance:', importance);
print(ui.Chart.feature.byFeature(
  ee.FeatureCollection(importance.keys().map(function(key) {
    return ee.Feature(null, {feature: key, importance: importance.get(key)});
  })), 'feature', 'importance')
  .setChartType('ColumnChart')
  .setOptions({title: 'Random Forest Feature Importance'}));

// ---- Classify and assess ------------------------------------
var classified = image.select(bands).classify(rfClassifier);
Map.addLayer(classified, {min:1, max:4, palette:['blue','green','red','yellow']},
             'RF Classification');

var confMatrix = testSet.classify(rfClassifier).errorMatrix('landcover','classification');
print('Overall Accuracy:', confMatrix.accuracy());
print('Kappa:',            confMatrix.kappa());
print('Producers Accuracy:', confMatrix.producersAccuracy());
print('Consumers Accuracy:', confMatrix.consumersAccuracy());

// ---- CART comparison ----------------------------------------
var cartConf = testSet.classify(
  ee.Classifier.smileCart().train({
    features: trainSet, classProperty: 'landcover', inputProperties: bands
  })
).errorMatrix('landcover','classification');
print('CART OA (compare):', cartConf.accuracy());
print('RF   OA:',           confMatrix.accuracy());
