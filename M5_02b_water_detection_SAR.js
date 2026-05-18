// =============================================================
// 19 - Water Mapping with SAR: Otsu Thresholding + Vectorization
// =============================================================
// Key concepts:
//   Otsu's method       – automatic threshold that maximises between-class
//                         variance (optimal for bimodal histograms)
//   .reduceToVectors()  – convert a binary raster to a vector FeatureCollection
//   .geometry().area()  – compute polygon area in square metres
//   .filter()           – remove very small and very large polygons
//
// Area: Cyprus (same AOI as 17b for comparison)
// This script is more robust than simple thresholding (17a) because
// the threshold is computed from the data rather than set manually.

/**** Start of imports. If edited, may not auto-convert in the playground. ****/
var AOI =
    ee.Geometry.Polygon(
        [[[32.19409432351216, 34.99718302639875],
          [32.19409432351216, 34.52446463662405],
          [33.066134118434036, 34.52446463662405],
          [33.066134118434036, 34.99718302639875]]], null, false);
/***** End of imports. *****/

// ---- 01: Load and composite S1 ------------------------------
var collection_S1 = ee.ImageCollection('COPERNICUS/S1_GRD')
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VH'))
  .filter(ee.Filter.eq('instrumentMode', 'IW'))
  .filterBounds(AOI)
  .filterDate('2021-01-01', '2021-12-31');

var s1median = collection_S1.median().clip(AOI);

// ---- 02: Otsu thresholding ----------------------------------
// Step 1: Compute a histogram of VH values over the AOI.
var histogram = collection_S1.select('VH').clip(AOI).median()
  .reduceRegion({
    reducer: ee.Reducer.histogram(50)
        .combine('mean', null, true)
        .combine('variance', null, true),
    geometry: AOI,
    scale: 100,
    bestEffort: true
  });
print('Histogram:', histogram);

// Step 2: Display the histogram as a chart (visual check).
print(ui.Chart.image.histogram({
  image:      collection_S1.select('VH').median(),
  region:     AOI,
  maxBuckets: 50,
  scale:      100,
  maxPixels:  1e10
}));

// Step 3: Otsu function — finds the threshold maximising between-class variance.
// Credit: Gennadii Donchyts, MIT licence
var otsu = function(histogram) {
  var counts   = ee.Array(ee.Dictionary(histogram).get('histogram'));
  var means    = ee.Array(ee.Dictionary(histogram).get('bucketMeans'));
  var size     = means.length().get([0]);
  var total    = counts.reduce(ee.Reducer.sum(), [0]).get([0]);
  var sum      = means.multiply(counts).reduce(ee.Reducer.sum(), [0]).get([0]);
  var mean     = sum.divide(total);
  var indices  = ee.List.sequence(1, size);
  var bss = indices.map(function(i) {
    var aCounts = counts.slice(0, 0, i);
    var aCount  = aCounts.reduce(ee.Reducer.sum(), [0]).get([0]);
    var aMeans  = means.slice(0, 0, i);
    var aMean   = aMeans.multiply(aCounts).reduce(ee.Reducer.sum(), [0]).get([0]).divide(aCount);
    var bCount  = total.subtract(aCount);
    var bMean   = sum.subtract(aCount.multiply(aMean)).divide(bCount);
    return aCount.multiply(aMean.subtract(mean).pow(2)).add(
           bCount.multiply(bMean.subtract(mean).pow(2)));
  });
  return means.sort(bss).get([-1]);
};

var threshold = otsu(histogram.get('VH_histogram'));
print('Otsu threshold (dB):', threshold);

// Step 4: Apply threshold to create water mask.
var watermask = s1median.select('VH').lt(threshold);

// ---- 03: Vectorize water mask -------------------------------
// Convert the binary raster to polygons.
var vectors = watermask.mask(watermask).reduceToVectors({
  geometry:  AOI,
  scale:     10,
  maxPixels: 1e19
});
print('All water polygons:', vectors);

// Add area attribute (hectares).
var addArea = function(feature) {
  return feature.set({areaHa: feature.geometry().area(10).divide(100 * 100)});
};
var vectorsWithArea = vectors.map(addArea);

// Filter by size: keep polygons between 10 ha and 10,000 ha.
// This removes noise (tiny fragments) and land bridges.
var vectorsFiltered = vectorsWithArea.filter(
  ee.Filter.and(
    ee.Filter.gt('areaHa', 10),
    ee.Filter.lt('areaHa', 10000)
  )
);
print('Filtered water polygons:', vectorsFiltered.size());

// ---- 04: Display --------------------------------------------
Map.centerObject(AOI, 10);
Map.addLayer(s1median.select('VH'), {min: -40, max: 0}, 'S1 VH median');
Map.addLayer(watermask.mask(watermask), {palette: 'blue'}, 'Water mask (raster)');
Map.addLayer(vectors,         {palette: 'white'}, 'All water polygons');
Map.addLayer(vectorsFiltered, {palette: 'blue'},  'Filtered water polygons');

// ---- 05: Export (optional) ----------------------------------
/*
Export.table.toDrive({
  collection:  vectorsFiltered,
  description: 'Cyprus_water_bodies',
  folder:      'GEE',
  fileFormat:  'KML'
});
*/
