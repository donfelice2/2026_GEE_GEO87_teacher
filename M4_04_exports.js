// =============================================================
// 15 - Exporting: Save a Greenest Pixel Composite to Drive
// =============================================================
// Key concepts:
//   Export.image.toDrive() – export a raster to Google Drive
//     description – task name (appears in Tasks tab)
//     region      – the spatial extent to export
//     scale       – output pixel size in metres
//   .select(['nd']) – export only the NDVI band (smaller file)
//
// Once you click "Run" in the Tasks tab, GEE processes the
// export asynchronously. Files appear in your Google Drive.

/**** Start of imports. If edited, may not auto-convert in the playground. ****/
var geometry = /* color: #ff0000 */ee.Geometry.Polygon(
        [[[-6.9488525390625, 53.556626004824615],
          [-6.9488525390625, 53.13688533380001],
          [-6.0205078125,    53.13688533380001],
          [-6.0205078125,    53.556626004824615]]], null, false);
/***** End of imports. *****/

// NDVI function for Landsat 8 (B5=NIR, B4=Red).
function addNDVI(image) {
  return image.addBands(image.normalizedDifference(['B5', 'B4']));
}

Map.centerObject(geometry);

// Build a greenest-pixel composite for Ireland, 2015.
var greenest = ee.ImageCollection('LANDSAT/LC08/C02/T1_TOA')
      .filterDate('2015-02-01', '2015-09-01')
      .map(addNDVI)
      .qualityMosaic('nd');

Map.addLayer(greenest, {max: 0.3, bands: ['B4','B3','B2']}, 'RGB composite');

// ---- Export -------------------------------------------------
// We export only the 'nd' (NDVI) band to keep the file small.
// scale: 100m is used here to speed up the export.
// For full-resolution use scale: 30 (Landsat native).
Export.image.toDrive({
  image:       greenest.select(['nd']),
  description: 'GreenestPixel_NDVI',
  region:      geometry,
  scale:       100,
  // Optional: add a folder name to keep your Drive organised.
  // folder:   'GEE_exports'
});

// TIP: You can also export to Google Cloud Storage with
//      Export.image.toCloudStorage() or to a GEE Asset with
//      Export.image.toAsset().
