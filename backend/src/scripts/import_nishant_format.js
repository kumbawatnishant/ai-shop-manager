const xlsx = require('xlsx');
const fs = require('fs');
const { sync } = require('../models_sql');
const db = require('../dbAdapter');

function parseDateRangeCell(val) {
  if (!val || typeof val !== 'string') return null;
  const m = val.match(/From\s*(\d{1,2})-(\d{1,2})-(\d{4})\s*to\s*(\d{1,2})-(\d{1,2})-(\d{4})/i);
  if (m) {
    // use end date
    const day = Number(m[4]), mon = Number(m[5]) - 1, yr = Number(m[6]);
    return new Date(yr, mon, day);
  }
  const m2 = val.match(/to\s*(\d{1,2})-(\d{1,2})-(\d{4})/i);
  if (m2) return new Date(Number(m2[3]), Number(m2[2]) - 1, Number(m2[1]));
  return null;
}

function extractNameAndSize(text) {
  if (!text || typeof text !== 'string') return { name: text, size: 'standard' };
  // Attempt to find size like '750ML' or '750 ML' or '750 ML' or '250 ML' or '500ML'
  const m = text.match(/(\d{2,4}\s*ml)/i);
  if (m) {
    const size = m[1].toLowerCase().replace(/\s+/,'');
    const name = text.replace(m[0], '').trim();
    return { name, sizeLabel: size };
  }
  // also handle sizes like '250 ML' with space
  const m2 = text.match(/(\d{2,4})\s*ml/i);
  if (m2) {
    const size = (m2[1] + 'ml').toLowerCase();
    const name = text.replace(m2[0], '').trim();
    return { name, sizeLabel: size };
  }
  // fallback: maybe size at end after space
  const parts = text.split(/\s+/);
  const last = parts[parts.length-1];
  if (/^\d{2,4}ml$/i.test(last) || /^\d{2,4}ml$/i.test(last.replace(/\s+/,''))) {
    const sizeLabel = last.toLowerCase();
    parts.pop();
    return { name: parts.join(' '), sizeLabel };
  }
  return { name: text.trim(), sizeLabel: 'standard' };
}

async function main(){
  const argv = process.argv.slice(2);
  if (argv.length < 1) { console.error('Usage: node import_nishant_format.js <file.xlsx> [--shop=1] [--last-days=7]'); process.exit(2); }
  const file = argv[0];
  const shopArg = argv.find(a => a.startsWith('--shop='));
  const shopId = shopArg ? Number(shopArg.split('=')[1]) : 1;
  const lastDaysArg = argv.find(a => a.startsWith('--last-days='));
  const lastDays = lastDaysArg ? Number(lastDaysArg.split('=')[1]) : null;
  if (!fs.existsSync(file)) { console.error('File not found', file); process.exit(2); }

  await sync();

  const wb = xlsx.readFile(file, { raw: false });
  let imported = 0;

  // choose sheets to process: either all or only the last N sheets
  const sheetNamesAll = wb.SheetNames;
  const sheetNames = lastDays && lastDays > 0 ? sheetNamesAll.slice(-lastDays) : sheetNamesAll;
  for (const sheetName of sheetNames) {
    const ws = wb.Sheets[sheetName];
    const rows = xlsx.utils.sheet_to_json(ws, { defval: null, raw: false });
    // try to detect date range in first 8 rows
    let soldAt = null;
    for (let i=0;i<Math.min(8, rows.length); i++) {
      const r = rows[i];
      for (const k of Object.keys(r)) {
        const d = parseDateRangeCell(String(r[k] || ''));
        if (d) { soldAt = d; break; }
      }
      if (soldAt) break;
    }
    // if sheet has no explicit date, and we're processing lastDays, map sheets to recent days
    if (!soldAt) {
      if (lastDays && lastDays > 0) {
        // determine index of this sheet within the selected list
        const idx = sheetNames.indexOf(sheetName); // 0..lastDays-1
        // Map idx 0 => earliest day (today - (lastDays-1)), last => today
        const daysBack = (sheetNames.length - 1) - idx;
        const d = new Date(); d.setDate(d.getDate() - daysBack);
        d.setHours(0,0,0,0);
        soldAt = d;
      } else {
        soldAt = new Date();
      }
    }

    // Determine column mapping: pick first non-empty key as product column, last key as qty
    if (!rows.length) continue;
    const sample = rows[3] || rows[2] || rows[0];
    const keys = Object.keys(sample || {});
    if (keys.length < 2) continue;
    const prodKey = keys[0];
    const qtyKey = keys[keys.length-1];

    for (const r of rows) {
      const prodVal = r[prodKey];
      const qtyVal = r[qtyKey];
      if (!prodVal) continue;
      const qty = Number(String(qtyVal).replace(/,/g, '').trim()) || 0;
      if (qty <= 0) continue;
      const { name, sizeLabel } = extractNameAndSize(String(prodVal));
      const prod = await db.findOrCreateProductByCodeOrBrand({ code: null, brand: name, name });
      const item = { productId: prod.id, sizeLabel: sizeLabel || 'standard', qty, price: 0, soldAt };
      try {
        await db.createSales(shopId, [item]);
        imported++;
      } catch (e) {
        console.warn('row import failed', e.message);
      }
    }
  }

  console.log('Imported sales rows:', imported);
  process.exit(0);
}

main().catch(e=>{console.error(e); process.exit(1);});
