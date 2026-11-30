'use strict';

const { Sequelize, DataTypes } = require('sequelize');
const env = require('../config/env');
const dbConfig = require('../config/database')[env.nodeEnv];

const sequelize = new Sequelize(
  dbConfig.database,
  dbConfig.username,
  dbConfig.password,
  dbConfig
);

const User = require('./user')(sequelize, DataTypes);
const QuestionSet = require('./question-set')(sequelize, DataTypes);
const Session = require('./session')(sequelize, DataTypes);
const Player = require('./player')(sequelize, DataTypes);
const Question = require('./question')(sequelize, DataTypes);
const Choice = require('./choice')(sequelize, DataTypes);
const Round = require('./round')(sequelize, DataTypes);
const Answer = require('./answer')(sequelize, DataTypes);

// Users and question sets
User.hasMany(QuestionSet, {
  foreignKey: 'host_id',
});

QuestionSet.belongsTo(User, {
  foreignKey: 'host_id',
  as: 'host',
});

// Users and hosted sessions
User.hasMany(Session, {
  foreignKey: 'host_id',
});

Session.belongsTo(User, {
  foreignKey: 'host_id',
  as: 'host',
});

// Question sets and sessions
QuestionSet.hasMany(Session, {
  foreignKey: 'question_set_id',
});

Session.belongsTo(QuestionSet, {
  foreignKey: 'question_set_id',
});

// Sessions and players
Session.hasMany(Player, {
  foreignKey: 'session_id',
});

Player.belongsTo(Session, {
  foreignKey: 'session_id',
});

// Users and player seats
User.hasMany(Player, {
  foreignKey: 'user_id',
});

Player.belongsTo(User, {
  foreignKey: 'user_id',
});

// Question sets and questions
QuestionSet.hasMany(Question, {
  foreignKey: 'question_set_id',
  as: 'questions',
  onDelete: 'CASCADE',
});

Question.belongsTo(QuestionSet, {
  foreignKey: 'question_set_id',
  as: 'questionSet',
  onDelete: 'CASCADE',
});

// Questions and choices
Question.hasMany(Choice, {
  foreignKey: 'question_id',
  as: 'choices',
  onDelete: 'CASCADE',
});

Choice.belongsTo(Question, {
  foreignKey: 'question_id',
  as: 'question',
  onDelete: 'CASCADE',
});

// Sessions and rounds
Session.hasMany(Round, {
  foreignKey: 'session_id',
  as: 'rounds',
  onDelete: 'CASCADE',
});

Round.belongsTo(Session, {
  foreignKey: 'session_id',
  as: 'session',
  onDelete: 'CASCADE',
});

// Questions and rounds
Question.hasMany(Round, {
  foreignKey: 'question_id',
  as: 'rounds',
  onDelete: 'NO ACTION',
});

Round.belongsTo(Question, {
  foreignKey: 'question_id',
  as: 'question',
  onDelete: 'NO ACTION',
});

// Rounds and answers
Round.hasMany(Answer, {
  foreignKey: 'round_id',
  as: 'answers',
  onDelete: 'CASCADE',
});

Answer.belongsTo(Round, {
  foreignKey: 'round_id',
  as: 'round',
  onDelete: 'CASCADE',
});

// Players and answers
Player.hasMany(Answer, {
  foreignKey: 'session_player_id',
  as: 'answers',
  onDelete: 'CASCADE',
});

Answer.belongsTo(Player, {
  foreignKey: 'session_player_id',
  as: 'player',
  onDelete: 'CASCADE',
});

// Choices and answers
Choice.hasMany(Answer, {
  foreignKey: 'choice_id',
  as: 'answers',
  onDelete: 'NO ACTION',
});

Answer.belongsTo(Choice, {
  foreignKey: 'choice_id',
  as: 'choice',
  onDelete: 'NO ACTION',
});

module.exports = {
  sequelize,
  Sequelize,
  DataTypes,
  User,
  QuestionSet,
  Session,
  Player,
  Question,
  Choice,
  Round,
  Answer,
};