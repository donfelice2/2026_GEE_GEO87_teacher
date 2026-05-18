// =============================================================
// 12 - Mapping a Function Over an ImageCollection
// =============================================================
// Key concepts:
//   .map(function)  – apply a function to every image in a collection
//                     This is the GEE equivalent of a loop, executed
//                     server-side (efficient, scalable).
//   Map.centerObject() – pan/zoom the map to a geometry
//
// IMPORTANT: The 'geometry' variable must be defined in the imports
// panel (drawn interactively in the GEE Code Editor) OR defined below.
// Here we define a placeholder so the script is self-contained.

// Define an AOI for centering the map (replace with your own geometry).
var geometry = ee.Geometry.Point([10.5, 51.0]); // central Germany

function addNDVI(input) {
  var ndvi = input.normalizedDifference(['B5', 'B4']);
  return input.addBands(ndvi);  // output band name: 'nd'
}

// Center the map on the geometry before loading data.
Map.centerObject(geometry);

var collection = ee.ImageCollection('LANDSAT/LC08/C02/T1_TOA');
var filtered   = collection.filterDate('2015-02-01', '2015-09-01');

// Display the raw collection first (mosaic view).
Map.addLayer(filtered, {min: 0, max: 0.3, bands: ['B4','B3','B2']}, 'RGB');

// .map() applies addNDVI to every image — each image in the output
// collection now contains all original bands PLUS the 'nd' NDVI band.
var with_ndvi = filtered.map(addNDVI);
Map.addLayer(with_ndvi, {bands: ['nd'], min: 0, max: 1}, 'NDVI collection');

// Verify: print the first image to confirm the band was added.
print('First image with NDVI:', with_ndvi.first());

// NOTE: .map() must be used instead of a JS for-loop for server-side
// collections. A for-loop over an ee.ImageCollection will not work.
