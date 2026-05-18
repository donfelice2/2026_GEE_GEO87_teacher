// =============================================================
// 05 - Filtering an ImageCollection
// =============================================================
// Key concepts:
//   ee.ImageCollection – a stack of images (e.g. all Landsat scenes)
//   .filterDate()      – keep only images within a date range
//   .filter()          – apply a metadata filter (here: cloud cover)
//   .filterBounds()    – keep only images overlapping a geometry
//   ee.Filter.lt()     – "less than" filter on a metadata property
//
// Dataset: Landsat 5 TM Top-Of-Atmosphere reflectance
//          Collection 2, Tier 2 (LANDSAT/LT05/C02/T2_TOA)

/**** Start of imports. If edited, may not auto-convert in the playground. ****/
var geometry =
    /* color: #d63000 */
    ee.Geometry.Polygon(
        [[[9.8016687061222,  48.08931113072229],
          [9.8016687061222,  47.53597250048694],
          [10.8563562061222, 47.53597250048694],
          [10.8563562061222, 48.08931113072229]]], null, false);

// The collection is also declared as an import so it appears in the
// imports panel — but we re-declare it below for clarity.
var imageCollection = ee.ImageCollection('LANDSAT/LT05/C02/T2_TOA');
/***** End of imports. *****/

// ---- Apply three filters in sequence ------------------------
// Filters are chained with dot notation. The order does not
// affect the result but filtering by date first is fastest.
var collection = imageCollection
  .filterDate('1970-02-01', '1985-09-01')         // date range
  .filter(ee.Filter.lt('CLOUD_COVER', 10))         // max 10% cloud
  .filterBounds(geometry);                          // overlaps AOI

// Display the filtered collection (GEE shows the mosaic of all images).
Map.addLayer(collection, {}, 'L5 filtered');

// Print the collection to inspect how many images remain and their metadata.
print(collection);

// ---- Notes --------------------------------------------------
// 1. LANDSAT/LT05/C02/T2_TOA is Tier 2 (includes scenes not meeting
//    geometric/radiometric standards of Tier 1). For analysis use
//    C02/T1_TOA or C02/T1_L2 where possible.
// 2. The commented-out block below loads Landsat 2 for comparison.
//    Uncomment to experiment with older data.

/*
var collection2 = ee.ImageCollection('LANDSAT/LM02/C01/T2')
  .filterDate('1970-02-01', '1985-09-01')
  .filterBounds(geometry);
Map.addLayer(collection2);
*/
