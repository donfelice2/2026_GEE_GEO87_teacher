// =============================================================
// 18a - Time-Series Charts: ui.Chart.image.series()
// =============================================================
// Key concepts:
//   ui.Chart.image.series() – plots a band value over time for
//      all images in a collection over a given region
//   ee.Reducer.mean()       – aggregates pixels within the region
//      to a single value per image
//   .filterBounds()         – ensures only images covering the AOI
//      are used (important for correct scene counts)
//   .filter(ee.Filter.lt('CLOUD_COVER', 25)) – pre-filter clouds
//      before charting (reduces noise in the time series)
//
// Area: Stuttgart region, southern Germany

/**** Start of imports. If edited, may not auto-convert in the playground. ****/
var geometry =
    ee.Geometry.Polygon(
        [[[8.896598820197141, 48.63282126401099],
          [8.896598820197141, 48.45644278829091],
          [9.242668156134641, 48.45644278829091],
          [9.242668156134641, 48.63282126401099]]], null, false);
/***** End of imports. *****/

function addNDVI(image) {
  return image.addBands(image.normalizedDifference(['B5', 'B4']));
}

Map.centerObject(geometry);

// Build NDVI collection for 2018.
var with_ndvi = ee.ImageCollection('LANDSAT/LC08/C02/T1_TOA')
      .filterDate('2018-01-01', '2018-12-31')
      .filterBounds(geometry)
      .filter(ee.Filter.lt('CLOUD_COVER', 25))
      .map(addNDVI);

print('Number of scenes:', with_ndvi.size());

// ---- Time-series chart --------------------------------------
// The chart shows mean NDVI within the geometry for each image date.
// The peak in summer (Jun–Aug) corresponds to maximum vegetation.
print(ui.Chart.image.series({
  imageCollection: with_ndvi.select('nd'),
  region:          geometry,
  reducer:         ee.Reducer.mean()
  // Optional: add scale parameter for large regions (default: native resolution)
  // scale: 100
}));

// TIP: Click "Open in Charts" in the Console to see a larger, interactive
// version of the chart and download the underlying data as CSV.
