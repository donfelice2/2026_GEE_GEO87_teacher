// =============================================================
// M1_06 — Client vs. Server Side in GEE
// =============================================================
// This is one of the most important conceptual topics in GEE.
// Misunderstanding it causes silent bugs that are very hard to debug.
//
// THE CORE DISTINCTION:
//   Client side = JavaScript running in your browser RIGHT NOW.
//                 Variables here are plain JS values: numbers, strings,
//                 arrays, booleans. You can use if/else, for-loops, console.log.
//
//   Server side = Computation deferred to Google's servers.
//                 Variables here are "proxy objects": ee.Number, ee.String,
//                 ee.List, ee.Image, ee.ImageCollection, etc.
//                 These look like values but are LAZY — they hold a
//                 description of a computation, not the result.
//
// GEE sends the entire computation graph to Google servers when you
// call print(), Map.addLayer(), Export, or .evaluate().
//
// RULE OF THUMB:
//   If you can see "ee." in front of the type, it is server-side.
//   If it is a plain JS literal (3, 'hello', [1,2,3], true), it is client-side.

// ============================================================
// PART 1: print() does NOT mean the value exists client-side
// ============================================================

var image = ee.Image('LANDSAT/LC08/C02/T1_TOA/LC08_195026_20190419');

// print() sends a REQUEST to the server and shows the result
// in the Console. The JS variable 'image' itself is just a proxy.
print('Image object:', image);

// You CANNOT do this — it will print "[object Object]", not a number:
var cloudCover = image.get('CLOUD_COVER');
print('cloudCover is a server-side object:', cloudCover);
// cloudCover is an ee.ComputedObject — NOT a JS number yet.

// ---- Proof that it is not a JS number ----------------------
// This if-statement runs immediately in JS. cloudCover has not been
// evaluated yet, so this always prints 'yes — it is truthy as a JS object'
// regardless of the actual cloud cover value.
if (cloudCover) {
  print('JS sees cloudCover as truthy — this does not mean cloud cover > 0!');
}

// ============================================================
// PART 2: How to use server-side values in conditions
// ============================================================

// WRONG: You cannot use a server-side value in a JS if-statement.
// The following would always execute the 'if' branch:
// if (image.get('CLOUD_COVER') < 10) { ... }   // BROKEN

// CORRECT approach 1: Use .evaluate() to bring a value client-side.
// evaluate() is asynchronous — it takes a callback function.
cloudCover.evaluate(function(val) {
  print('Actual cloud cover value (client-side now):', val);
  if (val < 10) {
    print('This scene is clear!');
  } else {
    print('This scene is cloudy.');
  }
});

// CORRECT approach 2: Use server-side conditional logic.
// ee.Algorithms.If() evaluates a condition server-side.
var label = ee.Algorithms.If(
  image.get('CLOUD_COVER').lt(10),   // server-side condition
  'Clear scene',                      // true result
  'Cloudy scene'                      // false result
);
print('Server-side conditional result:', label);

// ============================================================
// PART 3: Loops vs .map()
// ============================================================

// WRONG: A JS for-loop cannot iterate over an ee.ImageCollection.
// The collection size is not known client-side until evaluated.
var col = ee.ImageCollection('LANDSAT/LC08/C02/T1_TOA')
  .filterDate('2020-01-01','2020-03-01')
  .filterBounds(ee.Geometry.Point([10.0, 48.0]));

// This loop runs ONCE — it does not iterate over images:
// for (var i = 0; i < col.size(); i++) { ... }  // BROKEN — col.size() is ee.Number

// CORRECT: Use .map() for per-image operations (server-side loop).
var withNDVI = col.map(function(image) {
  return image.addBands(image.normalizedDifference(['B5','B4']).rename('ndvi'));
});
print('Collection with NDVI (server-side map):', withNDVI);

// ============================================================
// PART 4: getInfo() — use sparingly
// ============================================================

// getInfo() is a SYNCHRONOUS call that blocks the browser until
// the server responds. It can cause timeouts on large objects.
// Only use it for small scalar values during development/debugging.
var size = col.size().getInfo();  // blocks — returns a JS number
print('Collection size as JS number:', size);
// Now you CAN use it in a loop (though .map() is always preferred):
for (var i = 0; i < size; i++) {
  // This works but is inefficient — use .map() instead.
}

// ============================================================
// SUMMARY TABLE (print to console for reference)
// ============================================================
print('--- CLIENT vs SERVER SUMMARY ---');
print('JS number:      var x = 5;            → client-side, immediate');
print('ee.Number:      ee.Number(5)          → server-side, lazy');
print('JS array:       [1, 2, 3]             → client-side');
print('ee.List:        ee.List([1, 2, 3])    → server-side');
print('JS if/for:      if (...) / for (...)  → client-side only');
print('ee.Algs.If:     ee.Algorithms.If()    → server-side conditional');
print('.map():         col.map(fn)           → server-side loop');
print('.evaluate():    val.evaluate(cb)      → async: server → client');
print('.getInfo():     val.getInfo()         → sync: server → client (use sparingly)');
