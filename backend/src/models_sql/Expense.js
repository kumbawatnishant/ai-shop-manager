let ExpenseModel;
module.exports = {
  initModel(sequelize, DataTypes) {
    ExpenseModel = sequelize.define('Expense', {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      shopId: { type: DataTypes.INTEGER, allowNull: false },
      title: DataTypes.STRING,
      amount: { type: DataTypes.FLOAT, defaultValue: 0 },
      note: DataTypes.TEXT,
      date: DataTypes.DATE,
      proof: DataTypes.STRING
    }, { timestamps: true });
    return ExpenseModel;
  },
  model() { return ExpenseModel; }
};