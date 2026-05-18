// =============================================================
// 17a - Masking: selfMask() and updateMask()
// =============================================================
// Key concepts:
//   .lt(threshold) – creates a binary image: 1 where true, 0 where false
//   .selfMask()    – masks out pixels where the value is 0 (makes them
//                    transparent); pixels where value=1 remain visible
//   .updateMask()  – applies a binary mask image to another image;
//                    where mask=0 the target image becomes transparent
//
// The distinction:
//   selfMask()    → used on the mask image itself (hides 0-pixels)
//   updateMask()  → used to apply a mask to a *different* image
//                   (e.g. show backscatter values only where water was detected)
//
// Area: Lake Victoria region, East Africa (Tanzania/Kenya border)

/**** Start of imports. If edited, may not auto-convert in the playground. ****/
var geometry =
    ee.Geometry.Polygon(
        [[[34.517107437708, -1.7355142375712174],
          [34.517107437708, -4.006680055924794],
          [36.417742203333, -4.006680055924794],
          [36.417742203333, -1.7355142375712174]]], null, false);
/***** End of imports. *****/

Map.centerObject(geometry);

// ---- Load and prepare S1 data --------------------------------
var imageCol = ee.ImageCollection('COPERNICUS/S1_GRD')
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VV'))
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VH'))
  .filter(ee.Filter.eq('instrumentMode', 'IW'))
  .filter(ee.Filter.eq('orbitProperties_pass', 'ASCENDING'))
  .filter(ee.Filter.eq('resolution_meters', 10))
  .filterDate('2019-07-01', '2021-02-28')
  .filterBounds(geometry);

print('S1 collection:', imageCol);

var s1median = imageCol.select('VV').median();
print('Median VV image:', s1median);
Map.addLayer(s1median, {min: -30, max: 0}, 'Median VV');

// ---- Method 1: selfMask() -----------------------------------
// Threshold: water has very low VV backscatter (< -17 dB).
// .lt(-17) returns 1 where water, 0 where land.
var water1 = s1median.lt(-17);
Map.addLayer(water1, {palette: ['blue', 'lightgreen']}, 'Binary water mask');

// selfMask(): hide the 0-pixels (land) — only water pixels shown.
var waterSelfMasked = water1.selfMask();
Map.addLayer(waterSelfMasked, {palette: ['gold']}, 'selfMask result (water only)');
print('selfMask result:', waterSelfMasked);

// ---- Method 2: updateMask() ---------------------------------
// Here we apply the binary mask to the original VV image.
// Where mask=0 (land), the VV image becomes transparent.
// Where mask=1 (water), the actual VV backscatter value is shown.
var water2 = s1median.lt(-17);
var vvWater = s1median.updateMask(water2);
Map.addLayer(vvWater, {min: -30, max: -17}, 'updateMask result (VV over water)');
print('updateMask result:', vvWater);

// SUMMARY:
//   selfMask  → display the mask itself, hiding zeros
//   updateMask → display another image, masked to a region of interest
