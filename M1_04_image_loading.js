// =============================================================
// 03 - Hello Image: Loading and Displaying a Single Image
// =============================================================
// Key concepts:
//   ee.Image       – a single raster image (one or many bands)
//   ee.Image.select() – pick one or more bands by name
//   Map.addLayer() – display a layer in the map panel
//   print()        – inspect the image metadata in the Console
//
// The geometry below is a bounding box in central Vietnam used
// to zoom the map. It was drawn with the GEE geometry tools and
// is passed in as an import at the top of the script.

/**** Start of imports. If edited, may not auto-convert in the playground. ****/
var geometry =
    /* color: #d63000 */
    /* shown: false */
    /* displayProperties: [{"type": "rectangle"}] */
    ee.Geometry.Polygon(
        [[[107.46582044315535, 16.547334521756277],
          [107.46582044315535, 16.39720487771517],
          [107.7102662439366,  16.39720487771517],
          [107.7102662439366,  16.547334521756277]]], null, false);
/***** End of imports. *****/

// ---- Load a single Sentinel-2 image by its full asset ID -----
// The ID encodes sensor, date, and tile (UTM tile 48QYD).
// Sentinel-2 Level-1C (TOA) reflectance values are scaled 0–10000.
var image = ee.Image('COPERNICUS/S2/20200624T031551_20200624T032157_T48QYD');

// Display an RGB composite. min/max are in the raw DN range (0–10000).
// Bands B4=Red, B3=Green, B2=Blue.
Map.addLayer(image, {min: 500, max: 2200, bands: ['B4', 'B3', 'B2']}, 'RGB');

// Print all image metadata (band names, projection, properties) to Console.
print(image);

// ---- Select a single band -----------------------------------
// NOTE: the original script contained a bug — it selected B1 but then
// tried to display it with bands ['B4','B3','B2'], which would fail because
// only B1 is present. The correct approach is shown below.
var b4 = image.select('B4');    // select the Red band only
Map.addLayer(b4, {min: 0, max: 3000}, 'Red band (B4)');

// TIP: Use print(image.bandNames()) to see all available band names.
print('Band names:', image.bandNames());
