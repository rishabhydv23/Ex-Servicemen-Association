import { Router } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Member from '../models/Member.js';
import { requireUserAuth } from '../middleware/auth.js';
import { sendEmailOtp, verifyEmailOtp } from '../services/resendOtp.js';

const router = Router();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Send email OTP for registration
router.post('/send-otp', async (req, res) => {
  try {
    const email = (req.body?.email || '').trim().toLowerCase();
    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: 'Valid email is required' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    const result = await sendEmailOtp({ email, ip: req.ip });
    if (!result?.otp_id) {
      return res.status(502).json({ message: 'Failed to initiate OTP verification' });
    }

    const otpToken = jwt.sign(
      { otpId: result.otp_id, email, purpose: 'register-otp' },
      process.env.JWT_SECRET || 'devsecret',
      { expiresIn: '15m' }
    );

    res.json({
      otpToken,
      status: result.status || 'sent',
      expiresAt: result.expires_at,
      message: 'Verification code sent to your email'
    });
  } catch (error) {
    console.error('Send OTP error:', error);
    const status = error.status && error.status >= 400 && error.status < 500 ? error.status : 500;
    res.status(status).json({ message: error.message || 'Failed to send verification code' });
  }
});

// Register a new user (requires verified email OTP)
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone, address, serviceDetails, otpToken, otpCode } = req.body || {};
    const normalizedEmail = (email || '').trim().toLowerCase();
    
    // Validation
    if (!name || !normalizedEmail || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }
    if (!EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Valid email is required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }
    if (!otpToken || !otpCode) {
      return res.status(400).json({ message: 'Email verification code is required' });
    }

    let otpPayload;
    try {
      otpPayload = jwt.verify(otpToken, process.env.JWT_SECRET || 'devsecret');
    } catch {
      return res.status(400).json({ message: 'Verification session expired. Please request a new code.' });
    }

    if (otpPayload.purpose !== 'register-otp' || otpPayload.email !== normalizedEmail || !otpPayload.otpId) {
      return res.status(400).json({ message: 'Verification token does not match this email.' });
    }

    const verification = await verifyEmailOtp({ otpId: otpPayload.otpId, code: otpCode });
    if (!verification.valid) {
      const msg = verification.triesLeft !== undefined
        ? `Invalid verification code (${verification.triesLeft} tries left)`
        : (verification.message || 'Invalid or expired verification code');
      return res.status(400).json({ message: msg, triesLeft: verification.triesLeft });
    }
    
    // Check if user already exists
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }
    
    // Create user with password
    const userData = { name, email: normalizedEmail, emailVerified: true, phone, address, serviceDetails };
    const user = await User.createWithPassword(userData, password);

    // Also add to members list (best effort)
    try {
      const role = (serviceDetails && serviceDetails.rank) || 'Member';
      await Member.create({ name, role, bio: address });
    } catch (err) {
      console.warn('Could not create member entry for user', email, err);
    }
    
    // Generate JWT token
    const token = jwt.sign(
      { id: user._id, email: user.email, userType: 'user' },
      process.env.JWT_SECRET || 'devsecret',
      { expiresIn: '7d' }
    );
    
    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        membershipStatus: user.membershipStatus,
        serviceDetails: user.serviceDetails
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
});

// User login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password required' });
    }
    
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    const isValidPassword = await user.verifyPassword(password);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    const token = jwt.sign(
      { id: user._id, email: user.email, userType: 'user' },
      process.env.JWT_SECRET || 'devsecret',
      { expiresIn: '7d' }
    );
    
    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        membershipStatus: user.membershipStatus,
        serviceDetails: user.serviceDetails
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
});

// Get current authenticated user profile
router.get('/me', requireUserAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      address: user.address,
      membershipStatus: user.membershipStatus,
      dateOfBirth: user.dateOfBirth,
      serviceDetails: user.serviceDetails
    });
  } catch (error) {
    console.error('Fetch profile error:', error);
    res.status(500).json({ message: 'Server error fetching profile' });
  }
});

export default router;