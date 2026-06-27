const User = require('../models/User');
const BorrowRecord = require('../models/BorrowRecord');

/**
 * GET /api/members — Librarian only
 * Get all registered members with pagination.
 */
const getAllMembers = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [members, total] = await Promise.all([
      User.find({ role: 'member' })
        .select('-__v')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      User.countDocuments({ role: 'member' }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        members,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (error) {
    console.error('Get members error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

/**
 * DELETE /api/members/:id — Librarian only
 * Delete a member account.
 */
const deleteMember = async (req, res) => {
  try {
    const member = await User.findById(req.params.id);

    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found.' });
    }

    if (member.role !== 'member') {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete a librarian account through this endpoint.',
      });
    }

    // Check for active borrows before deletion
    const activeBorrows = await BorrowRecord.countDocuments({
      userId: req.params.id,
      returnedAt: null,
    });

    if (activeBorrows > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete member. They have ${activeBorrows} active borrow(s) that must be returned first.`,
      });
    }

    await User.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      success: true,
      message: 'Member deleted successfully.',
    });
  } catch (error) {
    console.error('Delete member error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

/**
 * GET /api/members/me/books — Member only
 * Get the currently authenticated member's borrowed books.
 */
const getMyBooks = async (req, res) => {
  try {
    const { status } = req.query; // optional: 'active' | 'returned'

    const filter = { userId: req.user._id };

    if (status === 'active') {
      filter.returnedAt = null;
    } else if (status === 'returned') {
      filter.returnedAt = { $ne: null };
    }

    const borrows = await BorrowRecord.find(filter)
      .populate('bookId', 'title author isbn category')
      .sort({ borrowedAt: -1 });

    const books = borrows.map((record) => ({
      borrowId: record._id,
      book: record.bookId,
      borrowedAt: record.borrowedAt,
      returnedAt: record.returnedAt,
      status: record.returnedAt ? 'returned' : 'active',
    }));

    return res.status(200).json({
      success: true,
      data: { books, total: books.length },
    });
  } catch (error) {
    console.error('Get my books error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

module.exports = { getAllMembers, deleteMember, getMyBooks };
