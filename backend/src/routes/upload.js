const express = require('express');
const router = express.Router();
const xlsx = require('xlsx');
const { Product, ShopStock, Sale, UploadHistory, Purchase } = require('../models_sql');

function parseDateRangeCell(val) {
  if (!val || typeof val !== 'string') return null;
  // Match "AS ON DD-MM-YYYY"
  let m = val.match(/as on\s*(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/i);
  if (m) {
    return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  }
  // Match "From DD-MM-YYYY to DD-MM-YYYY"
  m = val.match(/from\s*(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\s*to\s*(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/i);
  if (m) {
    return new Date(Number(m[6]), Number(m[5]) - 1, 15);
  }
  // Match YYYY-MM-DD
  m = val.match(/(?:Date\s*[:|-]?\s*|for\s*|sales\s*)?\s*(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/i);
  if (m) {
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }
  // Match DD-MM-YYYY
  m = val.match(/(?:Date\s*[:|-]?\s*|for\s*|sales\s*)?\s*(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/i);
  if (m) {
    return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  }
  // Match "Month YYYY" (e.g. "April 2025")
  m = val.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*(?:20\d\d)\b/i);
  if (m) {
     const monthNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
     const mon = monthNames.indexOf(m[1].toLowerCase());
     const yrMatch = val.match(/\b(20\d\d)\b/);
     if (mon !== -1 && yrMatch) {
        return new Date(Number(yrMatch[1]), mon, 15);
     }
  }

  // Aggressive Fallback: Look for ANY month name and ANY 202X year in the string
  const monthNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const lowerVal = val.toLowerCase();
  for (let i = 0; i < monthNames.length; i++) {
     if (lowerVal.includes(monthNames[i]) && /202\d/.test(lowerVal)) {
        return new Date(parseInt(lowerVal.match(/202\d/)[0]), i, 15);
     }
  }

  return null;
}

function generateProductCode(rawName) {
  let n = String(rawName).toLowerCase().trim();
  const replacements = {
    'peipers': 'pipers',
    'absolute': 'absolut',
    'raasberri': 'raspberri',
    'chives': 'chivas',
    'sctoch': 'scotch',
    'scottish': 'scotch',
    'imperal': 'imperial',
    'rantham bore': 'ranthambore',
    'speical': 'special',
    'coffie': 'coffee',
    'coffe': 'coffee',
    'jhony': 'johnnie',
    'johny': 'johnnie',
    'walek': 'walker',
    'waler': 'walker',
    'lebal': 'label',
    'mong': 'monk',
    'smironoff': 'smirnoff',
    'gelenlivet': 'glenlivet',
    'glienlivet': 'glenlivet',
    'blender pride': 'blenders pride',
    'indiri': 'indri',
    'jailsalmer': 'jaisalmer',
    'years': 'yr',
    'year': 'yr',
    'coctail': 'cocktail',
    'mc dowell': 'mcdowell',
    'mcdowells': 'mcdowell',
    'god father': 'godfather',
    'no. 1': 'no 1',
    'no.1': 'no 1'
  };
  for (const [bad, good] of Object.entries(replacements)) {
    n = n.split(bad).join(good);
  }
  n = n.replace(/\b(whisky|whiskey|scotch|rum|vodka|gin|beer|wine|brandy)\b/g, '');
  n = n.replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  
  if (n.includes('8-pm-premium-black-rare')) return '8-pm-black';
  if (n.includes('100-pipers-exceptional')) return '100-pipers';
  if (n.includes('100-piper')) return '100-pipers';
  if (n.includes('mcdowell-no-1-reserve')) return 'mcdowell-no-1';
  if (n.includes('tuborg-strong-supreme')) return 'tuborg-strong';
  if (n.includes('tuborg-strong-danish')) return 'tuborg-strong';
  if (n.includes('all-season-double-barrel-collection')) return 'all-season-double-barrel';
  if (n.includes('godfather-the-legendary')) return 'godfather-legendary';
  if (n.includes('bacardi-superior-white')) return 'bacardi-white';
  if (n.includes('black-white-blended')) return 'black-white';

  return n;
}

function normalizeName(n) {
  return String(n).toLowerCase().replace(/[^a-z0-9]/g, '');
}

function extractNameAndSize(text) {
  if (!text || typeof text !== 'string') return { name: text, sizeLabel: 'standard' };
  const m = text.match(/(\d{2,4})\s*ml/i);
  if (m) {
    const size = (m[1] + 'ml').toLowerCase();
    const name = text.replace(m[0], '').trim().replace(/-$/, '').trim();
    return { name, sizeLabel: size };
  }
  return { name: text.trim(), sizeLabel: 'standard' };
}

function getCaseSize(sizeLabel) {
  if (['750ml', '650ml', '700ml'].includes(sizeLabel)) return 12;
  if (['375ml', '330ml', '500ml', '250ml', '200ml'].includes(sizeLabel)) return 24;
  if (['180ml', '187ml'].includes(sizeLabel)) return 48;
  return 1;
}

const SIZE_MAPPING = {
  'qts': '750ml',
  '750ml': '750ml',
  'pint': '375ml',
  '375ml': '375ml',
  'nips': '180ml',
  '180ml': '180ml',
  '200ml': '200ml',
  '200': '200ml',
  '250ml': '250ml',
  '250': '250ml',
  '650ml': '650ml',
  '500ml': '500ml',
  '330ml': '330ml'
};

const TARGET_SIZES = [
  { label: '750ml', terms: ['qts', '750', '750ml'] },
  { label: '375ml', terms: ['pint', '375', '375ml'] },
  { label: '180ml', terms: ['nips', '180', '180ml'] },
  { label: '200ml', terms: ['200', '200ml'] },
  { label: '250ml', terms: ['250', '250ml'] },
  { label: '650ml', terms: ['650', '650ml', 'botls', 'btls'] },
  { label: '500ml', terms: ['500', '500ml', 'can'] },
  { label: '330ml', terms: ['330', '330ml', 'pint'] }
];

// Helper to map columns based on block headers (MRP, QTY, AMT) and size headers
function mapColumns(blockHeaderRow, sizeHeaderRow, importType) {
  let colMap = [];
  const blocks = []; 
  let currentBlock = null;

  for (let i = 0; i < blockHeaderRow.length; i++) {
    const cell = String(blockHeaderRow[i] || '').toLowerCase().trim();
    if (!cell) continue;

    let type = null;
    let subType = null;

    if (cell.includes('mrp') || cell.includes('rate') || cell.includes('price')) {
      type = 'mrp';
    } else if (cell.includes('amount') || cell.includes('amt') || cell.includes('total')) {
      type = 'amt';
    } else if (cell.includes('quantity') || cell.includes('qty') || cell.includes('stock') || cell.includes('sale') || cell.includes('sold') || cell.includes('out') || cell.includes('closing') || cell.includes('balance')) {
      type = 'qty';
      if (cell.includes('out') || cell.includes('sale') || cell.includes('sold')) subType = 'sales_qty';
      else if (cell.includes('stock') || cell.includes('closing') || cell.includes('balance') || cell.includes('status')) subType = 'stock_qty';
    }

    if (type) {
      if (currentBlock) currentBlock.end = i - 1;
      currentBlock = { type, subType, start: i, end: 999 };
      blocks.push(currentBlock);
    }
  }

  const sizeCells = sizeHeaderRow.map(s => String(s || '').toLowerCase().replace(/\s+/g, ''));

  let firstSizeIdx = -1;
  for (let i = 0; i < sizeCells.length; i++) {
    const cell = sizeCells[i];
    if (!cell) continue;
    const isSize = TARGET_SIZES.some(target => target.terms.some(t => cell === t || cell === t + 'ml' || cell + 'ml' === t || cell.replace('ml', '') === t));
    if (isSize) {
      firstSizeIdx = i;
      break;
    }
  }
  
  let firstBlockStart = blocks.length > 0 ? blocks[0].start : -1;
  if (firstSizeIdx !== -1 && firstBlockStart !== -1 && firstSizeIdx < firstBlockStart) {
    const sizeShift = firstBlockStart - firstSizeIdx;
    sizeCells.unshift(...Array(sizeShift).fill(''));
  }

  TARGET_SIZES.forEach(target => {
    let mrpIdx = -1, qtyIdx = -1, amtIdx = -1;
    const matches = [];

    sizeCells.forEach((cell, idx) => {
      if (!cell) return;
      const isMatch = target.terms.some(t => cell === t || cell === t + 'ml' || cell + 'ml' === t || cell.replace('ml', '') === t);
      if (isMatch) matches.push(idx);
    });

    matches.forEach(idx => {
      const block = blocks.find(b => idx >= b.start && idx <= b.end);
      if (block) {
        if (block.type === 'mrp' && mrpIdx === -1) {
          mrpIdx = idx;
        } else if (block.type === 'qty') {
          if (importType === 'sales' && block.subType === 'sales_qty') qtyIdx = idx;
          else if (importType === 'stock' && block.subType === 'stock_qty') qtyIdx = idx;
          else if (qtyIdx === -1) qtyIdx = idx;
        } else if (block.type === 'amt' && amtIdx === -1) {
          amtIdx = idx;
        }
      }
    });

    if (blocks.length > 0) {
      const mrpBlock = blocks.find(b => b.type === 'mrp');
      const qtyBlock = blocks.find(b => b.type === 'qty' && ((importType === 'sales' && b.subType === 'sales_qty') || (importType === 'stock' && b.subType === 'stock_qty'))) || blocks.find(b => b.type === 'qty');
      const amtBlock = blocks.find(b => b.type === 'amt');

      if (mrpIdx > -1 && qtyIdx === -1 && qtyBlock && mrpBlock) qtyIdx = mrpIdx - mrpBlock.start + qtyBlock.start;
      if (mrpIdx > -1 && amtIdx === -1 && amtBlock && mrpBlock) amtIdx = mrpIdx - mrpBlock.start + amtBlock.start;
      if (qtyIdx > -1 && mrpIdx === -1 && mrpBlock && qtyBlock) mrpIdx = qtyIdx - qtyBlock.start + mrpBlock.start;
    } else if (matches.length > 0) {
      if (importType === 'stock') {
        qtyIdx = matches[0];
      } else {
        if (matches.length >= 3) {
          mrpIdx = matches[0]; qtyIdx = matches[1]; amtIdx = matches[2];
        } else if (matches.length === 2) {
          mrpIdx = matches[0]; qtyIdx = matches[1];
        } else if (matches.length === 1) {
          mrpIdx = matches[0]; qtyIdx = mrpIdx + 4; amtIdx = mrpIdx + 8;
        }
      }
    }
    
    if (mrpIdx > -1 || qtyIdx > -1 || amtIdx > -1) {
      colMap.push({ sizeLabel: target.label, mrpIdx, qtyIdx, amtIdx });
    }
  });
  return colMap;
}

router.get('/history', async (req, res) => {
  try {
    const { shopId } = req.query;
    if (!shopId) return res.status(400).json({ error: 'shopId required' });
    const history = await UploadHistory.findAll({
      where: { shopId },
      order: [['createdAt', 'DESC']],
      limit: 50
    });
    res.json({ ok: true, items: history });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/excel', async (req, res) => {
  try {
    const { fileBase64, shopId = 1, type, fileName } = req.body; // type: 'stock' or 'sales'
    if (!fileBase64) return res.status(400).json({ error: 'No file' });

    const buf = Buffer.from(fileBase64, 'base64');
    const wb = xlsx.read(buf, { type: 'buffer' });

    let processed = 0;
    let sheetsProcessed = 0;

    // Iterate ALL sheets (e.g. 7 days of data)
    for (const sheetName of wb.SheetNames) {
      const ws = wb.Sheets[sheetName];
      
      // 1. Scan top rows (raw) to find Date and Header Row index
      const rawRows = xlsx.utils.sheet_to_json(ws, { header: 1, defval: "" });
      if (!rawRows || rawRows.length === 0) continue;

      let sheetDate = new Date(); // Default to now
      let headerRowIdx = 0;
      let isDoubleRowHeader = false;
      let isFlatFormat = false;
      let isKissanFormat = false;
      let blockHeaderRow = [];
      let sizeHeaderRow = [];

      if (type === 'master') {
        let activeDate = sheetDate;
        const headerRow = rawRows[0].map(s => String(s).toLowerCase().trim());
        const nameIdx = headerRow.findIndex(s => s.includes('product') || s.includes('name') || s.includes('brand'));
        const sizeIdx = headerRow.findIndex(s => s === 'size' || s.includes('ml'));
        const stockQtyIdx = headerRow.findIndex(s => s.includes('stock qty') || s === 'stock balance' || s === 'stock');
        const mrpIdx = headerRow.findIndex(s => s.includes('mrp') || s.includes('price'));
        const salesQtyIdx = headerRow.findIndex(s => s.includes('sales qty') || s.includes('sale qty') || s.includes('sold'));
        const purchaseQtyIdx = headerRow.findIndex(s => s.includes('purchase qty') || s.includes('purchase'));

        for (let r = 1; r < rawRows.length; r++) {
          const row = rawRows[r];
          if (!row || row.length === 0) continue;
          if (nameIdx === -1 || !row[nameIdx]) continue;
          
          const rawName = String(row[nameIdx]).trim();
          if (!rawName || rawName.toLowerCase() === 'product name') continue;

          let sizeLabel = sizeIdx > -1 ? String(row[sizeIdx]).toLowerCase().trim() : 'standard';
          if (!sizeLabel || sizeLabel === 'undefined') sizeLabel = 'standard';

          const code = generateProductCode(rawName);
          let product = await Product.findOne({ where: { code } });
          if (!product) product = await Product.create({ name: rawName, brand: rawName, code });

          const stockQty = stockQtyIdx > -1 ? Number(row[stockQtyIdx]) || 0 : 0;
          const mrp = mrpIdx > -1 ? Number(row[mrpIdx]) || 0 : 0;
          const salesQty = salesQtyIdx > -1 ? Number(row[salesQtyIdx]) || 0 : 0;
          const purchaseQty = purchaseQtyIdx > -1 ? Number(row[purchaseQtyIdx]) || 0 : 0;

          const [stock] = await ShopStock.findOrCreate({ where: { shopId, productId: product.id, sizeLabel }, defaults: { qty: stockQty, mrp } });
          if (stockQtyIdx > -1) { stock.qty = stockQty; if (mrp > 0) stock.mrp = mrp; await stock.save(); }
          if (salesQty > 0) await Sale.create({ shopId, productId: product.id, sizeLabel, qty: salesQty, price: mrp || stock.mrp || 0, total: 0, paymentMethod: 'Master Import', createdAt: activeDate });
          if (purchaseQty > 0) await Purchase.create({ shopId, productId: product.id, sizeLabel, qty: purchaseQty, costPrice: mrp * 0.7, purchasedAt: activeDate });
          
          processed++;
        }
        sheetsProcessed++;
        continue;
      } else if (type === 'monthly_sales') {
         const monthNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
         const lowerSheetName = sheetName.toLowerCase();
         const foundMonthIndex = monthNames.findIndex(m => lowerSheetName.includes(m));
         
         if (foundMonthIndex !== -1) {
           let today = new Date();
           let fyStart = today.getMonth() >= 3 ? today.getFullYear() : today.getFullYear() - 1;
           let recordYear = (foundMonthIndex >= 3) ? fyStart : fyStart + 1;
           sheetDate = new Date(recordYear, foundMonthIndex, 15);
         } else {
           sheetDate.setMonth(sheetDate.getMonth() - (wb.SheetNames.length - 1 - sheetsProcessed));
         }
      } else {
         sheetDate.setDate(sheetDate.getDate() - (wb.SheetNames.length - 1 - sheetsProcessed));
      }

      let activeDate = sheetDate;

      for(let i=0; i<Math.min(rawRows.length, 50); i++) {
        const row = rawRows[i];
        const rowStr = row.map(c => String(c).toLowerCase());

        for(const cell of row) {
           const d = parseDateRangeCell(String(cell));
           if(d) { activeDate = d; break; }
        }

        if (rowStr.some(s => s.includes('item details'))) {
           headerRowIdx = i;
           isFlatFormat = true;
           break;
        }

        if (rowStr.some(s => s.includes('item name')) && rowStr.some(s => s.includes('balance'))) {
           headerRowIdx = i;
           isKissanFormat = true;
           break;
        }

        const hasMrp = rowStr.some(s => s.includes('mrp') || s.includes('rate') || s.includes('price'));
        const hasQty = rowStr.some(s => s.includes('quantity') || s.includes('qty') || s.includes('stock') || s.includes('sale') || s.includes('out') || s.includes('sold') || s.includes('receipt') || s.includes('closing') || s.includes('balance') || s.includes('status'));
        const hasName = rowStr.some(s => s.includes('name') || s.includes('brand') || s.includes('particulars'));

        if ((hasMrp || hasQty) && hasName) {
           headerRowIdx = i;
           blockHeaderRow = rawRows[i];
           const nextRow = rawRows[i+1];
           if (nextRow) {
             const nextRowStr = nextRow.map(c => String(c).toLowerCase());
             const knownSizes = ['qts', '750', 'pint', '375', 'nips', '180', '200', '250', '650', '500', '330', 'ml'];
             if (nextRowStr.some(x => knownSizes.some(term => x.includes(term)))) {
               isDoubleRowHeader = true;
               sizeHeaderRow = nextRow;
             }
           }
           break;
        }
      }

      if (!isDoubleRowHeader && headerRowIdx === 0) {
         const row1Str = rawRows[1] ? rawRows[1].map(c=>String(c).toLowerCase()) : [];
         const knownSizes = ['qts', '750', 'pint', '375', 'nips', '180', '200', '250', '650', '500', '330', 'ml'];
         if (row1Str.some(x => knownSizes.some(term => x.includes(term)))) {
           isDoubleRowHeader = true;
           blockHeaderRow = rawRows[0] || [];
           sizeHeaderRow = rawRows[1];
         }
      }

      if (!isDoubleRowHeader) {
         sizeHeaderRow = rawRows[headerRowIdx] || [];
      }
      
      let dataStartRow = headerRowIdx + (isDoubleRowHeader ? 2 : 1);
      let colMap = mapColumns(blockHeaderRow, sizeHeaderRow, type);

      let nameIdx = blockHeaderRow.findIndex(s => String(s).toLowerCase().includes('name') || String(s).toLowerCase().includes('brand') || String(s).toLowerCase().includes('particular'));
      if (nameIdx === -1) nameIdx = 1;

      if (isFlatFormat) {
        for (let r = dataStartRow; r < rawRows.length; r++) {
          const row = rawRows[r];
          for (const cell of row) {
             const parsedD = parseDateRangeCell(String(cell));
             if (parsedD) { activeDate = parsedD; break; }
          }

          let rawName = '';
          let rawQty = 0;
          const nameColIdx = row.findIndex(c => typeof c === 'string' && isNaN(Number(c)) && c.trim().length > 3 && !['q','p','n','t'].includes(c.trim().toLowerCase()));
          if (nameColIdx > -1) {
             rawName = String(row[nameColIdx]).trim();
             for (let i = nameColIdx + 1; i < row.length; i++) {
                if (!isNaN(Number(row[i])) && Number(row[i]) > 0) {
                   rawQty = Number(row[i]);
                   break;
                }
             }
          }

          if (!rawName || rawName.toLowerCase().includes('total') || rawName.toLowerCase().includes('item details') || rawName.toLowerCase().includes('all items')) continue;
          if (rawQty <= 0 && type !== 'stock') continue;

          const { name, sizeLabel } = extractNameAndSize(rawName);
          const code = generateProductCode(name);
          
          let product = await Product.findOne({ where: { code } });
          if (!product) {
            product = await Product.create({ name, brand: name, code });
          }

          const [stock] = await ShopStock.findOrCreate({
            where: { shopId, productId: product.id, sizeLabel },
            defaults: { qty: 0, mrp: 0 }
          });

          if (type === 'sales' || type === 'monthly_sales') {
            if (rawQty > 0) {
              if (type === 'sales') {
                 stock.qty = Math.max(0, stock.qty - rawQty);
                 await stock.save();
              }
              await Sale.create({
                shopId, productId: product.id, sizeLabel, qty: rawQty,
                price: stock.mrp || 0, total: 0, paymentMethod: type === 'monthly_sales' ? 'Historical Import' : 'Excel Import', createdAt: activeDate
              });
            }
          } else {
            stock.qty = rawQty; // Replaces inventory directly for stock updates
            await stock.save();
          }
          processed++;
        }
      } else if (isKissanFormat) {
        for (let r = dataStartRow; r < rawRows.length; r++) {
          const row = rawRows[r];
          for (const cell of row) {
             const parsedD = parseDateRangeCell(String(cell));
             if (parsedD) { activeDate = parsedD; break; }
          }
          
          let rawName = '';
          let rawUnit = '';
          let rawQty = null;
          let rawMrp = null;

          const nameColIdx = row.findIndex(c => typeof c === 'string' && isNaN(Number(c)) && c.trim().length > 3 && !['q','p','n','t'].includes(c.trim().toLowerCase()));
          
          if (nameColIdx > -1) {
             rawName = String(row[nameColIdx]).trim();
             for (let i = nameColIdx + 1; i < row.length; i++) {
                const val = String(row[i]).trim().toLowerCase();
                if (!val) continue;
                if (['q','p','n','t','qts','pint','nips'].includes(val) || val.includes('ml')) {
                   if (!rawUnit) rawUnit = val;
                } else if (!isNaN(Number(val))) {
                   if (rawQty === 0) rawQty = Number(val);
                   else if (rawMrp === 0) rawMrp = Number(val);
                }
             }
          }

          if (!rawName || rawName.toLowerCase().includes('total') || rawName.toLowerCase().includes('item name') || rawName.toLowerCase().includes('pur. price')) continue;

          if (rawQty === 0 && type !== 'stock') continue;

          const { name: extName, sizeLabel: extSize } = extractNameAndSize(rawName);
          let sizeLabel = extSize !== 'standard' ? extSize : 'standard';

          const u = rawUnit.toLowerCase();
          if (u === 'q' || u === 'qts' || u.includes('750') || u.includes('700')) sizeLabel = '750ml';
          else if (u === 'p' || u === 'pint' || u.includes('375')) sizeLabel = '375ml';
          else if (u === 'n' || u === 'nips' || u.includes('180') || u.includes('187')) sizeLabel = '180ml';
          else if (u === 't' || u.includes('330')) sizeLabel = '330ml';
          else if (u.includes('250')) sizeLabel = '250ml';
          else if (u.includes('200')) sizeLabel = '200ml';
          else if (u.includes('500')) sizeLabel = '500ml';
          else if (u.includes('650')) sizeLabel = '650ml';

          const caseSize = getCaseSize(sizeLabel);
          const qtyVal = Math.round(rawQty * caseSize); // Convert cases to bottles
          const mrpVal = rawMrp > 0 ? (rawMrp / caseSize) : 0; // Convert case price to bottle price

          const name = extName;
          const code = generateProductCode(name);
          
          let product = await Product.findOne({ where: { code } });
          if (!product) {
            product = await Product.create({ name, brand: name, code });
          }

          const [stock] = await ShopStock.findOrCreate({
            where: { shopId, productId: product.id, sizeLabel },
            defaults: { qty: 0, mrp: mrpVal }
          });

          if (type === 'sales' || type === 'monthly_sales') {
            if (qtyVal > 0) {
              if (type === 'sales') {
                 stock.qty = Math.max(0, stock.qty - qtyVal);
                 if (mrpVal > 0) stock.mrp = mrpVal;
                 await stock.save();
              }
              await Sale.create({
                shopId, productId: product.id, sizeLabel, qty: qtyVal,
                  price: mrpVal || stock.mrp || 0, total: 0, paymentMethod: type === 'monthly_sales' ? 'Historical Import' : 'Excel Import', createdAt: activeDate
              });
            }
          } else {
            stock.qty = qtyVal; // Replaces inventory directly for stock updates
            if (mrpVal > 0) stock.mrp = mrpVal;
            await stock.save();
          }
          processed++;
        }
      } else if (isDoubleRowHeader) {
        for (let r = dataStartRow; r < rawRows.length; r++) {
          const row = rawRows[r];
          
          // Scan rows on the fly for changing dates
          for(const cell of row) {
             const parsedD = parseDateRangeCell(String(cell));
             if(parsedD) { activeDate = parsedD; break; }
          }

          const rowStr = row.map(c => String(c).toLowerCase().trim());
          const rawBrandName = String(row[nameIdx] || "").trim();
          const brandLower = rawBrandName.toLowerCase();

          const exactHeaderTerms = ['qts', '750', '750ml', 'pint', '375', '375ml', 'nips', '180', '180ml', '200', '200ml', '250', '250ml', '650', '650ml', '500', '500ml', '330', '330ml'];
          const headerMatches = rowStr.filter(x => {
            const clean = x.replace(/\s+/g, '');
            return exactHeaderTerms.includes(clean) || exactHeaderTerms.includes(clean + 'ml');
          });
          
          const hasTextHeaders = rowStr.some(x => ['qts', 'pint', 'nips', 'ml', '650', '500', '330'].some(t => x.includes(t)));
          const isHeaderRow = headerMatches.length >= 2 && hasTextHeaders;

          const sectionHeaders = ['imfl', 'beer', 'rtd', 'beer / rtd', 'jk desi', 'wine', 'name of brand', 'product name', 'particulars', 'particular'];
          const isSectionRow = sectionHeaders.includes(brandLower) || brandLower === '';
          
          if (isHeaderRow) {
            const possibleBlockRow = rawRows[r - 1] || [];
            const hasBlockKeywords = possibleBlockRow.some(s => String(s).toLowerCase().includes('qty') || String(s).toLowerCase().includes('mrp'));
            if (hasBlockKeywords) blockHeaderRow = possibleBlockRow;
            
            sizeHeaderRow = row;
            colMap = mapColumns(blockHeaderRow, sizeHeaderRow, type);
            continue;
          }

          if (!rawBrandName || isSectionRow || brandLower === 'total' || brandLower.includes('grand total') || brandLower.includes('sub total')) continue;

          const brandName = rawBrandName;
          const code = generateProductCode(brandName);

          let product = await Product.findOne({ where: { code } });
          if (!product) {
            product = await Product.create({ 
              name: brandName, 
              brand: brandName, 
              code
            });
          }

          for (const col of colMap) {
             const qtyVal = col.qtyIdx > -1 ? (Number(row[col.qtyIdx]) || 0) : 0;
             const mrpVal = col.mrpIdx > -1 ? (Number(row[col.mrpIdx]) || 0) : 0;
             const amtVal = col.amtIdx > -1 ? (Number(row[col.amtIdx]) || 0) : 0;

             if (qtyVal < 0 || qtyVal > 1000000) continue;

             if (type === 'stock' || qtyVal > 0 || mrpVal > 0 || amtVal > 0) {
                const stock = await ShopStock.findOne({ where: { shopId, productId: product.id, sizeLabel: col.sizeLabel } });
                
                if (stock) {
                  if (type === 'sales' || type === 'monthly_sales') {
                    if (type === 'sales') stock.qty = Math.max(0, stock.qty - qtyVal);
                    if (mrpVal > 0) stock.mrp = mrpVal; // Update MRP from sheet
                    await stock.save();
                    
                    if (Sale && qtyVal > 0) {
                      await Sale.create({
                        shopId,
                        productId: product.id,
                        sizeLabel: col.sizeLabel,
                        qty: qtyVal,
                        price: mrpVal || stock.mrp || 0,
                        total: amtVal,
                        paymentMethod: type === 'monthly_sales' ? 'Historical Import' : 'Excel Import',
                        createdAt: activeDate
                      });
                    }
                  } else {
                    stock.qty = qtyVal;
                    if (mrpVal > 0) stock.mrp = mrpVal;
                    await stock.save();
                  }
                } else {
                  await ShopStock.create({
                    shopId,
                    productId: product.id,
                    sizeLabel: col.sizeLabel,
                    qty: (type === 'stock') ? qtyVal : 0,
                    mrp: mrpVal
                  });
                  
                  if ((type === 'sales' || type === 'monthly_sales') && qtyVal > 0) {
                     await Sale.create({
                        shopId,
                        productId: product.id,
                        sizeLabel: col.sizeLabel,
                        qty: qtyVal,
                        price: mrpVal || (qtyVal > 0 ? amtVal/qtyVal : 0) || 0,
                        total: amtVal,
                        paymentMethod: type === 'monthly_sales' ? 'Historical Import' : 'Excel Import',
                        createdAt: activeDate
                      });
                  }
                }
                processed++;
             }
          }
        }
      } else {
        // Original Logic for single-row headers
        const range = xlsx.utils.decode_range(ws['!ref']);
        range.s.r = headerRowIdx; 
        const rows = xlsx.utils.sheet_to_json(ws, { range, defval: "" });
        
        const sizeMap = [
          { label: '750ml', keys: ['qts', '750ml'] },
          { label: '375ml', keys: ['pint', '375ml'] },
          { label: '180ml', keys: ['nips', '180ml'] },
          { label: '200ml', keys: ['200ml'] },
          { label: '250ml', keys: ['250ml'] }
        ];

        for (const row of rows) {
        for (const key in row) {
           const parsedD = parseDateRangeCell(String(row[key]));
           if(parsedD) { activeDate = parsedD; break; }
        }

        // 1. Identify Brand
        const keys = Object.keys(row);
        const brandKey = keys.find(k => k.toLowerCase().includes('brand') || k.toLowerCase().includes('name'));
        if (!brandKey) continue;
        const brandName = row[brandKey];
        if (!brandName || typeof brandName !== 'string') continue;
        const code = generateProductCode(brandName);

        // Find or Create Product
        // Simple fuzzy match or exact match on name
        let product = await Product.findOne({ where: { code } });
        if (!product) {
          product = await Product.create({ 
            name: brandName, 
            brand: brandName, 
            code
          });
        }

        // 2. Iterate Sizes and find matching columns for Qty and MRP
        for (const size of sizeMap) {
          // Find Qty column for this size
          const qtyKey = keys.find(k => {
            const l = k.toLowerCase();
            const isQty = l.includes('qty') || l.includes('quantity') || l.includes('out') || l.includes('sale') || l.includes('sold');
            return isQty && size.keys.some(sk => l.includes(sk));
          });

          // Find MRP column
          const mrpKey = keys.find(k => {
            const l = k.toLowerCase();
            const isMrp = l.includes('mrp') || l.includes('price') || l.includes('rate');
            return isMrp && size.keys.some(sk => l.includes(sk));
          });

          const qtyVal = qtyKey ? (Number(row[qtyKey]) || 0) : 0;
          const mrpVal = mrpKey ? (Number(row[mrpKey]) || 0) : 0;

          if (qtyVal > 0) {
            // Upsert Stock
            const stock = await ShopStock.findOne({ 
              where: { shopId, productId: product.id, sizeLabel: size.label } 
            });

            if (stock) {
              // If Sales report (OUT), subtract. If Stock report (IN), add/set.
              stock.qty = (type === 'sales') ? Math.max(0, stock.qty - qtyVal) : (type === 'monthly_sales' ? stock.qty : stock.qty + qtyVal);
              if (mrpVal > 0) stock.mrp = mrpVal;
              await stock.save();

              // If it is a Sales report, record the history for predictions
              if ((type === 'sales' || type === 'monthly_sales') && Sale) {
                await Sale.create({
                  shopId,
                  productId: product.id,
                  sizeLabel: size.label,
                  qty: qtyVal,
                        price: mrpVal || (qtyVal > 0 ? amtVal/qtyVal : 0) || stock.mrp || 0,
                        total: amtVal, // Store explicit total from sheet
                  paymentMethod: type === 'monthly_sales' ? 'Historical Import' : 'Excel Import',
                  createdAt: activeDate // Use the active dynamic date
                });
              }
            } else {
              await ShopStock.create({
                shopId,
                productId: product.id,
                sizeLabel: size.label,
                qty: qtyVal,
                mrp: mrpVal
              });
            }
            processed++;
          }
        }
      }
      } // end else (single row header)
      
      sheetsProcessed++;
    }

    await UploadHistory.create({
      shopId,
      fileName: fileName || 'upload.xlsx',
      uploadType: type,
      status: 'success',
      recordsProcessed: processed,
      sheetsProcessed: sheetsProcessed
    });

    res.json({ ok: true, processed, sheets: sheetsProcessed, message: `Processed ${processed} entries across ${sheetsProcessed} sheets` });
  } catch (err) {
    console.error(err);
    // Log failure
    await UploadHistory.create({
      shopId: req.body.shopId || 1,
      fileName: req.body.fileName || 'unknown.xlsx',
      uploadType: req.body.type || 'unknown',
      status: 'failed',
      errorMessage: err.message
    });
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;