// =============================================================
// 10 - NDVI the Easy Way: normalizedDifference()
// =============================================================
// Key concepts:
//   .normalizedDifference([bandA, bandB]) computes (A-B)/(A+B)
//   This is the standard shortcut for any normalized difference index.
//   The output band is named 'nd' by default — rename if needed.
//
// Note: the original filename had a space ('10_ndvi_the easy_way.js')
// which has been corrected here.

var image = ee.Image('LANDSAT/LC08/C02/T1_TOA/LC08_195026_20190419');

// normalizedDifference() takes [numerator_band, denominator_band].
// For NDVI: [NIR, Red] = [B5, B4].
var ndvi = image.normalizedDifference(['B5', 'B4']);

Map.addLayer(ndvi, {min: 0, max: 1}, 'NDVI (normalizedDifference)');

// TIP: The same function works for other indices:
//   NDWI (water)  → normalizedDifference(['B3', 'B5'])
//   NBR  (burn)   → normalizedDifference(['B5', 'B7'])
//   NDSI (snow)   → normalizedDifference(['B3', 'B6'])
