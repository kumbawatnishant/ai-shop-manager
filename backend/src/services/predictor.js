const tf = require('@tensorflow/tfjs');
const fs = require('fs');
const path = require('path');

const MODEL_BASE = path.join(process.cwd(), 'models_cache');
fs.mkdirSync(MODEL_BASE, { recursive: true });

function safeName(s) {
  return s.toString().replace(/[^a-zA-Z0-9_-]/g, '_');
}

// Create windowed dataset from series
function createWindowed(series, windowSize) {
  const xs = [];
  const ys = [];
  for (let i = 0; i + windowSize < series.length; i++) {
    xs.push(series.slice(i, i + windowSize));
    ys.push([series[i + windowSize]]);
  }
  return { xs, ys };
}

async function trainWindowedModel(series, windowSize = 14, epochs = 120) {
  const { xs, ys } = createWindowed(series, windowSize);
  // allow training on sparser data for demo purposes (require at least 2 windows)
  if (xs.length < 2) return null; // not enough data

  const xTensor = tf.tensor2d(xs);
  const yTensor = tf.tensor2d(ys);

  const model = tf.sequential();
  model.add(tf.layers.dense({ units: 64, activation: 'relu', inputShape: [windowSize] }));
  model.add(tf.layers.dropout({ rate: 0.2 }));
  model.add(tf.layers.dense({ units: 32, activation: 'relu' }));
  model.add(tf.layers.dense({ units: 1 }));

  model.compile({ optimizer: tf.train.adam(0.01), loss: 'meanSquaredError' });

  await model.fit(xTensor, yTensor, { epochs, verbose: 0 });

  tf.dispose([xTensor, yTensor]);
  return model;
}

async function saveModel(model, shopId, productId, sizeLabel) {
  const dir = path.join(MODEL_BASE, `${safeName(shopId)}__${safeName(productId)}__${safeName(sizeLabel||'std')}`);
  await fs.promises.mkdir(dir, { recursive: true });
  const uri = `file://${dir}`;
  await model.save(uri);
  return dir;
}

async function loadModelIfExists(shopId, productId, sizeLabel) {
  const dir = path.join(MODEL_BASE, `${safeName(shopId)}__${safeName(productId)}__${safeName(sizeLabel||'std')}`);
  const json = path.join(dir, 'model.json');
  if (!fs.existsSync(json)) return null;
  const uri = `file://${dir}`;
  const model = await tf.loadLayersModel(uri + '/model.json');
  return model;
}

// Forecast sequentially using last window and model
async function forecastWithModel(model, series, windowSize, days) {
  const results = [];
  let buffer = series.slice(-windowSize);
  for (let i = 0; i < days; i++) {
    const input = tf.tensor2d([buffer]);
    const pred = model.predict(input);
    const val = (await pred.data())[0];
    const rounded = Math.round(Math.max(0, val));
    const next = rounded;
    results.push(next);
    buffer = buffer.slice(1).concat([next]);
    tf.dispose([input, pred]);
  }
  return results;
}

// Train and save model, return forecasts
async function trainSaveAndForecast(series, shopId, productId, sizeLabel, windowSize = 14) {
  const model = await trainWindowedModel(series, windowSize);
  if (!model) return null;
  // Note: model saving to filesystem may not be supported in this environment (no tfjs-node).
  // We skip persisting the model here to avoid save handler errors; forecasts will still be returned.
  const f7 = await forecastWithModel(model, series, windowSize, 7);
  const f30 = await forecastWithModel(model, series, windowSize, 30);
  model.dispose();
  return { forecast7: f7, forecast30: f30 };
}

// Predict either using existing model or training new (and saving)
async function predictSeries(series, shopId, productId, sizeLabel, windowSize = 14) {
  // try load
  let model = await loadModelIfExists(shopId, productId, sizeLabel);
  if (model) {
    const f7 = await forecastWithModel(model, series, windowSize, 7);
    const f30 = await forecastWithModel(model, series, windowSize, 30);
    model.dispose();
    return { fromCache: true, forecast7: f7, forecast30: f30 };
  }
  // train and save
  const res = await trainSaveAndForecast(series, shopId, productId, sizeLabel, windowSize);
  if (!res) return null;
  return { fromCache: false, forecast7: res.forecast7, forecast30: res.forecast30 };
}

module.exports = { trainWindowedModel, saveModel, loadModelIfExists, trainSaveAndForecast, predictSeries };
