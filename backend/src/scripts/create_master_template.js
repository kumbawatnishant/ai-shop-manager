const xlsx = require('xlsx');
const path = require('path');

function generateTemplate() {
  const headers = [
    "Product Name", "Size", "MRP", "Stock Qty", "Purchase Qty",
    "Recent Day 1", "Recent Day 2", "Recent Day 3", "Recent Day 4", "Recent Day 5", "Recent Day 6", "Recent Day 7",
    "Hist Apr", "Hist May", "Hist Jun", "Hist Jul", "Hist Aug", "Hist Sep",
    "Hist Oct", "Hist Nov", "Hist Dec", "Hist Jan", "Hist Feb", "Hist Mar"
  ];

  const sampleData = [
    ["100 Pipers", "750ml", 1730, 12, 24, 2, 4, 1, 0, 5, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    ["Absolut Vodka", "375ml", 1000, 8, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    ["Kingfisher Strong", "650ml", 170, 140, 100, 15, 20, 12, 18, 14, 22, 19, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
  ];

  const ws = xlsx.utils.aoa_to_sheet([headers, ...sampleData]);
  const wb = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(wb, ws, "Master Ledger");

  const outputPath = path.join(__dirname, '../../../Master_Template.xlsx');
  xlsx.writeFile(wb, outputPath);
  console.log(`✅ Created Master_Template.xlsx at: ${outputPath}`);
}

generateTemplate();