const { sequelize, Product, Shop, ShopStock } = require('../models_sql');

const categories = {
  IMFL: [
    "100 Peipers", "Absolute Citron Vodka", "Absolute Lime Vodka", "Absolute Mandrin Vodka", "Absolute Rasberri Vodka",
    "Absolute Grapefruit Vodka", "Absolute Vodka", "All Season double barrel collection Whisky", "Ballantine 7 years Scotch Whisky",
    "Ballantine Aged 12 Year Scotch", "Ballantines Finest Sctoch Whisky", "Beefeater London Dry gin", "BACARDI SUPERIOR WHITE RUM",
    "BACARDI BLACK RUM", "BACARDI LEMON RUM", "Blender Pride Premium Whisky", "Blender Pride Reserve Collection",
    "Chives Regal 12 Years Scotch", "Chivas Regal 15 year Sctoch", "Chivas Regal 18 year Sctoch", "Carlo Rossi California White/Red Wine",
    "CALENTER RUM", "Devans Gian Chand Single Malt Whisky", "Imperal Blue HAND GRAIN Whisky", "Imperal Blue PREMIER GRAIN Whisky",
    "Jacobs Creek Wine Red/White", "Jameson Irish Whisky", "Royal Stag Deluxe Whisky", "Royal Stag Barral Select Whisky",
    "Royal Rantham Bore Reserve Whisky", "Rampur Double Cask", "the Gelenlivet Single Malt 12 years", "The Glenlivet 15 Years Single Malt",
    "The Glenlivet 18 Years Single Malt", "A . C. Black Wjhisky", "Aristocrat Black Wishky", "Bonnie Speical Whisky", "Iice Apple Vodka",
    "Lakhnavi Pan Elachi", "8pm", "Golfers Shot Whisky", "Golfers Shot 18 Hole Whisky", "Indri Single Malt Indian Whisky",
    "Jim Beam Bourbon Whisky", "Jaisalmer Indian Craft Gin", "Magic Moments vodka", "Magic Moments Flavoured vodka", "MAGIC MOMENT VERVE VODKA",
    "Magic Moment Verve Lemon Lush Vodka", "Morpheus Premium Branch", "Mission Kashmir Xxx Rum", "old Monk Rum", "old Monk White Rum",
    "old Monk Supreme Xxx Rum", "old Monk Coffe Premium Rum", "Old Mong Legend", "oak craft malted whisky", "OAK SMITH GOLD WHISKY",
    "Old Vat Blended Whisk", "Officer choice Grain Whisky", "Teachers Highland Cream", "Teachers 50 Sctoch", "White & Blue Whisky",
    "Bagpiper/Green Lable Whisky", "Blue Ribond Duet", "Carew Dry gin", "Kerala Malted Whisky", "Kashmir Dry Gin", "Kashmir Xxx Rum",
    "Kashmir Bottlers Whisky", "Kashmir Bottlers Gin", "MC Dowell Rum", "Old Advernture Rum", "ONE MORE VODKA", "Romanov Vodka",
    "White Mischief Vodka", "Antiquity Blue Whisky", "Black & White Scotch", "Black Dog Centenary Scotch", "Black Dog Tripple Gold Scotch",
    "Mc Dowell No. 1 Whisky", "Royal Challenge Whisky", "ROYAL GREEN WHISKY", "OB grain whisky", "ob grain rum", "ob dry gin",
    "OB ORANGE GIN", "TIGER DRY GIN", "TIGER ORANGE GIN", "TIGER WHISKY", "Tiger Xxx Rum", "Tanqueray London Dry Gin",
    "Signature Grain Whisky", "Signature Rare Whisky", "Smironoff vodka", "Sula Brut Sparkling White Wine", "Sula Vineyards Dindori Reserve Shiraz",
    "Sula Vineyards Chenic Blanche", "Sula Vineyards Dindori shiraz Cabernet", "SPIRIT OF VICTORY 1999", "Red Knight Premium Whisky",
    "Vat 69 Sctoch", "Johny Walker Black Label", "Johny Walker Red Label", "Johny Walek Gold Label", "Johny Waler Blonde Scotch",
    "Bombay Sapphire Gin", "Dewards White Label", "dewar blended 8 years", "dewar blended 12 years", "Gold Band Special Rum",
    "Grey Goose Vodka", "J&B Rare Blended Scotch", "Monkey Shoulder Sctoch", "Hercules xxx rum", "sterling b7 whisky",
    "iconiq white grain whisky", "DD green apple vodka", "DD vodka", "Singleton single malt whisky 12 year old",
    "Singleton single malt whisky 15 year old", "Martini posecco sparkling wine", "JAGERMEISTER HERBAL LIQUER", "LION DADY RUM"
  ],
  Beer: [
    "Kingfisher EXCELLENT PREMIUM LAGER BEER", "Kingfisher Strong Premium Beer", "Kingfishser Ultra Fine Beer",
    "Kingfishser Ultra Max Beer", "Kingfishser Ultra LAGER Beer", "Carlsberg Elephant Strong", "Carlsberg Smooth Beer",
    "God Father the legenday premium strong beer", "God Father the legenday finest strong beer", "God Father Super 8 premium Strong Beer",
    "Six Field cult finest strong Wheat Beer", "six field blanche premium wheat beer", "six field blanche finest wheat beer",
    "six field brute beer", "six field pilsner fine beer", "Turborg Strong Beer", "TUBORG STRONG SUPREME PREMIUM BEER",
    "Goa Kingh Beer", "HEINEKEN LAGER BEER", "BRO CODE"
  ],
  RTD: [
    "Inacan rum latte", "Inacan lit", "Inacan whisky collins", "inacan gin & tonic", "Inacan vodka mule",
    "BREEZER ULTRA ORANGE", "BREEZER ULTRA CRANBERRY", "BREEZER ULTRA JAMACIAN PASSION", "BREEZER ULTRA BLACKBERRY CRUSH",
    "BACARDI+LEMONADE", "BACARDI+CARANBERY", "BACARDI+ORANGE", "MAGIC MOMENT COCKTAIL", "JK DESI", "JK Desi Whisky", "Jk Jk Country"
  ]
};

// Specific sizes requested
const SIZES = ['750ml', '375ml', '180ml', '200ml']; // Qts, Pint, Nips, 200ml

async function run() {
  try {
    await sequelize.sync({ force: true });
    console.log('SQLite DB synced');

    // create products
    const products = [];
    
    for (const [cat, names] of Object.entries(categories)) {
      for (const name of names) {
        // Create Product once per brand name
        const code = name.toLowerCase().replace(/[^a-z0-9]/g, '-');
        const prod = await Product.create({ brand: name, name, code, category: cat });

        for (const sizeLabel of SIZES) {
          // Simple deterministic logic for seeding random stock/prices
          const basePrice = 200 + (name.length * 10); 
          let mrp = basePrice;
          if (sizeLabel === '750ml') mrp = basePrice * 4;
          else if (sizeLabel === '375ml') mrp = basePrice * 2.2;
          else if (sizeLabel === '180ml') mrp = basePrice * 1.1;
          else mrp = basePrice * 1.2;

          const qty = 100; // Fixed starting stock for testing
          products.push({ prod, sizeLabel, qty, mrp: Math.floor(mrp) });
        }
      }
    }

    const demo = await Shop.create({ name: 'Demo Shop', address: 'Demo address', contactEmail: 'manager@example.com' });

    for (const c of products) {
      await ShopStock.create({ shopId: demo.id, productId: c.prod.id, sizeLabel: c.sizeLabel, qty: c.qty, mrp: c.mrp });
    }

    console.log('Seeded SQLite products:', products.length, 'Demo shop id:', demo.id);
    process.exit(0);
  } catch (err) {
    console.error('Seed SQL error', err);
    process.exit(1);
  }
}

run();
