let NotificationModel;
module.exports = {
  initModel(sequelize, DataTypes) {
    NotificationModel = sequelize.define('Notification', {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      shopId: { type: DataTypes.INTEGER },
      title: DataTypes.STRING,
      message: DataTypes.TEXT,
      type: DataTypes.STRING,
      meta: DataTypes.JSON,
      seen: { type: DataTypes.BOOLEAN, defaultValue: false }
    }, { timestamps: true });
    return NotificationModel;
  },
  model() { return NotificationModel; }
};
