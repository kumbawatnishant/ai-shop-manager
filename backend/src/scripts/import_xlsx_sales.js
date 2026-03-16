const path = require('path');
const fs = require('fs');
const xlsx = require('xlsx');
const db = require('../dbAdapter');
const { sync } = require('../models_sql');

async function main() {
  const argv = process.argv.slice(2);
  if (argv.length < 1) {
    console.error('Usage: node import_xlsx_sales.js <file.xlsx> [--shop=1]');
    process.exit(2);
  }
  const file = argv[0];
  const shopArg = argv.find(a => a.startsWith('--shop='));
  const shopId = shopArg ? Number(shopArg.split('=')[1]) : 1;

  if (!fs.existsSync(file)) {
    console.error('File not found:', file);
    process.exit(2);
  }

  // ensure DB models are synced
  await sync();

  const wb = xlsx.readFile(file);
  console.log('Workbook sheets:', wb.SheetNames.length);

  let imported = 0;

  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName];
    const rows = xlsx.utils.sheet_to_json(ws, { defval: null });
    console.log(`Processing sheet ${sheetName} rows=${rows.length}`);
    for (const r of rows) {
      // normalize keys (lowercase)
      const norm = {};
      for (const k of Object.keys(r)) norm[k.trim().toLowerCase()] = r[k];

      // heuristics for columns
      const dateVal = norm.date || norm.soldat || norm.sold_on || norm['sale date'] || norm['sold on'] || norm.datetime;
      const qtyVal = norm.qty || norm.quantity || norm.units || norm.qty_sold || norm.soldqty || norm['qty sold'];
      const priceVal = norm.price || norm.rate || norm.mrp || norm.amount || norm['price/unit'] || norm['unit price'];
      const codeVal = norm.code || norm.sku || norm.productcode || norm['product code'];
      const brandVal = norm.brand || norm.product || norm.name;
      const sizeVal = norm.size || norm.sizelabel || norm['size (ml)'] || norm['size ml'] || norm['pack'];

      if (!dateVal || !qtyVal) continue; // skip incomplete

      const soldAt = (dateVal instanceof Date) ? dateVal : new Date(String(dateVal));
      if (Number.isNaN(soldAt.getTime())) continue;

      const qty = Number(qtyVal) || 0;
      if (qty <= 0) continue;

      const price = Number(priceVal) || 0;
      // find or create product
      const prod = await db.findOrCreateProductByCodeOrBrand({ code: codeVal, brand: brandVal, name: brandVal });

      const item = { productId: prod.id, sizeLabel: sizeVal || 'standard', qty, price, soldAt };
      try {
        await db.createSales(shopId, [item]);
        imported++;
      } catch (e) {
        console.warn('Could not import row', e.message);
      }
    }
  }

  console.log('Imported sales rows:', imported);
  process.exit(0);
}

main().catch(err => { console.error(err); process.exit(1); });
