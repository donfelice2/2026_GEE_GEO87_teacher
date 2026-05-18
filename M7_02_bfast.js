// =============================================================
// 23 - BFAST Monitor: Near-Real-Time Change Detection
// =============================================================
// BFAST Monitor detects structural breaks in a vegetation time series
// by comparing a monitoring period against a stable history period.
// It is particularly suited for detecting new deforestation.
//
// This script uses an external GEE implementation:
//   require('users/andreim/geeMonitor:monitor.js')
//
// KEY BUGS IN THE ORIGINAL SCRIPT (documented for students):
//   1. The geometry filter used the FAO GAUL feature for "Schwaben"
//      but the variable was named 'norway' — misleading name corrected.
//   2. 'var test = bfastMonitor()' called the function with NO arguments
//      at the end — this fails because bfastMonitor() is defined in the
//      external module, not in this script's scope. Removed.
//   3. Several Map.addLayer() calls were commented out inconsistently.
//      Cleaned up.
//
// NOTE: The external module 'users/andreim/geeMonitor:monitor.js' may
// not be publicly accessible. If it fails, use script 23_bfast_2 which
// implements BFAST Monitor directly without an external dependency.

// ---- Study area ---------------------------------------------
// Schwaben district, Bavaria (named 'norway' in original — corrected).
var schwaben = ee.FeatureCollection('FAO/GAUL_SIMPLIFIED_500m/2015/level2')
               .filter(ee.Filter.eq('ADM2_NAME', 'Schwaben'));

// Random sample of 100 points within the district.
var myPoints = ee.FeatureCollection.randomPoints(schwaben, 100);
Map.addLayer(myPoints, {}, 'Sample points');

// ---- Load BFAST Monitor module ------------------------------
var engine = require('users/andreim/geeMonitor:monitor.js');

// ---- Parameters ---------------------------------------------
var roi              = myPoints;
var historyStart     = '2017-01-01';
var historyEnd       = '2018-12-31';
var monitoringStart  = '2019-01-01';
var monitoringEnd    = '2020-12-31';
var h                = 0.25;   // bandwidth: fraction of history period
var period           = 2;      // monitoring period length multiple
var alpha            = 0.05;   // significance level
var magnitudeThreshold = 0;    // minimum magnitude for flagging change
var harmonics        = 1;      // number of harmonic terms in the model

// ---- Run BFAST Monitor --------------------------------------
var result = engine.bfastMonitor(
  roi, historyStart, historyEnd,
  monitoringStart, monitoringEnd,
  h, period, alpha, magnitudeThreshold, harmonics
);

print('BFAST result object:', result);

// The result contains: bfastResults (ImageCollection), residuals,
// predictedValues, mresiduals.
// Index "1" in bfastResults typically contains the time-of-change image.
var changeImage = result.bfastResults
  .filter(ee.Filter.eq('system:index', '1'))
  .first();

// Display time of change (year + fraction).
Map.addLayer(changeImage, {
  min: 2019, max: 2021,
  palette: ['00BFFF','CC2EFA','A901DB','6A0888','5858FA','0101DF','2E2EFE','0B0B61']
}, 'BFAST: time of change');

Map.centerObject(roi, 11);
Map.addLayer(roi, {}, 'ROI');

// TIP: If the external module is not accessible, use script 23_bfast_2
// which is a self-contained implementation of the same algorithm.
