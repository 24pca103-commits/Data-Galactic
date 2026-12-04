const crypto = require('crypto');
const validator = require('validator');
const { Enquiry, memoryStore } = require('../models/Enquiry');
const { getStatus } = require('../config/db');
const eventBus = require('../utils/eventBus');
const { otpStore, sendOtpEmail, sendEnquiryEmails } = require('../utils/mailService');
const { timingSafeStringEqual } = require('../utils/security');

function stripControlChars(str) {
  return String(str || '').replace(/[\r\n\0]/g, ' ').trim();
}

function cleanupExpiredClientOtps() {
  const now = Date.now();
  for (const [key, val] of otpStore.entries()) {
    if (now > val.expiresAt + 60000) {
      otpStore.delete(key);
    }
  }
}

// @desc    Send OTP to email in real time
// @route   POST /api/contact/send-otp
// @access  Public
const sendOtp = async (req, res) => {
  try {
    cleanupExpiredClientOtps();
    const { email } = req.body || {};
    const rawEmail = stripControlChars(email);
    if (!rawEmail || rawEmail.length > 120 || !validator.isEmail(rawEmail)) {
      return res.status(400).json({
        success: false,
        message: 'A valid email address is required to send verification OTP.'
      });
    }

    const cleanEmail = validator.normalizeEmail(rawEmail);
    if (!cleanEmail) {
      return res.status(400).json({
        success: false,
        message: 'A valid email address is required to send verification OTP.'
      });
    }

    const existing = otpStore.get(cleanEmail);
    if (existing && existing.lastSentAt && Date.now() - existing.lastSentAt < 30000) {
      const waitSec = Math.ceil((30000 - (Date.now() - existing.lastSentAt)) / 1000);
      return res.status(429).json({
        success: false,
        message: `Please wait ${waitSec} seconds before requesting another OTP.`
      });
    }

    if (otpStore.size >= 1000) {
      const oldestKey = otpStore.keys().next().value;
      if (oldestKey) otpStore.delete(oldestKey);
    }

    // Generate cryptographically secure 6-digit OTP
    const otp = crypto.randomInt(100000, 1000000).toString();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

    otpStore.set(cleanEmail, {
      otp,
      expiresAt,
      verified: false,
      attempts: 0,
      lastSentAt: Date.now()
    });

    // Send real-time email
    const mailResult = await sendOtpEmail(cleanEmail, otp);

    return res.status(200).json({
      success: true,
      message: `A 6-digit verification code has been dispatched to ${cleanEmail}. Please check your inbox.`,
      // Expose OTP only in non-production for local testing
      devOtp: process.env.NODE_ENV !== 'production' ? otp : undefined,
      previewUrl: process.env.NODE_ENV !== 'production' ? (mailResult.previewUrl || undefined) : undefined
    });
  } catch (error) {
    console.error('[sendOtp Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to send OTP email. Please verify your email or try again later.'
    });
  }
};

// @desc    Verify OTP for email
// @route   POST /api/contact/verify-otp
// @access  Public
const verifyOtp = async (req, res) => {
  try {
    cleanupExpiredClientOtps();
    const { email, otp } = req.body || {};
    const rawEmail = stripControlChars(email);
    const rawOtp = stripControlChars(otp).replace(/\s+/g, '');

    if (!rawEmail || !rawOtp || !validator.isEmail(rawEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Both a valid email and 6-digit OTP are required.'
      });
    }

    const cleanEmail = validator.normalizeEmail(rawEmail);
    const stored = otpStore.get(cleanEmail);

    if (!stored) {
      return res.status(400).json({
        success: false,
        message: 'No OTP requested for this email. Please request a new code.'
      });
    }

    if (Date.now() > stored.expiresAt) {
      otpStore.delete(cleanEmail);
      return res.status(400).json({
        success: false,
        message: 'This OTP has expired. Please request a new verification code.'
      });
    }

    if (stored.attempts >= 5) {
      otpStore.delete(cleanEmail);
      return res.status(429).json({
        success: false,
        message: 'Too many incorrect OTP attempts. Please request a new verification code.'
      });
    }

    if (!timingSafeStringEqual(rawOtp, stored.otp)) {
      stored.attempts += 1;
      otpStore.set(cleanEmail, stored);
      const remaining = Math.max(0, 5 - stored.attempts);
      return res.status(400).json({
        success: false,
        message: `Incorrect OTP code. ${remaining > 0 ? `${remaining} attempt(s) remaining.` : 'Please request a new code.'}`
      });
    }

    // Mark as verified
    stored.verified = true;
    otpStore.set(cleanEmail, stored);

    return res.status(200).json({
      success: true,
      message: 'Email successfully verified! You may now submit your project enquiry.'
    });
  } catch (error) {
    console.error('[verifyOtp Error]:', error);
    return res.status(500).json({
      success: false,
      message: 'Error verifying OTP.'
    });
  }
};

// @desc    Submit a new project enquiry / quote request
// @route   POST /api/contact
// @access  Public
const submitEnquiry = async (req, res) => {
  try {
    const {
      name,
      companyName,
      email,
      country,
      service,
      projectType,
      estimatedVolume,
      description,
      phone
    } = req.body;

    // 1. Basic validation & length bounds
    const cleanName = stripControlChars(name);
    const cleanCompany = stripControlChars(companyName);
    const cleanEmailInput = stripControlChars(email);
    const cleanCountry = stripControlChars(country);
    const cleanService = stripControlChars(service);
    const cleanProjectType = stripControlChars(projectType || 'One-time Project');
    const cleanVolume = stripControlChars(estimatedVolume || 'Not specified');
    const cleanPhone = stripControlChars(phone || '');
    const cleanDescription = String(description || '').replace(/\0/g, '').trim();

    const errors = [];
    if (!cleanName || cleanName.length > 100) {
      errors.push({ field: 'name', message: 'Full name is required (max 100 characters).' });
    }
    if (!cleanCompany || cleanCompany.length > 120) {
      errors.push({ field: 'companyName', message: 'Company name is required (max 120 characters).' });
    }
    if (!cleanEmailInput || cleanEmailInput.length > 120 || !validator.isEmail(cleanEmailInput)) {
      errors.push({ field: 'email', message: 'A valid business email address is required.' });
    }
    if (!cleanCountry || cleanCountry.length > 80) {
      errors.push({ field: 'country', message: 'Country is required (max 80 characters).' });
    }
    if (!cleanService || cleanService.length > 100) {
      errors.push({ field: 'service', message: 'Please select a required service.' });
    }
    if (!cleanDescription || cleanDescription.length > 4000) {
      errors.push({ field: 'description', message: 'Project details are required (max 4000 characters).' });
    }
    if (cleanPhone.length > 30) {
      errors.push({ field: 'phone', message: 'Phone number must not exceed 30 characters.' });
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed. Please check the required fields.',
        errors
      });
    }

    // 2. Prepare sanitized payload
    const enquiryData = {
      name: validator.escape(cleanName),
      companyName: validator.escape(cleanCompany),
      email: validator.normalizeEmail(cleanEmailInput),
      country: validator.escape(cleanCountry),
      service: validator.escape(cleanService),
      projectType: validator.escape(cleanProjectType.slice(0, 80)),
      estimatedVolume: validator.escape(cleanVolume.slice(0, 100)),
      description: validator.escape(cleanDescription),
      phone: cleanPhone ? validator.escape(cleanPhone) : ''
    };

    // File handling
    if (req.file) {
      enquiryData.file = {
        originalName: req.file.originalname,
        storedName: req.file.filename,
        mimeType: req.file.mimetype,
        size: req.file.size,
        path: req.file.path
      };
    }

    let savedRecord;

    // 3. Save to MySQL (via Prisma ORM) or Fallback Memory Store
    if (getStatus()) {
      savedRecord = await Enquiry.create(enquiryData);
    } else {
      savedRecord = {
        _id: `mem-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
        ...enquiryData,
        createdAt: new Date(),
        status: 'New Lead'
      };
      memoryStore.push(savedRecord);
    }

    // Broadcast to Admin live SSE listeners
    eventBus.emit('enquiry_created', savedRecord);

    // Send Real-Time Confirmation & Notification Emails to User and Admin
    let emailStatus = { sent: false };
    try {
      const emailResults = await Promise.race([
        sendEnquiryEmails(enquiryData, savedRecord._id),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Email dispatch timed out after 25s')), 25000))
      ]);
      emailStatus = {
        sent: true,
        details: emailResults?.map((r, i) => ({
          recipient: i === 0 ? 'Client' : 'Admin',
          status: r.status,
          error: r.status === 'rejected' ? (r.reason?.message || String(r.reason)) : null
        }))
      };
    } catch (err) {
      console.error('[sendEnquiryEmails Error]:', err.message);
      emailStatus = { sent: false, error: err.message };
    }

    // Return clean success response
    return res.status(201).json({
      success: true,
      message: 'Thank you for reaching out to DataGalactic! Your enquiry has been received. Our project team will review your specifications and contact you with a customized proposal within 12-24 hours.',
      data: {
        id: savedRecord._id,
        name: enquiryData.name,
        companyName: enquiryData.companyName,
        service: enquiryData.service,
        createdAt: savedRecord.createdAt,
        emailStatus
      }
    });
  } catch (error) {
    console.error('[EnquiryController Error]:', error.message);
    return res.status(500).json({
      success: false,
      message: 'An internal error occurred while processing your request. Please email us directly at hello@datagalactic.in'
    });
  }
};

// @desc    Get API Health & Stats
// @route   GET /api/contact/health
// @access  Public
const getHealth = async (req, res) => {
  const dbConnected = getStatus();
  let count = 0;
  try {
    if (dbConnected) {
      count = await Enquiry.countDocuments();
    } else {
      count = memoryStore.length;
    }
  } catch {
    count = memoryStore.length;
  }

  res.status(200).json({
    status: 'healthy',
    company: 'DataGalactic',
    tagline: 'Precision Beyond Limits',
    businessType: 'Enterprise Data & Business Support Services',
    database: dbConnected ? 'MySQL Connected (Prisma ORM)' : 'In-Memory Storage Mode',
    totalEnquiries: count,
    timestamp: new Date().toISOString()
  });
};

module.exports = {
  sendOtp,
  verifyOtp,
  submitEnquiry,
  getHealth
};
