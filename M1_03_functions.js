// =============================================================
// 11 - NDVI as a Reusable Function
// =============================================================
// Key concepts:
//   JavaScript functions – encapsulate logic for reuse
//   .addBands()          – append new bands to an existing image
//                          (preserves original bands + adds new)
//
// Wrapping index computation in a function is the standard GEE
// pattern: the function can then be passed to .map() over a
// whole collection (see script 12).

// This function accepts any image as input, computes NDVI,
// and returns the original image with NDVI appended as a new band.
function addNdvi(input) {
  var ndvi = input.normalizedDifference(['B5', 'B4']);
  // addBands appends 'ndvi' (band name: 'nd') to the image.
  return input.addBands(ndvi);
}

var image    = ee.Image('LANDSAT/LC08/C02/T1_TOA/LC08_195026_20190419');
var with_ndvi = addNdvi(image);

// Verify: the output image now has all original bands + 'nd'.
print('Image with NDVI:', with_ndvi);
print('Band names:', with_ndvi.bandNames());

// Display only the NDVI band.
Map.addLayer(with_ndvi, {bands: ['nd'], min: 0, max: 1}, 'NDVI');
