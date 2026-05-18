// =============================================================
// 07 - Reducing an ImageCollection to a Single Image
// =============================================================
// Key concepts:
//   .mean() / .median() / .min() / .max() – shorthand reducers
//   .reduce(ee.Reducer.percentile([p]))    – generic reducer API
//   Band renaming after reduce: output bands are suffixed
//     e.g. 'B4' becomes 'B4_p25' after a percentile reduce
//
// Reducers collapse the image stack along the time axis,
// producing one output pixel value per spatial pixel.
// median() is the most common choice for optical compositing
// because it suppresses clouds and shadows effectively.
//
// Area of Interest: southern Germany / Austria

/**** Start of imports. If edited, may not auto-convert in the playground. ****/
var aoi =
    /* color: #98ff00 */
    ee.Geometry.Polygon(
        [[[6.832746214044709,  49.36887057280064],
          [6.832746214044709,  47.05599549362376],
          [14.65501183904471,  47.05599549362376],
          [14.65501183904471,  49.36887057280064]]], null, false);
/***** End of imports. *****/

var collection = ee.ImageCollection('LANDSAT/LC08/C02/T1_TOA');
var filtered   = collection
  .filterDate('2015-02-01', '2015-09-01')
  .filterBounds(aoi);

// ---- Shorthand reducers -------------------------------------
var reduced_mean   = filtered.mean();
var reduced_median = filtered.median();
var reduced_min    = filtered.min();
var reduced_max    = filtered.max();

Map.addLayer(reduced_mean,   {min: 0, max: 0.3, bands: ['B4','B3','B2']}, 'Mean');
Map.addLayer(reduced_median, {min: 0, max: 0.3, bands: ['B4','B3','B2']}, 'Median');
Map.addLayer(reduced_min,    {min: 0, max: 0.3, bands: ['B4','B3','B2']}, 'Min');
Map.addLayer(reduced_max,    {min: 0, max: 0.3, bands: ['B4','B3','B2']}, 'Max');

// ---- Generic reducer API ------------------------------------
// ee.Reducer.percentile([25]) computes the 25th percentile pixel.
// After this reducer, band names are appended with '_p25'.
var reduced_p25 = filtered.reduce(ee.Reducer.percentile([25]));
print('Percentile-25 band names:', reduced_p25.bandNames());
Map.addLayer(reduced_p25,
  {min: 0, max: 0.3, bands: ['B4_p25', 'B3_p25', 'B2_p25']},
  'Percentile 25');

// TIP: Compare mean vs median over a cloudy region — the median
// image will appear cleaner because cloud pixels (which are bright)
// are suppressed by the median operation.
