'use strict';

const { Op } = require('sequelize');
const { User } = require('../models');
const { toOffset } = require('../utils/paginate');

function findBySchoolId(schoolId) {
  return User.findOne({
    where: { school_id: schoolId },
  });
}

function findForLogin(schoolId) {
  return User.scope('withPassword').findOne({
    where: { school_id: schoolId },
  });
}

function findById(userId) {
  return User.findByPk(userId);
}

function findAll(options = {}) {
  const {
    q = '',
    role,
    sort = 'user_id',
    order = 'asc',
  } = options;

  const where = {};

  if (q) {
    const pattern = `%${q}%`;

    where[Op.or] = [
      { school_id: { [Op.iLike]: pattern } },
      { full_name: { [Op.iLike]: pattern } },
      { email: { [Op.iLike]: pattern } },
    ];
  }

  if (role) {
    where.role = role;
  }

  const sorting = [[sort, order.toUpperCase()]];

  if (sort !== 'user_id') {
    sorting.push(['user_id', 'ASC']);
  }

  return User.findAndCountAll({
    attributes: [
      'user_id',
      'school_id',
      'full_name',
      'email',
      'role',
    ],
    where,
    ...toOffset(options),
    order: sorting,
  });
}

function create(data) {
  return User.create(data);
}

function update(user, changes) {
  return user.update(changes);
}

module.exports = {
  findBySchoolId,
  findForLogin,
  findById,
  findAll,
  create,
  update,
};