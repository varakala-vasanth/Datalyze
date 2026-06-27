const mongoose = require('mongoose');

const borrowRecordSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    bookId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: true,
    },
    borrowedAt: {
      type: Date,
      default: Date.now,
    },
    returnedAt: {
      type: Date,
      default: null, // null means book is currently borrowed
    },
  },
  { timestamps: true }
);

// Index for efficient lookups of active borrows
borrowRecordSchema.index({ userId: 1, bookId: 1, returnedAt: 1 });

module.exports = mongoose.model('BorrowRecord', borrowRecordSchema);
