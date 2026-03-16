let UserModel;
module.exports = {
  initModel(sequelize, DataTypes) {
    UserModel = sequelize.define('User', {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      name: { type: DataTypes.STRING, allowNull: false },
      email: { type: DataTypes.STRING, allowNull: false, unique: true },
      passwordHash: { type: DataTypes.STRING, allowNull: false },
      role: { type: DataTypes.STRING, defaultValue: 'shop' },
      shopId: { type: DataTypes.INTEGER, allowNull: true }
    }, { timestamps: true });
    return UserModel;
  },
  model() { return UserModel; }
};
