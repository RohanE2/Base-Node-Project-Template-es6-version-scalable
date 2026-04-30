'use strict';
const { Model } = require('sequelize');
const bcrypt = require('bcryptjs');
const { encrypt, decrypt } = require('../utils/encryption');

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      User.belongsTo(models.Branch, { foreignKey: 'branch_id' });
      User.belongsTo(models.Department, { foreignKey: 'department_id' });
      User.belongsTo(models.Shift, { foreignKey: 'shift_id' });
      User.hasMany(models.RefreshToken, { foreignKey: 'user_id' });
    }
  }
  User.init({
    id: {
      type: DataTypes.UUID,
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4
    },
    username: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: { notEmpty: true }
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: { notEmpty: true, len: [6, 100] }
    },
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: { isEmail: true },
      set(val) {
        this.setDataValue('email', val ? val.toLowerCase() : null);
      }
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: { notEmpty: true }
    },
    contact: {
      type: DataTypes.STRING,
      get() {
        const rawValue = this.getDataValue('contact');
        return rawValue ? decrypt(rawValue) : rawValue;
      },
      set(value) {
        if (value && !/^[0-9+\-\s()]+$/i.test(value)) {
          throw new Error('Validation error: Invalid contact format');
        }
        this.setDataValue('contact', value ? encrypt(value) : value);
      }
    },
    shift_id: DataTypes.UUID,
    image: DataTypes.STRING,
    dob: {
      type: DataTypes.STRING,
      get() {
        const rawValue = this.getDataValue('dob');
        return rawValue ? decrypt(rawValue) : rawValue;
      },
      set(value) {
        this.setDataValue('dob', value ? encrypt(String(value)) : value);
      }
    },
    gender: {
      type: DataTypes.STRING,
      validate: { isIn: [['Male', 'Female', 'Other']] }
    },
    employee_id: DataTypes.STRING,
    joining_date: DataTypes.DATEONLY,
    status: {
      type: DataTypes.STRING,
      defaultValue: 'Active',
      validate: { isIn: [['Active', 'Inactive', 'Suspended']] }
    },
    qualification: DataTypes.STRING,
    specialization: DataTypes.STRING,
    department_id: DataTypes.UUID,
    branch_id: DataTypes.UUID,
    
    // Brute Force Protection
    failed_login_attempts: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    account_locked_until: DataTypes.DATE,
    
    // MFA Readiness
    two_factor_secret: DataTypes.STRING,
    two_factor_enabled: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    two_factor_recovery_codes: DataTypes.TEXT
  }, {
    sequelize,
    modelName: 'User',
    paranoid: true,
    defaultScope: {
      attributes: { exclude: ['password'] }
    },
    scopes: {
      withPassword: { attributes: {} }
    },
    indexes: [
      { unique: true, fields: ['email'] },
      { unique: true, fields: ['username'] },
      { fields: ['department_id'] },
      { fields: ['branch_id'] },
      { fields: ['shift_id'] }
    ],
    hooks: {
      beforeCreate: async (user) => {
        if (user.password) {
          user.password = await bcrypt.hash(user.password, 10);
        }
      },
      beforeUpdate: async (user) => {
        if (user.changed('password')) {
          user.password = await bcrypt.hash(user.password, 10);
        }
      }
    }
  });
  return User;
};
