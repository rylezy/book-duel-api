'use strict';

module.exports = (sequelize, DataTypes) => sequelize.define(
  'Answer',
  {
    answer_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    round_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    session_player_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    choice_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    is_correct: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    damage_taken: {
      type: DataTypes.SMALLINT,
      allowNull: false,
      defaultValue: 0,
    },
    score_earned: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    answered_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: 'answers',
    timestamps: false,
  },
);