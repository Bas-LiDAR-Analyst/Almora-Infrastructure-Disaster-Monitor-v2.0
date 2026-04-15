// 1. UI ప్యానెల్ సెటప్ [cite: 47, 48]
var panel = ui.Panel({style: {width: '300px', padding: '10px'}});
var title = ui.Label({
  value: 'Almora Powerline Risk Dashboard v2.2',
  style: {fontSize: '20px', fontWeight: 'bold', color: 'red'}
});
panel.add(title);

var riskLabel = ui.Label('Current Risk Score: Calculating...', {fontWeight: 'bold'});
panel.add(riskLabel);

// 2. స్లైడర్ విడ్జెట్ [cite: 50, 51]
panel.add(ui.Label('Adjust NDVI Threshold (Sensitivity):'));
var thresholdSlider = ui.Slider({
  min: 0.1, max: 0.6, value: 0.35, step: 0.05,
  onChange: function(value) { updateMap(value); },
  style: {width: '250px'}
});
panel.add(thresholdSlider);
ui.root.insert(0, panel);

// 3. లొకేషన్ సెట్టింగ్స్ [cite: 52]
var mapCenter = ee.Geometry.Point([79.67, 29.63]); 
Map.centerObject(mapCenter, 13);

// 4. శాటిలైట్ డేటా (Sentinel-2) [cite: 52, 53]
var image = ee.ImageCollection('COPERNICUS/S2_SR')
  .filterBounds(mapCenter)
  .filterDate('2025-01-01', '2026-04-15')
  .sort('CLOUDY_PIXEL_PERCENTAGE').first();
var ndvi = image.normalizedDifference(['B8', 'B4']).rename('NDVI');

// 5. NASA FIRMS (Forest Fires) [cite: 54, 55]
var fireData = ee.ImageCollection('FIRMS')
                .filter(ee.Filter.date('2026-04-01', '2026-04-15'));
var fireVis = {min: 300, max: 500, palette: ['yellow', 'orange', 'red']};

// --- మీ స్వంత అసెట్ లోడింగ్ (Fix for Line 58) ---
// అసెట్ పాత్ సరిగ్గా ఇవ్వాలి 
var powerLines = ee.FeatureCollection('projects/my-first-ndvi-project/assets/Almora_Power_Lines');

// 6. ప్రధాన ఫంక్షన్ - మ్యాప్ అప్‌డేట్ [cite: 56, 61]
function updateMap(thresh) {
  Map.layers().reset();
  
  // మంటల లేయర్ [cite: 57]
  Map.addLayer(fireData.select('T21'), fireVis, 'Recent Forest Fires (NASA)');
  
  // పవర్ లైన్ల లేయర్ [cite: 61]
  Map.addLayer(powerLines, {color: 'orange'}, 'My Power Grid (QGIS)');
  
  // రిస్క్ జోన్ క్యాలిక్యులేషన్ - తాజా లాజిక్ [cite: 59, 60]
  var dangerZone = ndvi.gt(thresh).selfMask();
  var combinedBuffer = powerLines.map(function(f) { return f.buffer(50); }).union();
  
  // మ్యాప్ మీద రిస్క్ జోన్ చూపించడం [cite: 62]
  Map.addLayer(dangerZone.clip(combinedBuffer), {palette: ['red']}, 'IMMEDIATE RISK ZONE');

  // స్టాటిస్టిక్స్ క్యాలిక్యులేషన్ [cite: 64, 65]
  var stats = ndvi.reduceRegion({
    reducer: ee.Reducer.mean(),
    geometry: mapCenter.buffer(2000), 
    scale: 10
  });

  stats.evaluate(function(res) {
    if (res && res.NDVI) {
      var score = res.NDVI.toFixed(3);
      riskLabel.setValue('Area Avg Risk: ' + score);
      riskLabel.style().set('color', score > 0.3 ? 'red' : 'green');
    }
  });
}

// ప్రారంభ రన్ [cite: 66]
updateMap(0.35);
