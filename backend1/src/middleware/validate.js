const { validationResult } = require('express-validator');
const { errorResponse } = require('../utils/response');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map((e) => ({ field: e.path, message: e.msg }));
    return errorResponse(res, 400, 'Validation failed', errorMessages);
  }
  next();
};

module.exports = validate;
