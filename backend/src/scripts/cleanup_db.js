const { Product, ShopStock, Sale, Purchase } = require('../models_sql');

async function cleanDB() {
  console.log('Starting database cleanup...');
  
  try {
    // Wipe out the corrupt data from the previous run
    console.log('Wiping Purchases...');
    await Purchase.destroy({ where: {}, truncate: true, cascade: true });

    console.log('Wiping Sales...');
    await Sale.destroy({ where: {}, truncate: true, cascade: true });
    
    console.log('Wiping ShopStocks...');
    await ShopStock.destroy({ where: {}, truncate: true, cascade: true });
    
    console.log('Wiping Products...');
    await Product.destroy({ where: {}, truncate: true, cascade: true });
    
    console.log('✅ Successfully wiped Sales, ShopStocks, and Products tables!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during cleanup:', error);
    process.exit(1);
  }
}

cleanDB();