// =============================================================
// 14b - Sentinel-1 Exercise: Suez Canal (Ever Given Incident)
// =============================================================
// Context: On 2021-03-23 the Ever Given container ship grounded
// in the Suez Canal, blocking traffic for ~6 days and causing
// a large vessel backlog. This script visualises the incident
// using a 3-epoch RGB SAR composite:
//   Red   channel = before blockage (2021-03-01 to 03-22)
//   Green channel = during blockage (2021-03-23 to 03-31)
//   Blue  channel = after refloating (2021-04-01 to 04-15)
//
// Ships appear as bright points in SAR. A traffic jam shows as
// many bright dots concentrated at the canal entrance.

/**** Start of imports. If edited, may not auto-convert in the playground. ****/
var geometry =
    /* color: #d63000 */
    /* shown: false */
    ee.Geometry.Polygon(
        [[[30.847273558680392, 32.27506801814437],
          [30.847273558680392, 28.02060110923556],
          [34.36289855868039,  28.02060110923556],
          [34.36289855868039,  32.27506801814437]]], null, false);
/***** End of imports. *****/

Map.centerObject(geometry);

var sentinel1 = ee.ImageCollection('COPERNICUS/S1_GRD');

// Filter to dual-polarisation IW ascending images over the Suez region.
var vh = sentinel1
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VV'))
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VH'))
  .filter(ee.Filter.eq('instrumentMode', 'IW'))
  .filter(ee.Filter.eq('orbitProperties_pass', 'ASCENDING'))
  .filter(ee.Filter.eq('resolution_meters', 10))
  .filterBounds(geometry);

// Three date windows around the incident.
var before  = vh.filterDate('2021-03-01', '2021-03-22');
var during  = vh.filterDate('2021-03-23', '2021-03-31');
var after   = vh.filterDate('2021-04-01', '2021-04-15');

// Compute median VH for each period.
var medBefore = before.select('VH').median();
var medDuring = during.select('VH').median();
var medAfter  = after.select('VH').median();

// Stack the three median images as a 3-band RGB composite.
// addBands appends bands; the resulting image has VH, VH_1, VH_2.
var composite = medBefore.addBands(medDuring).addBands(medAfter);
print('3-epoch composite:', composite);

// Display: ships are bright points; the canal blockage and subsequent
// traffic jam should be visible as a cluster of bright dots.
Map.addLayer(composite, {min: -20, max: 0, bands: ['VH','VH_1','VH_2']},
             'Before (R) / During (G) / After (B)');

// Print scene counts per period.
print('Scenes before:', before.size());
print('Scenes during:', during.size());
print('Scenes after:',  after.size());
