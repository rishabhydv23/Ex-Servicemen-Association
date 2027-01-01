import { Router } from 'express';
import Member from '../models/Member.js';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { upload } from '../utils/storage.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get('/', asyncHandler(async (_req, res) => {
  const items = await Member.find({}).sort({ priority: 1, createdAt: 1 });
  res.json(items);
}));

// Admin: list user registrations for verification and approval
router.get('/registrations', requireAuth, asyncHandler(async (req, res) => {
  const { status } = req.query;
  const allowedStatuses = ['pending', 'active', 'inactive', 'rejected'];
  const filter = status && allowedStatuses.includes(String(status))
    ? { membershipStatus: String(status) }
    : {};

  const users = await User.find(filter)
    .select('-passwordHash')
    .sort({ createdAt: -1 });
  res.json(users);
}));

// Admin: approve a registered user and add them to Additional Members
router.post('/registrations/:userId/approve', requireAuth, asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.userId);
  if (!user) return res.status(404).json({ message: 'User registration not found' });

  let member = user.memberId ? await Member.findById(user.memberId) : null;
  if (!member) {
    const rank = user.serviceDetails?.rank?.trim();
    const branch = user.serviceDetails?.branch?.trim();
    const defaultRole = rank || (branch ? `${branch} Veteran` : 'Member');

    member = await Member.create({
      name: user.name,
      role: req.body?.role?.trim() || defaultRole,
      bio: req.body?.bio !== undefined ? req.body.bio : user.address,
      mobile: user.phone,
    });
  }

  user.membershipStatus = 'active';
  user.memberId = member._id;
  await user.save();

  const safeUser = user.toObject();
  delete safeUser.passwordHash;
  res.json({ user: safeUser, member });
}));

// Admin: reject a registered user (removes linked Additional Member entry if present)
router.post('/registrations/:userId/reject', requireAuth, asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.userId);
  if (!user) return res.status(404).json({ message: 'User registration not found' });

  if (user.memberId) {
    await Member.findByIdAndDelete(user.memberId);
    user.memberId = undefined;
  }

  user.membershipStatus = 'rejected';
  await user.save();

  const safeUser = user.toObject();
  delete safeUser.passwordHash;
  res.json({ user: safeUser });
}));

router.post('/', requireAuth, upload.single('photo'), asyncHandler(async (req, res) => {
  const { name, role, bio, mobile, priority } = req.body || {};
  if (!name || !role) return res.status(400).json({ message: 'Name and role required' });
  const base = `${req.protocol}://${req.get('host')}`;
  const photoUrl = req.file ? `${base}/uploads/${req.file.filename}` : undefined;
  const created = await Member.create({ name, role, bio, mobile, priority: Number(priority) || 0, photoUrl });
  res.json(created);
}));

router.put('/:id', requireAuth, upload.single('photo'), asyncHandler(async (req, res) => {
  const { name, role, bio, mobile, priority } = req.body || {};
  const base = `${req.protocol}://${req.get('host')}`;
  const updates = { name, role, bio, mobile, priority: Number(priority) || 0 };
  if (req.file) updates.photoUrl = `${base}/uploads/${req.file.filename}`;
  const updated = await Member.findByIdAndUpdate(req.params.id, updates, { new: true });
  if (!updated) return res.status(404).json({ message: 'Not found' });
  res.json(updated);
}));

router.delete('/:id', requireAuth, asyncHandler(async (req, res) => {
  await Member.findByIdAndDelete(req.params.id);
  await User.updateMany({ memberId: req.params.id }, { $unset: { memberId: 1 } });
  res.json({ success: true });
}));

export default router;
