import { validationResult } from 'express-validator';

/**
 * Middleware to check express-validator results and return 400 on error.
 */
export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((e) => ({
      field: e.path,
      message: e.msg,
    }));
    return res.status(400).json({
      success: false,
      message: formatted[0]?.message || 'Validation failed',
      data: formatted,
    });
  }
  next();
};
