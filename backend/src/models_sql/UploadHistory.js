let UploadHistoryModel;
module.exports = {
  initModel(sequelize, DataTypes) {
    UploadHistoryModel = sequelize.define('UploadHistory', {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      shopId: { type: DataTypes.INTEGER, allowNull: false },
      fileName: DataTypes.STRING,
      uploadType: DataTypes.STRING, // 'stock' or 'sales'
      status: DataTypes.STRING, // 'success', 'failed'
      recordsProcessed: { type: DataTypes.INTEGER, defaultValue: 0 },
      sheetsProcessed: { type: DataTypes.INTEGER, defaultValue: 0 },
      errorMessage: DataTypes.TEXT
    }, { timestamps: true });
    return UploadHistoryModel;
  },
  model() { return UploadHistoryModel; }
};