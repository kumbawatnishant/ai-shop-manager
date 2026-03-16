const mongoose = require('mongoose');
const dotenv = require('dotenv');
const connectDB = require('../config/db');
const Product = require('../models/Product');

dotenv.config();

// List of IMFL brands provided by user (124 items)
const imflNames = [
  "100 Peipers",
  "Absolute Citron Vodka",
  "Absolute Lime Vodka",
  "Absolute Mandrin Vodka",
  "Absolute Rasberri Vodka",
  "Absolute Grapefruit Vodka",
  "Absolute Vodka",
  "All Season double barrel collection Whisky",
  "Ballantine 7 years Scotch Whisky",
  "Ballantine Aged 12 Year Scotch",
  "Ballantines Finest Sctoch Whisky",
  "Beefeater London Dry gin",
  "BACARDI SUPERIOR WHITE RUM",
  "BACARDI BLACK RUM",
  "BACARDI LEMON RUM",
  "Blender Pride Premium Whisky",
  "Blender Pride Reserve Collection",
  "Chives Regal 12 Years Scotch",
  "Chivas Regal 15 year Sctoch",
  "Chivas Regal 18 year Sctoch",
  "Carlo Rossi California White/Red Wine",
  "CALENTER RUM",
  "Devans Gian Chand Single Malt Whisky",
  "Imperal Blue  HAND GRAIN Whisky",
  "Imperal Blue  PREMIER GRAIN Whisky",
  "Jacobs Creek Wine Red/White",
  "Jameson Irish Whisky",
  "Royal Stag Deluxe Whisky",
  "Royal Stag Barral Select Whisky",
  "Royal Rantham Bore Reserve Whisky",
  "Rampur Double Cask",
  "the Gelenlivet Single Malt 12 years",
  "The Glenlivet 15 Years Single Malt",
  "The Glenlivet 18 Years Single Malt",
  "A . C. Black Wjhisky",
  "Aristocrat Black Wishky",
  "Bonnie Speical Whisky",
  "Iice Apple Vodka",
  "Lakhnavi Pan Elachi",
  "8pm",
  "Golfers Shot Whisky",
  "Golfers Shot 18 Hole  Whisky",
  "Indri Single Malt Indian Whisky",
  "Jim Beam Bourbon Whisky",
  "Jaisalmer Indian Craft Gin",
  "Magic Moments vodka",
  "Magic Moments Flavoured vodka",
  "MAGIC MOMENT VERVE VODKA",
  "Magic Moment Verve Lemon Lush Vodka",
  "Morpheus Premium Branch",
  "Mission Kashmir Xxx Rum",
  "old Monk Rum",
  "old Monk White Rum",
  "old Monk Supreme Xxx Rum",
  "old Monk Coffe Premium Rum",
  "Old Mong Legend",
  "oak craft malted whisky",
  "OAK SMITH GOLD WHISKY",
  "Old Vat Blended Whisk",
  "Officer choice Grain Whisky",
  "Teachers Highland Cream",
  "Teachers 50 Sctoch",
  "White & Blue Whisky",
  "Bagpiper/Green Lable Whisky",
  "Blue Ribond Duet",
  "Carew Dry gin",
  "Kerala Malted Whisky",
  "Kashmir Dry Gin",
  "Kashmir Xxx Rum",
  "Kashmir Bottlers Whisky",
  "Kashmir Bottlers Gin",
  "MC Dowell Rum",
  "Old Advernture Rum",
  "ONE MORE VODKA",
  "Romanov Vodka",
  "White Mischief Vodka",
  "Antiquity Blue Whisky",
  "Black & White Scotch",
  "Black Dog Centenary Scotch",
  "Black Dog Tripple Gold Scotch",
  "Mc Dowell No. 1 Whisky",
  "Royal Challenge Whisky",
  "ROYAL GREEN WHISKY",
  "OB grain whisky",
  "ob grain rum",
  "ob dry gin",
  "OB ORANGE GIN",
  "TIGER DRY GIN",
  "TIGER ORANGE GIN",
  "TIGER WHISKY",
  "Tiger Xxx Rum",
  "Tanqueray London Dry Gin",
  "Signature Grain Whisky",
  "Signature Rare Whisky",
  "Smironoff vodka",
  "Sula Brut Sparkling White Wine",
  "Sula Vineyards Dindori Reserve Shiraz",
  "Sula Vineyards Chenic Blanche",
  "Sula Vineyards Dindori shiraz Cabernet",
  "SPIRIT OF VICTORY 1999",
  "Red Knight Premium Whisky",
  "Vat 69 Sctoch",
  "Johny Walker Black Label",
  "Johny Walker Red Label",
  "Johny Walek Gold Label",
  "Johny Waler Blonde Scotch",
  "Bombay Sapphire Gin",
  "Dewards White Label",
  "dewar blended 8 years",
  "dewar blended 12 years",
  "Gold Band Special Rum",
  "Grey Goose Vodka",
  "J&B Rare Blended Scotch",
  "Monkey Shoulder Sctoch",
  "Hercules xxx rum",
  "sterling b7 whisky",
  "iconiq white grain whisky",
  "DD green apple vodka",
  "DD vodka",
  "Singleton single malt whisky 12 year old",
  "Singleton single malt whisky 15 year old",
  "Martini posecco sparkling wine",
  "JAGERMEISTER HERBAL LIQUER",
  "LION DADY  RUM"
];

// Desired total products to seed
const TOTAL = 150;

(async () => {
  await connectDB();

  // Build products list up to TOTAL by cycling through imflNames and adding size variants for extras
  const products = [];
  let i = 0;
  while (products.length < TOTAL) {
    const name = imflNames[i % imflNames.length];
    const idx = i + 1;
    // For items beyond the original list length, alternate smaller sizes to create distinct SKUs
    const variant = Math.floor(i / imflNames.length);
    const sizeLabel = variant === 0 ? '750ml' : (variant === 1 ? '375ml' : (variant === 2 ? '180ml' : '1L'));
    const qty = 20 + ((idx * 37) % 180); // deterministic-ish quantity
    const mrp = 600 + ((idx * 23) % 1400); // deterministic-ish mrp

    products.push({ brand: name, name: name, code: (name + '|' + sizeLabel).toLowerCase().replace(/\s+/g, '-'), sizes: [{ sizeLabel, qty, mrp }] });
    i++;
  }

  // Clear and insert
  await Product.deleteMany({});
  await Product.insertMany(products);

  // Create a sample shop and populate ShopStock for that shop
  const Shop = require('../models/Shop');
  const ShopStock = require('../models/ShopStock');
  await Shop.deleteMany({});
  const shop = await Shop.create({ name: 'Demo Shop', address: 'Demo address', contactEmail: 'manager@example.com' });

  const shopStocks = [];
  for (const p of products) {
    // each product has sizes array with one sizeLabel
    const size = p.sizes[0];
    shopStocks.push({ shop: shop._id, product: p._id, sizeLabel: size.sizeLabel, qty: size.qty, mrp: size.mrp });
  }
  await ShopStock.deleteMany({});
  if (shopStocks.length) await ShopStock.insertMany(shopStocks);

  console.log('Seeded products:', products.length, 'shop:', shop.name, 'stockCount:', shopStocks.length);
  process.exit(0);
})();
