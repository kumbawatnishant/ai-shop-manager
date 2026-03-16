let ForecastModel;
module.exports = {
  initModel(sequelize, DataTypes) {
    ForecastModel = sequelize.define('Forecast', {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      shopId: { type: DataTypes.INTEGER, allowNull: false },
      productId: { type: DataTypes.INTEGER, allowNull: false },
      sizeLabel: DataTypes.STRING,
      generatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
      horizonDays: { type: DataTypes.INTEGER, defaultValue: 30 },
      forecast7: DataTypes.JSON,
      forecast30: DataTypes.JSON
    }, { timestamps: true });
    return ForecastModel;
  },
  model() { return ForecastModel; }
};
