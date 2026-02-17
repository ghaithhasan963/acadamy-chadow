const multer = require('multer');
const path = require('path');

const storage = multer.diskStorage({
  destination: 'src/uploads/',
  filename: (_req, file, cb) => {
    cb(null, `${Date.now()}${path.extname(file.originalname)}`);
  }
});

const fileFilter = (_req, file, cb) => {
  if (file.mimetype.startsWith('image/')) return cb(null, true);
  return cb(new Error('Only images are allowed'));
};

module.exports = multer({ storage, fileFilter });
