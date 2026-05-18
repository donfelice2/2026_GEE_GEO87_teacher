// =============================================================
// 13 - Greenest Pixel Composite (qualityMosaic)
// =============================================================
// Key concepts:
//   .filter(ee.Filter.calendarRange()) – filter by month-of-year
//   .qualityMosaic('band')             – select pixels with the
//      highest value in the named band; corresponding pixels from
//      ALL other bands are taken from the same image.
//
// This approach produces a cloud-free composite that shows each
// pixel at peak vegetation — useful for land cover mapping.
//
// Dataset: Sentinel-2 Level-1C (COPERNICUS/S2)
// NOTE: For analysis prefer S2_SR (surface reflectance / Level-2A).
//       S2 uses different band names: NIR = B8, Red = B4.

/**** Start of imports. If edited, may not auto-convert in the playground. ****/
var geometry =
    /* color: #98ff00 */
    ee.Geometry.Polygon(
        [[[7.656498060847412,  49.11619854332413],
          [7.656498060847412,  47.270914109261454],
          [10.908451185847412, 47.270914109261454],
          [10.908451185847412, 49.11619854332413]]], null, false);
/***** End of imports. *****/

// NDVI function for Sentinel-2 (B8=NIR, B4=Red).
function addNDVI(input) {
  var ndvi = input.normalizedDifference(['B8', 'B4']);
  return input.addBands(ndvi);
}

Map.centerObject(geometry);

var collection = ee.ImageCollection('COPERNICUS/S2')
  .filterDate('2018-01-01', '2018-11-20')
  // Keep only summer months (May–September) to capture peak greenness.
  .filter(ee.Filter.calendarRange(5, 9, 'month'))
  .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
  .filterBounds(geometry);

// Display the raw collection for comparison.
Map.addLayer(collection, {min: 200, max: 2000, bands: ['B8','B4','B3']}, 'False colour (raw)');

// Add NDVI band to every image, then pick the "greenest" pixel.
// qualityMosaic selects the pixel with the maximum 'nd' value.
var with_ndvi  = collection.map(addNDVI);
var greenest   = with_ndvi.qualityMosaic('nd');

Map.addLayer(greenest, {min: 200, max: 2000, bands: ['B4','B3','B2']}, 'Greenest Pixel Composite');
print('Greenest pixel image:', greenest);

// TIP: You can also use qualityMosaic('B8') directly to maximise NIR,
// but using NDVI is better because it normalises for illumination.
