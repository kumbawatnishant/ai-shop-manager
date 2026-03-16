const fs = require('fs');
const xlsx = require('xlsx');
const bcrypt = require('bcryptjs');
const path = require('path');
const { sequelize, Shop, Product, ShopStock, Sale, User, Purchase } = require('../models_sql');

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
    // Use the 'to' date to represent the month, specifically mid-month to prevent timezone clipping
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

  // Strip generic liquor terms so "100 Pipers Exceptional Scotch" perfectly matches "100 Pipers"
  n = n.replace(/\b(whisky|whiskey|scotch|rum|vodka|gin|beer|wine|brandy)\b/g, '');
  n = n.replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  
  // Map your specific manual edge cases where the names are vastly different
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

function getCaseSize(sizeLabel) {
  if (['750ml', '650ml', '700ml'].includes(sizeLabel)) return 12;
  if (['375ml', '330ml', '500ml', '250ml', '200ml'].includes(sizeLabel)) return 24;
  if (['180ml', '187ml'].includes(sizeLabel)) return 48;
  return 1;
}

TARGET_SIZES = [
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

  // 1. Identify master column blocks from the super-header row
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
      currentBlock = { type, subType, start: i, end: 999 }; // 999 ensures it covers all trailing sizes even if the block header row was truncated
      blocks.push(currentBlock);
    }
  }

  const sizeCells = sizeHeaderRow.map(s => String(s || '').toLowerCase().replace(/\s+/g, ''));

  // Auto-align left-shifted size rows (e.g. if S.No and Name cells were skipped)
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
    sizeCells.unshift(...Array(sizeShift).fill('')); // Pad array to align with master blocks
  }

  TARGET_SIZES.forEach(target => {
    let mrpIdx = -1, qtyIdx = -1, amtIdx = -1;
    const matches = [];

    // Find all occurrences of this size in the row
    sizeCells.forEach((cell, idx) => {
      if (!cell) return;
      const isMatch = target.terms.some(t => cell === t || cell === t + 'ml' || cell + 'ml' === t || cell.replace('ml', '') === t);
      if (isMatch) matches.push(idx);
    });

    // Map size occurrences to their respective blocks
    matches.forEach(idx => {
      const block = blocks.find(b => idx >= b.start && idx <= b.end);
      if (block) {
        if (block.type === 'mrp' && mrpIdx === -1) {
          mrpIdx = idx;
        } else if (block.type === 'qty') {
          if (importType === 'sales' && block.subType === 'sales_qty') qtyIdx = idx;
          else if (importType === 'stock' && block.subType === 'stock_qty') qtyIdx = idx;
          else if (qtyIdx === -1) qtyIdx = idx; // Fallback
        } else if (block.type === 'amt' && amtIdx === -1) {
          amtIdx = idx;
        }
      }
    });

    if (blocks.length > 0) {
      // Inference: If a block didn't explicitly repeat the size label, guess by offset between blocks
      const mrpBlock = blocks.find(b => b.type === 'mrp');
      const qtyBlock = blocks.find(b => b.type === 'qty' && ((importType === 'sales' && b.subType === 'sales_qty') || (importType === 'stock' && b.subType === 'stock_qty'))) || blocks.find(b => b.type === 'qty');
      const amtBlock = blocks.find(b => b.type === 'amt');

      if (mrpIdx > -1 && qtyIdx === -1 && qtyBlock && mrpBlock) qtyIdx = mrpIdx - mrpBlock.start + qtyBlock.start;
      if (mrpIdx > -1 && amtIdx === -1 && amtBlock && mrpBlock) amtIdx = mrpIdx - mrpBlock.start + amtBlock.start;
      if (qtyIdx > -1 && mrpIdx === -1 && mrpBlock && qtyBlock) mrpIdx = qtyIdx - qtyBlock.start + mrpBlock.start;
    } else if (matches.length > 0) {
      // Fallback if super-headers were completely missing
      if (importType === 'stock') {
        qtyIdx = matches[0]; // Stock files usually only list quantities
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

// IN-MEMORY UNIFIED COMPILER DICTIONARY
const masterData = {};

function recordData(type, activeDate, name, sizeLabel, qtyVal, mrpVal) {
  if (!name || name.trim() === '') return;
  const code = generateProductCode(name);
  const key = `${code}_${sizeLabel}`;
  if (!masterData[key]) {
    masterData[key] = {
       productName: name, code, sizeLabel, mrp: 0, stock: 0, recentSales: 0, purchases: 0,
       hist: {1:0, 2:0, 3:0, 4:0, 5:0, 6:0, 7:0, 8:0, 9:0, 10:0, 11:0, 12:0},
       daily: {}
    };
  }
  const item = masterData[key];
  if (mrpVal > 0) item.mrp = mrpVal;
  
  
  if (type === 'stock') item.stock += qtyVal;
  else if (type === 'sales') {
    item.recentSales += qtyVal;
    // Format safely in local time to prevent Timezone clipping (e.g. Mar 14 becoming Mar 13)
    const dStr = `${activeDate.getFullYear()}-${String(activeDate.getMonth()+1).padStart(2,'0')}-${String(activeDate.getDate()).padStart(2,'0')}`;
    item.daily[dStr] = (item.daily[dStr] || 0) + qtyVal;
  }
  else if (type === 'monthly_sales') item.hist[activeDate.getMonth() + 1] += qtyVal;
}

async function processExcelFile(filePath, shopId, importType = 'sales') {
  const buf = fs.readFileSync(filePath);
  const wb = xlsx.read(buf, { type: 'buffer' });
  
  let totalProcessed = 0;
  let sheetsCount = 0;
  console.log(`\n📄 Opening File: ${path.basename(filePath)} (Type: ${importType})`);

  const totalSheets = wb.SheetNames.length;

  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName];
    const rawRows = xlsx.utils.sheet_to_json(ws, { header: 1, defval: "" });
    if (!rawRows || rawRows.length === 0) continue;

    sheetsCount++;
    let sheetProcessedCount = 0;
    
    let sheetDate = new Date(); 

    if (importType === 'monthly_sales') {
      const monthNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
      const lowerSheetName = sheetName.toLowerCase();
      const foundMonthIndex = monthNames.findIndex(m => lowerSheetName.includes(m));
      
      if (foundMonthIndex !== -1) {
        let year = new Date().getFullYear();
        if (foundMonthIndex > new Date().getMonth()) year--;
        sheetDate = new Date(year, foundMonthIndex, 15);
      } else {
        sheetDate.setMonth(sheetDate.getMonth() - (totalSheets - sheetsCount));
      }
    } else {
      sheetDate.setDate(sheetDate.getDate() - (totalSheets - sheetsCount));
      const nameDate = parseDateRangeCell(sheetName.replace(/\./g, '-'));
      if (nameDate) {
        sheetDate = nameDate;
      }
    }
    let headerRowIdx = 0;
    let isDoubleRowHeader = false;
    let isFlatFormat = false;
    let isKissanFormat = false;
    let blockHeaderRow = [];
    let sizeHeaderRow = [];
    let activeDate = sheetDate;

    for(let i=0; i<Math.min(rawRows.length, 50); i++) {
      const row = rawRows[i];
      const rowStr = row.map(c => String(c).toLowerCase());

      // Always look for a date in the header block to catch stacked sheet dates
      for(const cell of row) {
         const d = parseDateRangeCell(String(cell));
         if(d) { activeDate = d; break; }
      }

      const cleanStr = rowStr.map(s => s.replace(/\s+/g, ''));
      if (cleanStr.some(s => s.includes('itemdetails') || s.includes('qty.out') || s.includes('qtyout'))) {
         headerRowIdx = i;
         isFlatFormat = true;
         break;
      }

    if (cleanStr.some(s => s.includes('itemname')) && cleanStr.some(s => s.includes('balance'))) {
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
         // Check next row for sizes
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
       // Fallback: try to see if row 1 has sizes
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

    // 2. Map Columns (Initial)
    let dataStartRow = headerRowIdx + (isDoubleRowHeader ? 2 : 1);
    let colMap = mapColumns(blockHeaderRow, sizeHeaderRow, importType);

    // 3. Process Data Rows
    let nameIdx = blockHeaderRow.findIndex(s => String(s).toLowerCase().includes('name') || String(s).toLowerCase().includes('brand') || String(s).toLowerCase().includes('particular'));
    if (nameIdx === -1) nameIdx = 1; 
    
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
        if (qtyVal <= 0 && importType !== 'stock') continue;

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

        if (importType === 'sales' || importType === 'monthly_sales') {
          if (qtyVal > 0) {
            if (importType === 'sales') {
               stock.qty = Math.max(0, stock.qty - qtyVal);
               await stock.save();
            }
            await Sale.create({
              shopId,
              productId: product.id,
              sizeLabel,
              qty: qtyVal,
              price: stock.mrp || 0,
              total: 0,
              paymentMethod: 'Historical Import',
              createdAt: activeDate
            });
          }
        } else {
          stock.qty = qtyVal;
          await stock.save();
        }
        totalProcessed++;
      }
    } else {
      // Original matrix processing logic
      for (let r = dataStartRow; r < rawRows.length; r++) {
      const row = rawRows[r];
      
      // Actively scan every row to see if a new month/date header is present (supports vertical stacking)
      for (const cell of row) {
         const parsedD = parseDateRangeCell(String(cell));
         if (parsedD) { activeDate = parsedD; break; }
      }

      const rowStr = row.map(c => String(c).toLowerCase().trim());
      
      const rawBrandName = String(row[nameIdx] || "").trim();
      const brandLower = rawBrandName.toLowerCase();

      const exactHeaderTerms = ['qts', '750', '750ml', 'pint', '375', '375ml', 'nips', '180', '180ml', '200', '200ml', '250', '250ml', '650', '650ml', '500', '500ml', '330', '330ml'];
      const headerMatches = rowStr.filter(x => {
        const clean = x.replace(/\s+/g, '');
        return exactHeaderTerms.includes(clean) || exactHeaderTerms.includes(clean + 'ml');
      });
      
      // Ensure at least one explicitly textual header term (like 'qts' or 'ml') to avoid false matches on pure numeric product rows
      const hasTextHeaders = rowStr.some(x => ['qts', 'pint', 'nips', 'ml', '650', '500', '330'].some(t => x.includes(t)));
      const isHeaderRow = headerMatches.length >= 2 && hasTextHeaders;

      const sectionHeaders = ['imfl', 'beer', 'rtd', 'beer / rtd', 'jk desi', 'wine', 'name of brand', 'product name', 'particulars', 'particular'];
      const isSectionRow = sectionHeaders.includes(brandLower) || brandLower === '';
      
      if (isHeaderRow) {
        // Look one row up to see if new master blocks (MRP, QTY, etc) were defined
        const possibleBlockRow = rawRows[r - 1] || [];
        const hasBlockKeywords = possibleBlockRow.some(s => String(s).toLowerCase().includes('qty') || String(s).toLowerCase().includes('mrp'));
        if (hasBlockKeywords) blockHeaderRow = possibleBlockRow;
        
        sizeHeaderRow = row;
        colMap = mapColumns(blockHeaderRow, sizeHeaderRow, importType);

        let newNameIdx = blockHeaderRow.findIndex(s => String(s).toLowerCase().includes('name') || String(s).toLowerCase().includes('brand') || String(s).toLowerCase().includes('particular'));
        if (newNameIdx > -1) nameIdx = newNameIdx;
        
        continue;
      }

      if (!rawBrandName || isSectionRow || brandLower === 'total' || brandLower.includes('grand total') || brandLower.includes('sub total')) continue;

      const brandName = rawBrandName;
      const code = generateProductCode(brandName);

      // Find/Create Product
      let product = await Product.findOne({ where: { code } });
      if (!product) {
        product = await Product.create({ name: brandName, brand: brandName, code });
      }

      for (const col of colMap) {
         const qtyVal = col.qtyIdx > -1 ? (Number(row[col.qtyIdx]) || 0) : 0;
         const mrpVal = col.mrpIdx > -1 ? (Number(row[col.mrpIdx]) || 0) : 0;
         const amtVal = col.amtIdx > -1 ? (Number(row[col.amtIdx]) || 0) : 0;

         if (qtyVal < 0 || qtyVal > 1000000) continue;

         // For 'stock' files, create even if Qty is 0 to ensure inventory item exists.
         // For 'sales', only if data exists.
         if (importType === 'stock' || qtyVal > 0 || mrpVal > 0 || amtVal > 0) {
            recordData(importType, activeDate, brandName, col.sizeLabel, qtyVal, mrpVal);
            totalProcessed++;
            sheetProcessedCount++;
         }
      }
    }
    } // end else
    console.log(`   - Sheet [${sheetName}] parsed ${sheetProcessedCount} items. (Active Date: ${activeDate.toDateString()})`);
  }
  console.log(`Processed: ${sheetsCount} sheets, ${totalProcessed} records.`);
}

async function run() {
  try {

    
    let shop = await Shop.findOne({ where: { name: 'Anshu Gupta Wines' } });
    if (!shop) {
      shop = await Shop.create({
        name: 'Anshu Gupta Wines',
        address: 'Imported Location',
        contactEmail: 'admin@anshugupta.com'
      });
    }
    console.log(`Created new shop: ID ${shop.id} - ${shop.name}`);

    const email = 'admin@anshugupta.com';
    const password = 'password123';
    const hash = await bcrypt.hash(password, 10);
    
    const [user, userCreated] = await User.findOrCreate({
      where: { email },
      defaults: { 
        name: 'Anshu Gupta Manager', 
        passwordHash: hash, 
        role: 'shop', 
        shopId: shop.id 
      }
    });
    if (!userCreated && user.shopId !== shop.id) {
      user.shopId = shop.id;
      await user.save();
    }

    const files = [
      { path: '/Users/iqbalsdigra/Desktop/Ai Shop manager/ANSHU GUPTA STOCK 25-26.xlsx', type: 'monthly_sales' },
      { path: '/Users/iqbalsdigra/Desktop/Ai Shop manager/AI.xlsx', type: 'sales' },
      { path: '/Users/iqbalsdigra/Desktop/Ai Shop manager/CLOSING STOCK AND SALE 28-02-2026.xlsx', type: 'stock' }
    ];

    for (const f of files) {
      if (fs.existsSync(f.path)) await processExcelFile(f.path, shop.id, f.type);
      else console.warn(`File not found: ${f.path}`);
    }

    console.log('Merging into Unified_Master_Ledger.xlsx...');
    const headers = [
      "Product Name", "Size", "MRP", "Stock Qty", "Purchase Qty",
      "Recent Day 1", "Recent Day 2", "Recent Day 3", "Recent Day 4", "Recent Day 5", "Recent Day 6", "Recent Day 7",
      "Hist Apr", "Hist May", "Hist Jun", "Hist Jul", "Hist Aug", "Hist Sep",
      "Hist Oct", "Hist Nov", "Hist Dec", "Hist Jan", "Hist Feb", "Hist Mar"
    ];
    const rows = [headers];
    
    // Wipe DB
    await Purchase.destroy({ where: {}, truncate: true, cascade: true });
    await Sale.destroy({ where: {}, truncate: true, cascade: true });
    await ShopStock.destroy({ where: {}, truncate: true, cascade: true });
    await Product.destroy({ where: {}, truncate: true, cascade: true });

    const now = new Date();
    const today = new Date();
    today.setHours(0,0,0,0);
    
    for (const val of Object.values(masterData)) {
       const recentArr = [0,0,0,0,0,0,0];
       for (const [dStr, dQty] of Object.entries(val.daily)) {
         const [yr, mo, da] = dStr.split('-');
         const d = new Date(yr, mo - 1, da);
         const diffDays = Math.round(Math.abs(today - d) / (1000 * 60 * 60 * 24));
         if (diffDays < 7) recentArr[diffDays] += dQty;
       }

       rows.push([
         val.productName, val.sizeLabel, val.mrp, val.stock, val.purchases,
         recentArr[0], recentArr[1], recentArr[2], recentArr[3], recentArr[4], recentArr[5], recentArr[6],
         val.hist[4], val.hist[5], val.hist[6], val.hist[7], val.hist[8], val.hist[9],
         val.hist[10], val.hist[11], val.hist[12], val.hist[1], val.hist[2], val.hist[3]
       ]);

       let product = await Product.findOne({ where: { code: val.code } });
       if (!product) product = await Product.create({ name: val.productName, brand: val.productName, code: val.code });
       
       await ShopStock.create({ shopId: shop.id, productId: product.id, sizeLabel: val.sizeLabel, qty: val.stock, mrp: val.mrp });

       for (const [dStr, dQty] of Object.entries(val.daily)) {
         if (dQty > 0) {
           await Sale.create({ shopId: shop.id, productId: product.id, sizeLabel: val.sizeLabel, qty: dQty, price: val.mrp, total: val.mrp * dQty, paymentMethod: 'Excel Import', createdAt: new Date(dStr) });
         }
       }

       for (let m = 1; m <= 12; m++) {
         if (val.hist[m] > 0) {
           let year = now.getFullYear();
           if (m > now.getMonth() + 1 && m > 3) year--; 
           const histDate = new Date(year, m - 1, 15);
           await Sale.create({ shopId: shop.id, productId: product.id, sizeLabel: val.sizeLabel, qty: val.hist[m], price: val.mrp, total: val.mrp * val.hist[m], paymentMethod: 'Historical Import', createdAt: histDate });
         }
       }
    }

    const ws = xlsx.utils.aoa_to_sheet(rows);
    const wb = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(wb, ws, "Master Ledger");
    xlsx.writeFile(wb, path.join(__dirname, '../../../Unified_Master_Ledger.xlsx'));

    console.log('Migration complete.');
    console.log('------------------------------------------------');
    console.log(`LOGIN CREDENTIALS:`);
    console.log(`Email:    `);
    console.log(`Password: `);
    console.log(`Shop ID:  ${shop.id}`);
    console.log('------------------------------------------------');
    process.exit(0);
  } catch (e) { console.error(e); process.exit(1); }
}

run();
