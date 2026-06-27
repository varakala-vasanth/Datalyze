const express = require('express');
const router = express.Router();

const {
  addBook,
  getAllBooks,
  getBookById,
  updateBook,
  deleteBook,
  borrowBook,
  returnBook,
} = require('../controllers/book.controller');

const { verifyToken } = require('../middleware/auth.middleware');
const { requireRole } = require('../middleware/role.middleware');
const { validate } = require('../middleware/validate.middleware');
const {
  addBookValidator,
  updateBookValidator,
  objectIdValidator,
} = require('../validators/book.validators');

// Both roles — GET all books (supports ?search=, ?category=, ?page=, ?limit=)
router.get('/', verifyToken, getAllBooks);

// Both roles — GET single book
router.get('/:id', verifyToken, objectIdValidator('id'), validate, getBookById);

// Librarian only — Add book
router.post('/', verifyToken, requireRole('librarian'), addBookValidator, validate, addBook);

// Librarian only — Update book
router.put(
  '/:id',
  verifyToken,
  requireRole('librarian'),
  [...objectIdValidator('id'), ...updateBookValidator],
  validate,
  updateBook
);

// Librarian only — Delete book
router.delete(
  '/:id',
  verifyToken,
  requireRole('librarian'),
  objectIdValidator('id'),
  validate,
  deleteBook
);

// Member only — Borrow book
router.post(
  '/:id/borrow',
  verifyToken,
  requireRole('member'),
  objectIdValidator('id'),
  validate,
  borrowBook
);

// Member only — Return book
router.post(
  '/:id/return',
  verifyToken,
  requireRole('member'),
  objectIdValidator('id'),
  validate,
  returnBook
);

module.exports = router;
