const Book = require('../models/Book');
const BorrowRecord = require('../models/BorrowRecord');

/**
 * POST /api/books — Librarian only
 * Add a new book to the library.
 */
const addBook = async (req, res) => {
  try {
    const { title, author, isbn, category, quantity, availableQuantity } = req.body;

    // Check for duplicate ISBN
    const existing = await Book.findOne({ isbn });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A book with this ISBN already exists.',
      });
    }

    const book = await Book.create({ title, author, isbn, category, quantity, availableQuantity });

    return res.status(201).json({
      success: true,
      message: 'Book added successfully.',
      data: { book },
    });
  } catch (error) {
    console.error('Add book error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

/**
 * GET /api/books — Both roles
 * Get all books. Supports optional ?search= and ?category= query params.
 */
const getAllBooks = async (req, res) => {
  try {
    const { search, category, page = 1, limit = 10 } = req.query;
    const filter = {};

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { author: { $regex: search, $options: 'i' } },
      ];
    }

    if (category) {
      filter.category = { $regex: category, $options: 'i' };
    }

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [books, total] = await Promise.all([
      Book.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      Book.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        books,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (error) {
    console.error('Get books error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

/**
 * GET /api/books/:id — Both roles
 * Get a single book by ID.
 */
const getBookById = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    return res.status(200).json({ success: true, data: { book } });
  } catch (error) {
    console.error('Get book error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

/**
 * PUT /api/books/:id — Librarian only
 * Update book details.
 */
const updateBook = async (req, res) => {
  try {
    const { title, author, isbn, category, quantity, availableQuantity } = req.body;

    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    // If ISBN is being changed, ensure it doesn't conflict
    if (isbn && isbn !== book.isbn) {
      const duplicate = await Book.findOne({ isbn });
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: 'Another book with this ISBN already exists.',
        });
      }
    }

    // Resolve final quantity values for cross-field validation
    const finalQuantity = quantity !== undefined ? quantity : book.quantity;
    const finalAvailable = availableQuantity !== undefined ? availableQuantity : book.availableQuantity;

    if (finalAvailable > finalQuantity) {
      return res.status(400).json({
        success: false,
        message: 'Available quantity cannot exceed total quantity.',
      });
    }

    const updatedBook = await Book.findByIdAndUpdate(
      req.params.id,
      { title, author, isbn, category, quantity, availableQuantity },
      { new: true, runValidators: true, omitUndefined: true }
    );

    return res.status(200).json({
      success: true,
      message: 'Book updated successfully.',
      data: { book: updatedBook },
    });
  } catch (error) {
    console.error('Update book error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

/**
 * DELETE /api/books/:id — Librarian only
 * Delete a book from the library.
 */
const deleteBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    // Prevent deletion if there are active borrows
    const activeBorrows = await BorrowRecord.countDocuments({
      bookId: req.params.id,
      returnedAt: null,
    });

    if (activeBorrows > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete book. It is currently borrowed by ${activeBorrows} member(s).`,
      });
    }

    await Book.findByIdAndDelete(req.params.id);

    return res.status(200).json({ success: true, message: 'Book deleted successfully.' });
  } catch (error) {
    console.error('Delete book error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

/**
 * POST /api/books/:id/borrow — Member only
 * Borrow a book if it's available and not already borrowed by this user.
 */
const borrowBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    // Check availability
    if (book.availableQuantity < 1) {
      return res.status(400).json({
        success: false,
        message: 'Book is currently unavailable.',
      });
    }

    // Check if user already has an active borrow of this book
    const activeBorrow = await BorrowRecord.findOne({
      userId: req.user._id,
      bookId: req.params.id,
      returnedAt: null,
    });

    if (activeBorrow) {
      return res.status(400).json({
        success: false,
        message: 'You have already borrowed this book. Please return it before borrowing again.',
      });
    }

    // Create borrow record and decrement available quantity atomically
    const [borrowRecord] = await Promise.all([
      BorrowRecord.create({ userId: req.user._id, bookId: req.params.id }),
      Book.findByIdAndUpdate(req.params.id, { $inc: { availableQuantity: -1 } }),
    ]);

    return res.status(201).json({
      success: true,
      message: 'Book borrowed successfully.',
      data: {
        borrowRecord: {
          id: borrowRecord._id,
          bookId: book._id,
          title: book.title,
          borrowedAt: borrowRecord.borrowedAt,
        },
      },
    });
  } catch (error) {
    console.error('Borrow book error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

/**
 * POST /api/books/:id/return — Member only
 * Return a borrowed book. Only the borrower can return it.
 */
const returnBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }

    // Find an active borrow record for this user and book
    const borrowRecord = await BorrowRecord.findOne({
      userId: req.user._id,
      bookId: req.params.id,
      returnedAt: null,
    });

    if (!borrowRecord) {
      return res.status(400).json({
        success: false,
        message: 'You have not borrowed this book.',
      });
    }

    // Mark as returned and increment available quantity atomically
    await Promise.all([
      BorrowRecord.findByIdAndUpdate(borrowRecord._id, { returnedAt: new Date() }),
      Book.findByIdAndUpdate(req.params.id, { $inc: { availableQuantity: 1 } }),
    ]);

    return res.status(200).json({
      success: true,
      message: 'Book returned successfully.',
    });
  } catch (error) {
    console.error('Return book error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

module.exports = { addBook, getAllBooks, getBookById, updateBook, deleteBook, borrowBook, returnBook };
