const sequelize = require('../config/sql');
const { DataTypes } = require('sequelize');

const ProductMod = require('./Product');
const ShopMod = require('./Shop');
const ShopStockMod = require('./ShopStock');
const SaleMod = require('./Sale');
const ExpenseMod = require('./Expense');
const NotificationMod = require('./Notification');
const ForecastMod = require('./Forecast');
const UserMod = require('./User');
const UploadHistoryMod = require('./UploadHistory');
const PurchaseMod = require('./Purchase');

// Initialize models with sequelize and get actual model instances
const Product = ProductMod.initModel(sequelize, DataTypes);
const Shop = ShopMod.initModel(sequelize, DataTypes);
const ShopStock = ShopStockMod.initModel(sequelize, DataTypes);
const Sale = SaleMod.initModel(sequelize, DataTypes);
const Expense = ExpenseMod.initModel(sequelize, DataTypes);
const Notification = NotificationMod.initModel(sequelize, DataTypes);
const Forecast = ForecastMod.initModel(sequelize, DataTypes);
const User = UserMod.initModel(sequelize, DataTypes);
const UploadHistory = UploadHistoryMod.initModel(sequelize, DataTypes);
const Purchase = PurchaseMod.initModel(sequelize, DataTypes);

// Define associations
ShopStock.belongsTo(Shop, { foreignKey: 'shopId' });
ShopStock.belongsTo(Product, { foreignKey: 'productId' });

Sale.belongsTo(Shop, { foreignKey: 'shopId' });
Sale.belongsTo(Product, { foreignKey: 'productId' });

Forecast.belongsTo(Shop, { foreignKey: 'shopId' });
Forecast.belongsTo(Product, { foreignKey: 'productId' });

Expense.belongsTo(Shop, { foreignKey: 'shopId' });
Purchase.belongsTo(Shop, { foreignKey: 'shopId' });
Purchase.belongsTo(Product, { foreignKey: 'productId' });

Shop.hasMany(Expense, { foreignKey: 'shopId' });
Notification.belongsTo(Shop, { foreignKey: 'shopId' });
User.belongsTo(Shop, { foreignKey: 'shopId' });
UploadHistory.belongsTo(Shop, { foreignKey: 'shopId' });

// Provide a sync helper
async function sync(options = {}) {
  await sequelize.sync(options);
}

module.exports = { sequelize, Product, Shop, ShopStock, Sale, Expense, Notification, Forecast, User, UploadHistory, Purchase, sync };
