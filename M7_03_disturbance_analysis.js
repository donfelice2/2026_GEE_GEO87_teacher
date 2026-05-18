// =============================================================
// 21 - Flood Mapping with Sentinel-1: Change Detection
// =============================================================
// Key concepts:
//   Ratio change detection: flood pixel = VH_flood / VH_reference > 1
//      Open water reflects SAR signal away → very low VH.
//      When VH_flood < VH_reference the ratio is < 1, so we test
//      the inverse (divide reference by flood) or use subtraction.
//   Subtraction change detection: flood pixel = VH_flood - VH_reference < 0
//      A negative difference means backscatter decreased → potential flood.
//
// NOTE — BUG IN ORIGINAL:
//   The ratio method used mean2.divide(mean1).gt(1).
//   Since water DECREASES backscatter, the correct condition for
//   detecting new water is that the flood image is LOWER than the
//   reference. Two correct approaches are shown below.
//
// Area: Thua Thien-Hue Province, Vietnam (October 2020 flood event)

/**** Start of imports ****/
var aoi   = ee.FeatureCollection('users/felixgeooperations/GADM_Hue');
/***** End of imports. *****/

Map.centerObject(aoi);

var sentinel1 = ee.ImageCollection('COPERNICUS/S1_GRD');

var vh = sentinel1
  .filter(ee.Filter.eq('instrumentMode', 'IW'))
  .filter(ee.Filter.eq('orbitProperties_pass', 'ASCENDING'))
  .filter(ee.Filter.eq('resolution_meters', 10))
  .filterBounds(aoi);

// Reference period: dry season (no flooding).
var reference = vh.filterDate('2019-02-01', '2019-09-10');
print('Reference scenes:', reference.size());

// Flood period: heavy rainfall and flooding in Oct 2020.
var flood = vh.filterDate('2020-10-05', '2020-10-22');
print('Flood scenes:', flood.size());

var refMedian   = reference.select('VH').median();
var floodMedian = flood.select('VH').median();

Map.addLayer(refMedian,   {min: -25, max: 0}, 'Reference period VH');
Map.addLayer(floodMedian, {min: -25, max: 0}, 'Flood period VH');

// ---- Method 1: Ratio change detection -----------------------
// Pixels where floodMedian < refMedian → ratio < 1 → potential flood.
// FIX: original used .gt(1) which detects the opposite direction.
var ratioFlood  = floodMedian.divide(refMedian).lt(1);
var ratioMasked = ratioFlood.selfMask();
Map.addLayer(ratioMasked.clip(aoi), {palette: ['blue']}, 'Flood mask (ratio)');

// ---- Method 2: Difference change detection ------------------
// Pixels where VH decreased (floodMedian - refMedian < 0).
var diffFlood  = floodMedian.subtract(refMedian).lt(0);
var diffMasked = diffFlood.selfMask();
Map.addLayer(diffMasked.clip(aoi), {palette: ['lightblue']}, 'Flood mask (difference)');

// NOTE: Both methods produce raw detections. In practice you would
// also apply:
//   - A permanent water mask (exclude always-water pixels)
//   - A minimum mapping unit filter (remove noise patches)
//   - A slope mask (steep slopes are rarely flooded)
