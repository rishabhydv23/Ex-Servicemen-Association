import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import Notification from '../models/Notification.js';
import { asyncHandler, escapeRegex } from '../utils/asyncHandler.js';

const router = Router();

// Public: list with search
router.get('/', asyncHandler(async (req, res) => {
  const { q } = req.query;
  const safeQ = q ? escapeRegex(q) : null;
  const filter = safeQ
    ? { $or: [{ title: { $regex: safeQ, $options: 'i' } }, { message: { $regex: safeQ, $options: 'i' } }] }
    : {};
  const items = await Notification.find(filter).sort({ createdAt: -1 });
  res.json(items);
}));

// Admin: create
router.post('/', requireAuth, asyncHandler(async (req, res) => {
  const { title, message, date } = req.body || {};
  if (!title || !message) return res.status(400).json({ message: 'Title and message required' });
  const item = await Notification.create({ title, message, date: date ? new Date(date) : new Date() });
  res.json(item);
}));

// Admin: update
router.put('/:id', requireAuth, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { title, message, date } = req.body || {};
  const updated = await Notification.findByIdAndUpdate(
    id,
    { title, message, date },
    { new: true }
  );
  if (!updated) return res.status(404).json({ message: 'Not found' });
  res.json(updated);
}));

// Admin: delete
router.delete('/:id', requireAuth, asyncHandler(async (req, res) => {
  const { id } = req.params;
  await Notification.findByIdAndDelete(id);
  res.json({ success: true });
}));

export default router;


