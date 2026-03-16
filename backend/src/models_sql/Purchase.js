let PurchaseModel;
module.exports = {
  initModel(sequelize, DataTypes) {
    PurchaseModel = sequelize.define('Purchase', {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      shopId: { type: DataTypes.INTEGER, allowNull: false },
      productId: { type: DataTypes.INTEGER, allowNull: false },
      sizeLabel: { type: DataTypes.STRING, allowNull: false },
      qty: { type: DataTypes.INTEGER, defaultValue: 0 },
      costPrice: { type: DataTypes.FLOAT, defaultValue: 0 },
      purchasedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
    }, { timestamps: true });
    return PurchaseModel;
  },
  model() { return PurchaseModel; }
};