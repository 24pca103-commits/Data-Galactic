const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Storage engine
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const randomHex = crypto.randomBytes(16).toString('hex');
    const sanitizedExt = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/gi, '');
    const safeName = `quote-${Date.now()}-${randomHex}${sanitizedExt}`;
    cb(null, safeName);
  }
});

const allowedExtensions = new Set([
  '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.csv', '.txt', '.png', '.jpg', '.jpeg', '.zip'
]);

const allowedMimeTypes = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/csv',
  'application/csv',
  'text/plain',
  'image/png',
  'image/jpeg',
  'application/zip',
  'application/x-zip-compressed',
  'application/octet-stream'
]);

const dangerousPattern = /\.(exe|msi|bat|cmd|ps1|sh|php|phtml|js|mjs|cjs|html|htm|svg|dll|vbs|jar)$/i;

// File filter allow-list (extension + MIME + double-extension check)
const fileFilter = (req, file, cb) => {
  const original = String(file.originalname || '').trim();
  const ext = path.extname(original).toLowerCase();
  const baseWithoutExt = original.slice(0, original.length - ext.length);

  if (dangerousPattern.test(original) || dangerousPattern.test(baseWithoutExt)) {
    return cb(new Error('Potentially unsafe file type rejected.'), false);
  }

  if (!allowedExtensions.has(ext) || !allowedMimeTypes.has(String(file.mimetype || '').toLowerCase())) {
    return cb(
      new Error(`File format '${ext || 'unknown'}' is not permitted. Allowed: PDF, Excel, Word, CSV, TXT, PNG, JPG, ZIP`),
      false
    );
  }

  cb(null, true);
};

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB limit
    files: 1,
    fields: 20,
    fieldSize: 100 * 1024 // 100 KB max text field size
  },
  fileFilter
});

module.exports = upload;
