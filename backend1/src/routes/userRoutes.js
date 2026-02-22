const express = require('express');
const router = express.Router();

const {
  updateProfile,
  updateProfilePicture,
  changePassword,
} = require('../controllers/userController');

const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { upload } = require('../config/cloudinary');
const {
  changePasswordValidator,
  updateProfileValidator,
} = require('../validators/authValidators');

router.use(protect); // All routes are protected

router.put('/profile', updateProfileValidator, validate, updateProfile);
router.put('/profile/picture', upload.single('profilePicture'), updateProfilePicture);
router.put('/change-password', changePasswordValidator, validate, changePassword);

module.exports = router;
