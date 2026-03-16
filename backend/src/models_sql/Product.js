let ProductModel;
module.exports = {
  initModel(sequelize, DataTypes) {
    ProductModel = sequelize.define('Product', {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      brand: { type: DataTypes.STRING, allowNull: false },
      name: DataTypes.STRING,
      category: DataTypes.STRING,
      code: { type: DataTypes.STRING, unique: true }
    }, { timestamps: true });
    // store sizes in a separate table via ShopStock for per-shop; keep simple product sizes as JSON
    return ProductModel;
  },
  model() { return ProductModel; }
};
