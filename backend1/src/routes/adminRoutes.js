const express = require('express');
const router = express.Router();

const {
  getUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  toggleBlockUser,
  impersonateUser,
  stopImpersonation,
  getImpersonationLogs,
  getDashboardStats,
} = require('../controllers/adminController');

const { protect, restrictTo } = require('../middleware/auth');

// All admin routes require authentication and admin role
router.use(protect);
router.use(restrictTo('admin'));

router.get('/stats', getDashboardStats);
router.get('/users', getUsers);
router.post('/users', createUser);
router.get('/users/:id', getUser);
router.put('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);
router.patch('/users/:id/block', toggleBlockUser);
router.post('/users/:id/impersonate', impersonateUser);
router.post('/impersonate/stop', stopImpersonation);
router.get('/impersonation-logs', getImpersonationLogs);

module.exports = router;
