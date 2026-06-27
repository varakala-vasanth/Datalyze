/**
 * Role-based authorization middleware factory.
 * Usage: requireRole('librarian') or requireRole('member')
 */
const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Only ${roles.join(' or ')} accounts can perform this action.`,
      });
    }

    next();
  };
};

module.exports = { requireRole };
