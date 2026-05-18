// =============================================================
// 14a - Sentinel-1 SAR: Multi-Temporal Change Detection
// =============================================================
// Key concepts:
//   COPERNICUS/S1_GRD – Sentinel-1 Ground Range Detected SAR
//   Polarisations: VV (vertical-vertical), VH (vertical-horizontal)
//   Instrument mode: IW (Interferometric Wide swath, ~250 km swath)
//   Orbit pass: ASCENDING (south→north) or DESCENDING (north→south)
//   Values are in linear power scale after GEE processing;
//     displayed in dB range (negative values normal for SAR).
//
// This script computes median VH backscatter for two years (2016, 2017)
// and subtracts them to highlight areas of change.
// Positive difference = brighter in 2017 (e.g. new water, crops)
// Negative difference = darker in 2017 (e.g. deforestation, harvest)

/**** Start of imports. If edited, may not auto-convert in the playground. ****/
var geometry =
    /* color: #0b4a8b */
    ee.Geometry.Polygon(
        [[[11.121814025999697, 48.26565525293623],
          [11.121814025999697, 47.993425552680684],
          [12.051532043577822, 47.993425552680684],
          [12.051532043577822, 48.26565525293623]]], null, false);
/***** End of imports. *****/

Map.centerObject(geometry);

var sentinel1 = ee.ImageCollection('COPERNICUS/S1_GRD');

// ---- Filter the collection ----------------------------------
// We request VV+VH dual-polarisation images (filters each must match).
var vh = sentinel1
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VV'))
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VH'))
  .filter(ee.Filter.eq('instrumentMode', 'IW'))
  .filter(ee.Filter.eq('orbitProperties_pass', 'ASCENDING'))
  .filter(ee.Filter.eq('resolution_meters', 10))
  .filterBounds(geometry);

print('All S1 images in AOI:', vh);

// ---- Split into two annual subsets --------------------------
var vh2016 = vh.filterDate('2016-01-01', '2016-12-31');
var vh2017 = vh.filterDate('2017-01-01', '2017-12-31');

// Median composite per year (suppresses noise).
var median2016 = vh2016.select('VH').median();
var median2017 = vh2017.select('VH').median();

// Difference image: positive = increased backscatter in 2017.
var diff = median2016.subtract(median2017);
print('Difference image:', diff);
Map.addLayer(diff, {min: -5, max: 5}, '2016 – 2017 difference (VH)');

// Print scene counts for both years.
print('Scenes in 2016:', vh2016.size());
print('Scenes in 2017:', vh2017.size());

// NOTE: S1 values in the GRD product are stored as linear power (not dB).
// GEE does NOT automatically convert to dB. To convert: 10*log10(value).
// For display the range [-5, 5] on the difference works well.
