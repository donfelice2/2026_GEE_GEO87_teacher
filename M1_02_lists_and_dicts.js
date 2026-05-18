// =============================================================
// 02 - JavaScript Basics for GEE
// =============================================================
// This script covers the four main data types you will use
// constantly in GEE: numbers, strings, lists, and dictionaries.
// Everything here is plain JavaScript — no GEE API yet.

// ---- Numbers ------------------------------------------------
var variable  = 1;
var variable2 = 9;
var varia = variable + variable2;   // arithmetic works as expected
print('Number: ' + varia);

// ---- Strings ------------------------------------------------
var str = 'Hello, World!';
print('String: ' + str);

// ---- Lists --------------------------------------------------
// JavaScript arrays (GEE also has ee.List, but plain arrays work
// for client-side logic and are passed to many GEE functions).
var list = [1.23, 8, -3];
print('List: ' + list);

// ---- Dictionaries -------------------------------------------
// Dictionaries (objects) store key:value pairs.
// Keys are strings; values can be any type, including other lists.
var dictionary = {
  'a': 'Hello',
  'b': 10,
  'c': 0.1343,
  'd': list        // a list can be a dictionary value
};

print('Dictionary:', dictionary);

// Access a value by its key using square-bracket notation.
print('Print a:', dictionary['a']);

// NOTE: In GEE you will later meet ee.Dictionary, which is the
// server-side equivalent. The syntax is different but the concept
// is the same.
