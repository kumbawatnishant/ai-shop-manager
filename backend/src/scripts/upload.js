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

// Helper to map columns based on a specific row's size headers
function mapColumns(row) {
  let colMap = [];
  const rowStr = row.map(s => (s === null || s === undefined) ? "" : String(s).toLowerCase().trim());

  TARGET_SIZES.forEach(target => {
    // Find all occurrences of terms in this row to handle repeating blocks (MRP, Qty, Amt)
    const indices = [];
    rowStr.forEach((cell, idx) => {
       if (cell && target.terms.some(t => cell.includes(t))) {
        indices.push(idx);
      }
    });

    let mrpIdx = -1, qtyIdx = -1, amtIdx = -1;

    if (indices.length >= 3) {
      mrpIdx = indices[0];
      qtyIdx = indices[1];
      amtIdx = indices[2];
    } else if (indices.length === 2) {
      mrpIdx = indices[0];
      qtyIdx = indices[1];
    } else if (indices.length === 1) {
      // Fallback: assume it's MRP and infer others
      const idx = indices[0];
      mrpIdx = idx; 
      qtyIdx = mrpIdx + 4;
      amtIdx = mrpIdx + 8;
    }
    
    if (mrpIdx > -1 || qtyIdx > -1 || amtIdx > -1) colMap.push({ sizeLabel: target.label, mrpIdx, qtyIdx, amtIdx });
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

      if (type === 'master') {
        let activeDate = sheetDate;
        const headerRow = rawRows[0].map(s => String(s).toLowerCase().trim());
        const getIdx = (str) => headerRow.findIndex(s => s.includes(str));
        
        const nameIdx = getIdx('product');
        const sizeIdx = getIdx('size');
        const mrpIdx = getIdx('mrp');
        const stockIdx = getIdx('stock');
        const recentIdx = getIdx('recent sales');
        const purchaseIdx = getIdx('purchase');
  
        const histMap = {
          4: getIdx('hist apr'),
          5: getIdx('hist may'),
          6: getIdx('hist jun'),
          7: getIdx('hist jul'),
          8: getIdx('hist aug'),
          9: getIdx('hist sep'),
          10: getIdx('hist oct'),
          11: getIdx('hist nov'),
          12: getIdx('hist dec'),
          1: getIdx('hist jan'),
          2: getIdx('hist feb'),
          3: getIdx('hist mar')
        };

        for (let r = 1; r < rawRows.length; r++) {
          const row = rawRows[r];
          if (!row || row.length === 0) continue;
          if (nameIdx === -1 || !row[nameIdx]) continue;
          
          const rawName = String(row[nameIdx]).trim();
          if (!rawName || rawName.toLowerCase() === 'product name') continue;

          let sizeLabel = sizeIdx > -1 ? String(row[sizeIdx]).toLowerCase().trim() : 'standard';

          const code = generateProductCode(rawName);
          let product = await Product.findOne({ where: { code } });
          if (!product) product = await Product.create({ name: rawName, brand: rawName, code });

          const stockQty = stockIdx > -1 ? Number(row[stockIdx]) || 0 : 0;
          const mrp = mrpIdx > -1 ? Number(row[mrpIdx]) || 0 : 0;
          const recentSales = recentIdx > -1 ? Number(row[recentIdx]) || 0 : 0;
          const purchaseQty = purchaseIdx > -1 ? Number(row[purchaseIdx]) || 0 : 0;

          const [stock] = await ShopStock.findOrCreate({ where: { shopId, productId: product.id, sizeLabel }, defaults: { qty: stockQty, mrp } });
          if (stockIdx > -1) { stock.qty = stockQty; if (mrp > 0) stock.mrp = mrp; await stock.save(); }
          
          if (recentSales > 0) await Sale.create({ shopId, productId: product.id, sizeLabel, qty: recentSales, price: mrp || stock.mrp || 0, total: 0, paymentMethod: 'Master Import', createdAt: activeDate });
          if (purchaseQty > 0) await Purchase.create({ shopId, productId: product.id, sizeLabel, qty: purchaseQty, costPrice: mrp * 0.7, purchasedAt: activeDate });
          
          for (let m = 1; m <= 12; m++) {
            const hIdx = histMap[m];
            if (hIdx > -1) {
              const hQty = Number(row[hIdx]) || 0;
              if (hQty > 0) {
                let year = activeDate.getFullYear();
                if (m > activeDate.getMonth() + 1 && m > 3) year--; 
                const histDate = new Date(year, m - 1, 15);
                await Sale.create({ shopId, productId: product.id, sizeLabel, qty: hQty, price: mrp || stock.mrp || 0, total: 0, paymentMethod: 'Historical Import', createdAt: histDate });
              }
            }
          }
          processed++;
        }
        sheetsProcessed++;
        continue;
      } else if (type === 'monthly_sales') {
         const monthNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
         const lowerSheetName = sheetName.toLowerCase();
         const foundMonthIndex = monthNames.findIndex(m => lowerSheetName.includes(m));
         
         if (foundMonthIndex !== -1) {
           let year = new Date().getFullYear();
           if (foundMonthIndex > new Date().getMonth()) year--;
           sheetDate = new Date(year, foundMonthIndex, 15);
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

        // Detect the specific "double header" format provided by user
        // Row i: "MRP" ... "QUANTITY"
        // Row i+1: "QTS", "PINT" ...
        const hasMrp = rowStr.some(s => s.includes('mrp') || s.includes('rate') || s.includes('price'));
        const hasQty = rowStr.some(s => s.includes('quantity') || s.includes('qty') || s.includes('stock') || s.includes('sale') || s.includes('out') || s.includes('sold') || s.includes('receipt') || s.includes('total'));

        if (hasQty || hasMrp || rowStr.some(s => s.includes('brand') || s.includes('particulars') || s.includes('name'))) {
           // Check next row for sizes
           const nextRow = rawRows[i+1];
           if (nextRow) {
             const nextRowStr = nextRow.map(c => String(c).toLowerCase());
             const knownSizes = ['qts', '750', 'pint', '375', 'nips', '180', '200', '250', '650', '500', '330', 'ml'];
             if (nextRowStr.some(x => knownSizes.some(term => x.includes(term)))) {
               headerRowIdx = i;
               isDoubleRowHeader = true;
               break;
             }
           }
        }

        // Identify Header Row: must contain "brand" or "name" AND "qty"/"mrp"/"out"
        if (!isDoubleRowHeader && rowStr.some(c => c.includes('brand') || c.includes('product') || c.includes('name'))) {
          if (rowStr.some(c => c.includes('qty') || c.includes('quantity') || c.includes('out') || c.includes('sale') || c.includes('sold') || c.includes('mrp'))) {
            headerRowIdx = i;
            break;
          }
        }
      }
      
      // Determine Column Indices
      let colMap = []; // { sizeLabel, qtyIdx, mrpIdx, amtIdx }
      let dataStartRow = headerRowIdx + 1;

      if (isDoubleRowHeader) {
        dataStartRow = headerRowIdx + 2;
        const row1 = rawRows[headerRowIdx].map(s=>String(s).toLowerCase());
        const row2 = rawRows[headerRowIdx+1].map(s=>String(s).toLowerCase());
        
        // Find start indices of blocks
        const mrpStart = row1.findIndex(s => s.includes('mrp'));
        const qtyStart = row1.findIndex(s => s.includes('quantity') || s.includes('qty'));
        const amtStart = row1.findIndex(s => s.includes('amount') || s.includes('amt'));
        
        colMap = mapColumns(row2);
      } else {
        // Fallback to previous logic: read via keys
        // But we need to handle it inside the loop differently or adapt here.
        // For simplicity, let's keep the previous logic for non-double headers
        // ... (existing logic adaptation)
        // Actually, let's just create a map for the key-based approach too
        // and unify the loop.
      }

      if (isFlatFormat) {
        for (let r = dataStartRow; r < rawRows.length; r++) {
          const row = rawRows[r];
          for (const cell of row) {
             const parsedD = parseDateRangeCell(String(cell));
             if (parsedD) { activeDate = parsedD; break; }
          }
          if (row.length < 2) continue;
          const itemDetails = String(row[0] || '').trim();
          const qtyVal = Number(row[1]) || 0;

          if (!itemDetails || itemDetails.toLowerCase() === 'all items' || itemDetails.toLowerCase() === 'item details') continue;
          if (qtyVal <= 0 && type !== 'stock') continue;

          const { name, sizeLabel } = extractNameAndSize(itemDetails);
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
            if (qtyVal > 0) {
              if (type === 'sales') {
                 stock.qty = Math.max(0, stock.qty - qtyVal);
                 await stock.save();
              }
              await Sale.create({
                shopId, productId: product.id, sizeLabel, qty: qtyVal,
                price: stock.mrp || 0, total: 0, paymentMethod: 'Excel Import', createdAt: activeDate
              });
            }
          } else {
            stock.qty = qtyVal; // Replaces inventory directly for stock updates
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

          // Dynamic fallback: Actively scan cells to the right of the name if columns shifted
          if (!rawUnit || rawUnit.length > 15) {
             for (let i = nameIdx + 1; i <= nameIdx + 3; i++) {
                const val = String(row[i] || '').trim().toLowerCase();
                if (['q', 'p', 'n', 't', 'qts', 'pint', 'nips'].includes(val) || val.includes('ml')) {
                   rawUnit = val;
                   if (rawQty === 0 && !isNaN(Number(row[i+1]))) rawQty = Number(row[i+1]);
                   break;
                }
             }
          }
          // If quantity is still missing, find the first valid number
          if (rawQty === 0) {
             for (let i = nameIdx + 1; i <= nameIdx + 4; i++) {
                const num = Number(row[i]);
                if (!isNaN(num) && num > 0) {
                   rawQty = num;
                   if (rawMrp === 0 && !isNaN(Number(row[i+1]))) rawMrp = Number(row[i+1]);
                   break;
                }
             }
          }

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
                price: mrpVal || stock.mrp || 0, total: 0, paymentMethod: 'Excel Import', createdAt: activeDate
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

          // Check for section headers (JK Desi, etc)
          const rowStr = row.map(c => String(c).toLowerCase().trim());
          const knownSizes = ['qts', '750', 'pint', '375', 'nips', '180', '200', '250', '650', '500', '330', 'ml'];
          const isHeaderRow = rowStr.some(x => x.includes('250') || x.includes('650')) || rowStr.filter(x => knownSizes.some(term => x && x.includes(term))).length >= 2;
          
          if (isHeaderRow) {
            colMap = mapColumns(row);
            
            // Auto-detect shift if size headers overlap with name column (metadata column)
            // Since section headers like "JK DESI" might be in col 0, but data rows have Name in col 1.
            let nameIdx = rawRows[headerRowIdx].findIndex(s => String(s).toLowerCase().includes('name') || String(s).toLowerCase().includes('brand') || String(s).toLowerCase().includes('particular'));
            if (nameIdx === -1) nameIdx = 1;

            const conflict = colMap.find(c => c.mrpIdx !== -1 && c.mrpIdx <= nameIdx);
            if (conflict) {
               const shift = (nameIdx + 1) - conflict.mrpIdx;
               colMap.forEach(c => {
                 if (c.mrpIdx > -1) c.mrpIdx += shift;
                 if (c.qtyIdx > -1) c.qtyIdx += shift;
                 if (c.amtIdx > -1) c.amtIdx += shift;
               });
            }
            continue;
          }

          let nameIdx = rawRows[headerRowIdx].findIndex(s => String(s).toLowerCase().includes('name') || String(s).toLowerCase().includes('brand') || String(s).toLowerCase().includes('particular'));
          if (nameIdx === -1) nameIdx = 1;
          
          const brandName = String(row[nameIdx]).trim();
          if (!brandName || typeof brandName !== 'string') continue;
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

             if (qtyVal > 0 || mrpVal > 0) {
                const stock = await ShopStock.findOne({ where: { shopId, productId: product.id, sizeLabel: col.sizeLabel } });
                
                if (stock) {
                  // If Sales report (OUT), subtract/record sales.
                  // Note: User said "QUANTITY" in sheet. In a sales report, this is Sold Qty.
                  if (type === 'sales') {
                    stock.qty = Math.max(0, stock.qty - qtyVal);
                    if (mrpVal > 0) stock.mrp = mrpVal; // Update MRP from sheet
                    await stock.save();
                    
                    if (Sale && qtyVal > 0) {
                      await Sale.create({
                        shopId,
                        productId: product.id,
                        sizeLabel: col.sizeLabel,
                        qty: qtyVal,
                        price: mrpVal || stock.mrp || 0,
                        paymentMethod: 'Excel Import',
                        createdAt: activeDate
                      });
                    }
                  } else {
                    // Stock Update (IN)
                    if (qtyVal > 0) stock.qty = stock.qty + qtyVal;
                    if (mrpVal > 0) stock.mrp = mrpVal;
                    await stock.save();
                  }
                } else {
                  // Create new stock entry
                  let initQty = qtyVal;
                  if (type === 'sales') initQty = 0; // If recording sales for non-existent stock, start at 0? Or maybe negative? Let's assume 0.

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
                        paymentMethod: 'Excel Import',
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
                  paymentMethod: 'Excel Import',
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