// =============================================================
// 22 - LandTrendr: Long-Term Vegetation Disturbance Detection
// =============================================================
// LandTrendr (Landsat-based Detection of Trends in Disturbance
// and Recovery) fits piecewise linear segments to a Landsat
// time series to detect and characterise disturbance events
// (deforestation, fire, storm damage, insect outbreak, etc.).
//
// REQUIREMENTS:
//   You must add the LT-GEE module to your GEE account:
//   https://code.earthengine.google.com/?accept_repo=users/emaprlab/public
//
// Original script: Justin Braaten, Zhiqiang Yang, Robert Kennedy
// Adapted by: Felix Bachofer, 23.05.2024
//
// Key parameters:
//   maxSegments     – max number of vertices in the fitted line
//   spikeThreshold  – controls smoothing of noisy inter-annual spikes
//   recoveryThreshold – max fraction of recovery allowed per year
//   pvalThreshold   – p-value for accepting a segmented vs unsegmented model
//   changeParams:
//     delta  – 'loss' (vegetation decrease) or 'gain'
//     mag    – minimum magnitude of change to report
//     dur    – maximum duration of change (years)
//     mmu    – minimum mapping unit (pixels)

// ---- User inputs --------------------------------------------
var startYear = 1994;
var endYear   = 2020;
var startDay  = '06-20';
var endDay    = '09-20';

// Study area: central Germany (Harz mountains — known spruce bark-beetle damage)
var coords = [[9.9994, 52.0083],
              [10.0296, 51.3749],
              [11.6748, 51.3749],
              [11.6858, 51.9761],
              [9.9994, 52.0083]];
var aoi   = ee.Geometry.Polygon(coords);
var index = 'NDVI';
var maskThese = ['cloud', 'shadow', 'snow', 'water'];

// LandTrendr algorithm parameters.
var runParams = {
  maxSegments:            6,
  spikeThreshold:         0.9,
  vertexCountOvershoot:   3,
  preventOneYearRecovery: true,
  recoveryThreshold:      0.25,
  pvalThreshold:          0.05,
  bestModelProportion:    0.75,
  minObservationsNeeded:  6
};

// Change detection parameters.
var changeParams = {
  delta:  'loss',
  sort:   'greatest',
  year:   {checked: true, start: 1994, end: 2020},
  mag:    {checked: true, value: 200,  operator: '>'},
  dur:    {checked: true, value: 4,    operator: '<'},
  preval: {checked: true, value: 300,  operator: '>'},
  mmu:    {checked: true, value: 11},
};

// ---- Load LT-GEE module and run LandTrendr ------------------
var ltgee = require('users/emaprlab/public:Modules/LandTrendr.js');
changeParams.index = index;

var lt        = ltgee.runLT(startYear, endYear, startDay, endDay,
                             aoi, index, [], runParams, maskThese);
var changeImg = ltgee.getChangeMap(lt, changeParams);

// ---- Display ------------------------------------------------
var palette = ['#9400D3','#4B0082','#0000FF','#00FF00','#FFFF00','#FF7F00','#FF0000'];

Map.centerObject(aoi, 11);

// Year of detection (YOD): when did disturbance begin?
Map.addLayer(changeImg.select(['yod']),
  {min: startYear, max: endYear, palette: palette}, 'Year of Detection');

// Magnitude: how large was the NDVI drop?
Map.addLayer(changeImg.select(['mag']),
  {min: 200, max: 800, palette: palette}, 'Magnitude of Change');

// ---- Export -------------------------------------------------
var region    = aoi.buffer(10000).bounds();
var exportImg = changeImg.clip(region).unmask(0).short();

Export.image.toDrive({
  image:          exportImg,
  description:    'lt-gee_disturbance_map',
  folder:         'lt-gee_disturbance_map',
  fileNamePrefix: 'lt-gee_disturbance_map',
  region:         region,
  scale:          30,
  crs:            'EPSG:4326',   // NOTE: original used EPSG:5070 (CONUS Albers)
                                  // which is inappropriate for Germany. Changed to WGS84.
  maxPixels:      1e13
});

// TIP: Use the LT-GEE Change Mapper app to explore parameters visually:
// https://emaprlab.users.earthengine.app/view/lt-gee-change-mapper
