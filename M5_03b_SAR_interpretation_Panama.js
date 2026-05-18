// =============================================================
// 14c - Sentinel-1 Exercise: Panama Canal Drought (2023)
// =============================================================
// Context: In late 2023 a severe drought forced the Panama Canal
// Authority to restrict vessel transits due to low water levels,
// causing a large ship queue. This script builds a 2-epoch RGB
// composite to compare a normal period vs the drought period.
//
// BUG FIXES from the original:
//   1. Variable 'vhDescending' was a filter for ASCENDING — renamed
//      to 'vhAscending' for clarity.
//   2. The RGB composite middle channel merged VV with itself
//      (vhDescending.select('VV').merge(vhDescending.select('VV')));
//      corrected to use period-2 VH for a meaningful comparison.
//   3. Export description was copied from a Hue script; updated.

/**** Start of imports. If edited, may not auto-convert in the playground. ****/
var geometry7 =
    /* color: #d63000 */
    /* shown: false */
    ee.Geometry.Polygon(
        [[[-80.11186799142507, 9.566951344073317],
          [-80.11186799142507, 8.714128407376874],
          [-79.33046540353445, 8.714128407376874],
          [-79.33046540353445, 9.566951344073317]]], null, false);
/***** End of imports. *****/

var aoi = geometry7;
Map.centerObject(aoi);

var sentinel1 = ee.ImageCollection('COPERNICUS/S1_GRD');

// ---- Period 1: drought peak (Aug 16–28, 2023) ---------------
var vh = sentinel1
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VV'))
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VH'))
  .filter(ee.Filter.eq('instrumentMode', 'IW'))
  .filter(ee.Filter.eq('resolution_meters', 10))
  .filterDate('2023-08-16', '2023-08-28')
  .filterBounds(aoi);

// FIX: filter name corrected from 'vhDescending' to 'vhAscending'.
var vhAscending = vh.filter(ee.Filter.eq('orbitProperties_pass', 'ASCENDING'));

// RGB composite: VH, VV, VH/VV ratio (highlights ship vs water contrast).
// focal_median() smooths speckle noise using a kernel median filter.
var composite = ee.Image.cat([
  vhAscending.select('VH').mean(),
  vhAscending.select('VV').mean(),
  vhAscending.select('VH').mean().divide(vhAscending.select('VV').mean())
]).focal_median();

var vhMean = vhAscending.select('VH').mean();

Map.addLayer(composite, {min: [-25, -20, -2], max: [0, 10, 0]}, 'S1 composite (drought period)');
Map.addLayer(vhMean,    {min: -35, max: 5},                      'VH mean (drought)');

// ---- Period 2: two days before drought peak -----------------
var vh2 = sentinel1
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VV'))
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VH'))
  .filter(ee.Filter.eq('instrumentMode', 'IW'))
  .filter(ee.Filter.eq('resolution_meters', 10))
  .filterDate('2023-08-14', '2023-08-16')
  .filterBounds(aoi);

print('Period 1 images:', vh.size());
print('Period 2 images:', vh2.size());

var vhAscending2 = vh2.filter(ee.Filter.eq('orbitProperties_pass', 'ASCENDING'));
var vhMean2 = vhAscending2.select('VH').mean();

// FIX: composite2 now uses vh from period 1 and vhAscending2 from period 2
// for a before/after comparison. The third band uses the ratio.
var composite2 = ee.Image.cat([
  vhAscending.select('VH').mean(),
  vhAscending2.select('VH').mean(),
  vhAscending.select('VH').mean().divide(vhAscending2.select('VH').mean())
]);

Map.addLayer(composite2, {min: [-30, -30, -2], max: [0, 0, 2]}, 'Before/After comparison');
Map.addLayer(vhMean2,    {min: -35, max: 5},                      'VH mean (period 2)');

// ---- Export --------------------------------------------------
Export.image.toDrive({
  image: composite.clip(aoi),
  description: '2023_Panama_S1_composite_drought',
  scale: 10,
  region: aoi,
  maxPixels: 1e13
});

Export.image.toDrive({
  image: vhMean.clip(aoi),
  description: '2023_Panama_S1_VH_mean',
  scale: 10,
  region: aoi,
  maxPixels: 1e13
});
