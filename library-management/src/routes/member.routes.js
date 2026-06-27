const express = require('express');
const router = express.Router();

const { getAllMembers, deleteMember, getMyBooks } = require('../controllers/member.controller');
const { verifyToken } = require('../middleware/auth.middleware');
const { requireRole } = require('../middleware/role.middleware');
const { validate } = require('../middleware/validate.middleware');
const { objectIdValidator } = require('../validators/book.validators');

// IMPORTANT: /me/books must be defined BEFORE /:id to avoid 'me' being treated as an ObjectId
// Member only — Get my borrowed books (supports ?status=active|returned)
router.get('/me/books', verifyToken, requireRole('member'), getMyBooks);

// Librarian only — Get all members (supports ?page=, ?limit=)
router.get('/', verifyToken, requireRole('librarian'), getAllMembers);

// Librarian only — Delete a member
router.delete(
  '/:id',
  verifyToken,
  requireRole('librarian'),
  objectIdValidator('id'),
  validate,
  deleteMember
);

module.exports = router;
