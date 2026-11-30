import { authService } from '../services/authService.js';

export const authController = {
  register(req, res, next) {
    try {
      const result = authService.register(req.body);
      res.status(201).json({
        success: true,
        message: 'Account created successfully.',
        data: result
      });
    } catch (err) {
      next(err);
    }
  },

  login(req, res, next) {
    try {
      const result = authService.login(req.body);
      res.json({
        success: true,
        message: 'Logged in successfully.',
        data: result
      });
    } catch (err) {
      next(err);
    }
  },

  demoLogin(req, res, next) {
    try {
      const result = authService.demoLogin();
      res.json({
        success: true,
        message: 'Signed in as demo user.',
        data: result
      });
    } catch (err) {
      next(err);
    }
  },

  getMe(req, res, next) {
    try {
      const user = authService.getProfile(req.user.id);
      res.json({
        success: true,
        data: { user }
      });
    } catch (err) {
      next(err);
    }
  },

  updateProfile(req, res, next) {
    try {
      const user = authService.updateProfile(req.user.id, req.body);
      res.json({
        success: true,
        message: 'Profile updated successfully.',
        data: { user }
      });
    } catch (err) {
      next(err);
    }
  }
};
