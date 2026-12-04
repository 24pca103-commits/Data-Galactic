const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { submitEnquiry, getHealth, sendOtp, verifyOtp } = require('../controllers/enquiryController');
const { contactSubmitLimiter, otpSendLimiter, otpVerifyLimiter } = require('../middleware/securityMiddleware');

// Health check endpoint
router.get('/health', getHealth);

// Real-time OTP endpoints (strict rate limits against email bombing & brute-force)
router.post('/send-otp', otpSendLimiter, sendOtp);
router.post('/verify-otp', otpVerifyLimiter, verifyOtp);

// Lead submission endpoint (supporting optional single file attachment + rate limit)
router.post(
  '/',
  contactSubmitLimiter,
  (req, res, next) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        return res.status(400).json({
          success: false,
          message: err.message || 'File upload error'
        });
      }
      next();
    });
  },
  submitEnquiry
);

module.exports = router;
