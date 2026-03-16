let SaleModel;
module.exports = {
  initModel(sequelize, DataTypes) {
    SaleModel = sequelize.define('Sale', {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      shopId: { type: DataTypes.INTEGER, allowNull: false },
      productId: { type: DataTypes.INTEGER, allowNull: false },
      sizeLabel: DataTypes.STRING,
      qty: { type: DataTypes.INTEGER, defaultValue: 0 },
      price: { type: DataTypes.FLOAT, defaultValue: 0 }, // Unit price
      total: { type: DataTypes.FLOAT, defaultValue: 0 },
      soldAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
    }, { timestamps: true });
    return SaleModel;
  },
  model() { return SaleModel; }
};
