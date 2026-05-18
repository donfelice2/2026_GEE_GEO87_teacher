// =============================================================
// 06 - Styling a Collection: Visualization Parameters
// =============================================================
// Key concepts:
//   vizParams object   – bands, min, max, gamma for display
//   .select(['B[1-7]'])– regex band selection
//   .first()           – retrieve the first image in a collection
//   gamma              – per-channel display gamma correction
//
// Dataset: Landsat 8 OLI TOA reflectance (LANDSAT/LC08/C02/T1_TOA)
// Area of Interest: south-western USA (Nevada / Arizona)

/**** Start of imports. If edited, may not auto-convert in the playground. ****/
var aoi =
    /* color: #d63000 */
    ee.Geometry.Polygon(
        [[[-115.32695312499999, 36.61967042308436],
          [-115.32695312499999, 35.19598497202433],
          [-111.98710937499999, 35.19598497202433],
          [-111.98710937499999, 36.61967042308436]]], null, false);
/***** End of imports. *****/

var collection = ee.ImageCollection('LANDSAT/LC08/C02/T1_TOA')
    .filterBounds(aoi)
    .filterDate('2018-01-01', '2018-12-31')
    // Regex selects all bands from B1 to B7 (optical + SWIR).
    // This drops thermal bands (B10, B11) and QA bands.
    .select(['B[1-7]'])
    .filter(ee.Filter.lt('CLOUD_COVER', 10));

// ---- Visualization parameters object -----------------------
// Using a Near-Infrared false colour composite (B5-B4-B3):
//   Bright red = dense vegetation (high NIR reflectance)
//   Cyan/blue  = bare soil or urban
// gamma: per-channel brightness correction (< 1 = darker, > 1 = brighter).
var vizParams = {
  bands: ['B5', 'B4', 'B3'],
  min:   0.08,
  max:   0.3,
  gamma: [0.95, 1.1, 1]
};

// .first() picks the earliest image in the filtered collection.
// It is NOT guaranteed to be the best scene; here it just shows syntax.
print(collection.first());
Map.addLayer(collection.first(), vizParams, 'Landsat 8 NiR false color');

// TIP: To display the image with the least cloud cover, use:
//   collection.sort('CLOUD_COVER').first()
