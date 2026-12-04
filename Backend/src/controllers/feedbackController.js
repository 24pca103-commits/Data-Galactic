const validator = require('validator');
const { Feedback, feedbackMemoryStore } = require('../models/Feedback');
const { getStatus } = require('../config/db');
const eventBus = require('../utils/eventBus');
const { sendFeedbackEmails } = require('../utils/mailService');

const cleanControl = (val) => String(val || '').replace(/[\r\n\0]/g, ' ').trim();

// @desc    Submit a new client feedback / review (Public)
// @route   POST /api/feedback
// @access  Public
const submitFeedback = async (req, res) => {
  try {
    const { name, clientType, region, serviceType, rating, quote, email, company } = req.body || {};

    const cleanName = cleanControl(name);
    const cleanQuote = String(quote || '').replace(/\0/g, '').trim();
    const cleanEmail = cleanControl(email);
    const cleanCompany = cleanControl(company);
    const cleanClientType = cleanControl(clientType || 'Corporate Client');
    const cleanRegion = cleanControl(region || 'Global');
    const cleanServiceType = cleanControl(serviceType || 'Data Support Services');

    const errors = [];
    if (!cleanName || cleanName.length > 100) {
      errors.push({ field: 'name', message: 'Name is required (max 100 characters).' });
    }
    if (!cleanQuote || cleanQuote.length > 2000) {
      errors.push({ field: 'quote', message: 'Feedback text is required (max 2000 characters).' });
    }

    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      errors.push({ field: 'rating', message: 'Rating must be an integer between 1 and 5 stars.' });
    }
    if (cleanEmail && (cleanEmail.length > 120 || !validator.isEmail(cleanEmail))) {
      errors.push({ field: 'email', message: 'Please provide a valid email address.' });
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed.',
        errors
      });
    }

    const feedbackData = {
      name: validator.escape(cleanName),
      clientType: validator.escape(cleanClientType.slice(0, 120)),
      region: validator.escape(cleanRegion.slice(0, 80)),
      serviceType: validator.escape(cleanServiceType.slice(0, 120)),
      rating: numericRating,
      quote: validator.escape(cleanQuote),
      email: cleanEmail ? validator.normalizeEmail(cleanEmail) : '',
      company: cleanCompany ? validator.escape(cleanCompany.slice(0, 120)) : '',
      isPublished: false,
      status: 'pending'
    };

    let savedRecord;
    if (getStatus()) {
      savedRecord = await Feedback.create(feedbackData);
    } else {
      savedRecord = {
        _id: `fb-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
        ...feedbackData,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      feedbackMemoryStore.unshift(savedRecord);
    }

    // Broadcast event to admin SSE listeners in real time
    eventBus.emit('feedback_created', savedRecord);

    // Send real-time notification emails to Admin and User
    let emailStatus = { sent: false };
    try {
      const emailResults = await Promise.race([
        sendFeedbackEmails(feedbackData, savedRecord._id),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Email dispatch timed out after 25s')), 25000))
      ]);
      emailStatus = {
        sent: true,
        details: emailResults?.map((r, i) => ({
          recipient: i === 0 ? 'Admin' : 'Client',
          status: r.status,
          error: r.status === 'rejected' ? (r.reason?.message || String(r.reason)) : null
        }))
      };
    } catch (mailErr) {
      console.error('[sendFeedbackEmails Error]:', mailErr.message);
      emailStatus = { sent: false, error: mailErr.message };
    }

    return res.status(201).json({
      success: true,
      message: 'Thank you for your feedback! Your review has been submitted for verification and will appear on our website once reviewed.',
      data: {
        id: savedRecord._id,
        name: savedRecord.name,
        rating: savedRecord.rating,
        status: savedRecord.status,
        emailStatus
      }
    });
  } catch (err) {
    console.error('[FeedbackController Error]:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to submit feedback. Please try again later.'
    });
  }
};

// @desc    Get all published feedbacks for the website (Public)
// @route   GET /api/feedback/published
// @access  Public
const getPublishedFeedbacks = async (req, res) => {
  try {
    let list = [];
    if (getStatus()) {
      list = await Feedback.find({ isPublished: true }).sort({ createdAt: -1 }).lean();
    } else {
      list = feedbackMemoryStore
        .filter(item => item.isPublished)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    return res.status(200).json({
      success: true,
      count: list.length,
      data: list
    });
  } catch (err) {
    console.error('[getPublishedFeedbacks Error]:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Unable to retrieve testimonials at this time.'
    });
  }
};

module.exports = {
  submitFeedback,
  getPublishedFeedbacks
};
