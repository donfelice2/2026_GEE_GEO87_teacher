// =============================================================
// 04 - Styling an Image: Palettes and Terrain Derivatives
// =============================================================
// Key concepts:
//   palette parameter – custom color ramps for single-band images
//   ee.Terrain.slope() – compute slope from a DEM
//   .select()          – extract a single named band
//
// Dataset: SRTM 90m DEM (CGIAR/SRTM90_V4)
// The SRTM elevation values are in metres above sea level.

var srtm = ee.Image('CGIAR/SRTM90_V4');

// Print to inspect band names and spatial resolution.
print(srtm);

// Display elevation with a 4-colour palette.
// Palette colours are applied linearly between min and max.
// Note: values above max are clipped to the last colour.
Map.addLayer(srtm, {min: 0, max: 1000,
  palette: ['blue', 'green', 'red', 'yellow']}, 'Elevation');

// ---- Terrain derivatives ------------------------------------
// The SRTM image has one band called 'elevation'.
// We must select it before passing to ee.Terrain functions.
var elevation = srtm.select('elevation');

// ee.Terrain.slope() returns slope in degrees (0–90°).
var slope = ee.Terrain.slope(elevation);
Map.addLayer(slope, {min: 0, max: 25}, 'Slope (degrees)');

// TIP: ee.Terrain also provides .aspect() and .hillshade().
// TIP: For global DEM coverage you can also use NASA SRTM
//      'USGS/SRTMGL1_003' at 30m resolution.
