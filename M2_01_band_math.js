// =============================================================
// 09 - NDVI the Hard Way: Manual Band Arithmetic
// =============================================================
// Key concepts:
//   .subtract() / .divide() / .add() – pixel-wise band math
//   .rename()                        – give the output band a name
//
// NDVI = (NIR - Red) / (NIR + Red)
// For Landsat 8:  NIR = B5,  Red = B4
// NDVI range: -1 to +1  (vegetation typically 0.2 – 0.9)
//
// Understanding the manual formula prepares you for custom indices
// that don't have a built-in GEE function.

var image = ee.Image('LANDSAT/LC08/C02/T1_TOA/LC08_195026_20190419');

var red = image.select('B4');
var nir = image.select('B5');

// Manual NDVI formula using band math methods.
var ndvi = nir.subtract(red).divide(nir.add(red));
print('NDVI (unnamed band):', ndvi);

// Rename the output band for clarity.
var ndvi_named = ndvi.rename('NDVI');
print('NDVI (named band):', ndvi_named);

// Display: min=0 clips negative values (water, bare soil).
// max=1 saturates dense vegetation — adjust as needed.
Map.addLayer(ndvi_named, {min: 0, max: 1}, 'NDVI (manual)');
