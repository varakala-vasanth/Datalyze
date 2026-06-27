const { body, param } = require('express-validator');

const addBookValidator = [
  body('title')
    .trim()
    .notEmpty().withMessage('Title is required.'),

  body('author')
    .trim()
    .notEmpty().withMessage('Author is required.'),

  body('isbn')
    .trim()
    .notEmpty().withMessage('ISBN is required.'),

  body('category')
    .trim()
    .notEmpty().withMessage('Category is required.'),

  body('quantity')
    .notEmpty().withMessage('Quantity is required.')
    .isInt({ min: 1 }).withMessage('Quantity must be a positive integer.'),

  body('availableQuantity')
    .notEmpty().withMessage('Available quantity is required.')
    .isInt({ min: 0 }).withMessage('Available quantity must be a non-negative integer.')
    .custom((value, { req }) => {
      if (parseInt(value) > parseInt(req.body.quantity)) {
        throw new Error('Available quantity cannot exceed total quantity.');
      }
      return true;
    }),
];

const updateBookValidator = [
  body('title')
    .optional()
    .trim()
    .notEmpty().withMessage('Title cannot be empty.'),

  body('author')
    .optional()
    .trim()
    .notEmpty().withMessage('Author cannot be empty.'),

  body('isbn')
    .optional()
    .trim()
    .notEmpty().withMessage('ISBN cannot be empty.'),

  body('category')
    .optional()
    .trim()
    .notEmpty().withMessage('Category cannot be empty.'),

  body('quantity')
    .optional()
    .isInt({ min: 1 }).withMessage('Quantity must be a positive integer.'),

  body('availableQuantity')
    .optional()
    .isInt({ min: 0 }).withMessage('Available quantity must be a non-negative integer.')
    .custom((value, { req }) => {
      const qty = req.body.quantity;
      if (qty !== undefined && parseInt(value) > parseInt(qty)) {
        throw new Error('Available quantity cannot exceed total quantity.');
      }
      return true;
    }),
];

const objectIdValidator = (paramName) => [
  param(paramName)
    .isMongoId().withMessage(`Invalid ${paramName}. Must be a valid ID.`),
];

module.exports = { addBookValidator, updateBookValidator, objectIdValidator };
