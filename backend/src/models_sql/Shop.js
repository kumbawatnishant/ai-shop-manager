let ShopModel;
module.exports = {
  initModel(sequelize, DataTypes) {
    ShopModel = sequelize.define('Shop', {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      name: { type: DataTypes.STRING, allowNull: false },
      address: DataTypes.STRING,
      timezone: DataTypes.STRING,
      contactEmail: DataTypes.STRING
    }, { timestamps: true });
    return ShopModel;
  },
  model() { return ShopModel; }
};
