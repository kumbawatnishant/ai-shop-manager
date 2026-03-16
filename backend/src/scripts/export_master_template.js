const xlsx = require('xlsx');
const path = require('path');
const { Product, ShopStock, Sale, Purchase } = require('../models_sql');

async function exportMaster() {
  console.log('Extracting merged data from the database...');
  
  // Fetch all stocks and include product names
  const stocks = await ShopStock.findAll({ include: [Product] });
  
  // Aggregate all sales by Product and Size
  const sales = await Sale.findAll();
  const salesMap = {}; 
  
  const today = new Date();
  today.setHours(0,0,0,0);

  sales.forEach(s => {
    const key = `${s.productId}_${s.sizeLabel}`;
    if (!salesMap[key]) {
      salesMap[key] = { recent: {1:0, 2:0, 3:0, 4:0, 5:0, 6:0, 7:0}, hist: {1:0,2:0,3:0,4:0,5:0,6:0,7:0,8:0,9:0,10:0,11:0,12:0} };
    }
    
    if (s.paymentMethod === 'Historical Import') {
      const m = new Date(s.createdAt).getMonth() + 1;
      salesMap[key].hist[m] += s.qty;
    } else {
      const d = new Date(s.createdAt);
      d.setHours(0,0,0,0);
      const diffTime = Math.abs(today - d);
      const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24)); 
      if (diffDays < 7) {
        salesMap[key].recent[diffDays + 1] += s.qty; // Day 1 = Today
      }
    }
  });

  // Aggregate all purchases by Product and Size
  const purchases = await Purchase.findAll();
  const purchasesMap = {};
  purchases.forEach(p => {
    const key = `${p.productId}_${p.sizeLabel}`;
    purchasesMap[key] = (purchasesMap[key] || 0) + p.qty;
  });

  const headers = [
    "Product Name", "Size", "MRP", "Stock Qty", "Purchase Qty",
    "Recent Day 1", "Recent Day 2", "Recent Day 3", "Recent Day 4", "Recent Day 5", "Recent Day 6", "Recent Day 7",
    "Hist Apr", "Hist May", "Hist Jun", "Hist Jul", "Hist Aug", "Hist Sep",
    "Hist Oct", "Hist Nov", "Hist Dec", "Hist Jan", "Hist Feb", "Hist Mar"
  ];
  const rows = [];

  for (const stock of stocks) {
    if (!stock.Product) continue;
    const key = `${stock.productId}_${stock.sizeLabel}`;
    const sData = salesMap[key] || { recent: {1:0, 2:0, 3:0, 4:0, 5:0, 6:0, 7:0}, hist: {1:0,2:0,3:0,4:0,5:0,6:0,7:0,8:0,9:0,10:0,11:0,12:0} };
    const pQty = purchasesMap[key] || 0;
    
    rows.push([
       stock.Product.name, stock.sizeLabel, stock.mrp, stock.qty, pQty,
       sData.recent[1], sData.recent[2], sData.recent[3], sData.recent[4], sData.recent[5], sData.recent[6], sData.recent[7],
       sData.hist[4], sData.hist[5], sData.hist[6], sData.hist[7], sData.hist[8], sData.hist[9],
       sData.hist[10], sData.hist[11], sData.hist[12], sData.hist[1], sData.hist[2], sData.hist[3]
    ]);
  }

  const ws = xlsx.utils.aoa_to_sheet([headers, ...rows]);
  const wb = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(wb, ws, "Master Ledger");

  const outPath = path.resolve(__dirname, '../../../Master_Merged_Data.xlsx');
  xlsx.writeFile(wb, outPath);
  console.log(`✅ Successfully generated merged Master Template at: ${outPath}`);
  process.exit(0);
}

exportMaster().catch(e => { console.error('❌ Error:', e); process.exit(1); });