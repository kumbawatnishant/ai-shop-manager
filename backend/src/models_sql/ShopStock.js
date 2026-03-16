let ShopStockModel;
module.exports = {
  initModel(sequelize, DataTypes) {
    ShopStockModel = sequelize.define('ShopStock', {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      shopId: { type: DataTypes.INTEGER, allowNull: false },
      productId: { type: DataTypes.INTEGER, allowNull: false },
      sizeLabel: { type: DataTypes.STRING, allowNull: false },
      qty: { type: DataTypes.INTEGER, defaultValue: 0 },
      mrp: { type: DataTypes.FLOAT, defaultValue: 0 }
    }, { timestamps: true });
    return ShopStockModel;
  },
  model() { return ShopStockModel; }
};
