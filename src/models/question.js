'use strict';

module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Question',
    {
      question_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      question_set_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      text: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      type: {
        type: DataTypes.STRING(15),
        allowNull: false,
      },
      time_limit_sec: {
        type: DataTypes.SMALLINT,
        allowNull: false,
        defaultValue: 20,
      },
      position: {
        type: DataTypes.SMALLINT,
        allowNull: false,
      },
    },
    {
      tableName: 'questions',
      timestamps: false,
    }
  );