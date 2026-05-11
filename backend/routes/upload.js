const express = require('express');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const { uploadFile, deleteFile } = require('../services/r2');
const { validateVideo, validateImage } = require('../middleware/validate');

const router = express.Router();

// Multer config — memory storage, 2GB limit
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 * 1024 },
});

// POST /api/upload/video
router.post('/video', upload.single('video'), async (req, res) => {
  try {
    const validation = validateVideo(req.file);
    if (!validation.valid) return res.status(400).json({ error: validation.error });

    const ext = path.extname(req.file.originalname).toLowerCase() || '.mp4';
    const key = `videos/${Date.now()}-${uuidv4()}${ext}`;
    const url = await uploadFile(req.file.buffer, key, req.file.mimetype);

    res.json({ url, key });
  } catch (err) {
    console.error('Video upload error:', err);
    res.status(500).json({ error: 'Video upload failed' });
  }
});

// POST /api/upload/thumbnail
router.post('/thumbnail', upload.single('thumbnail'), async (req, res) => {
  try {
    const validation = validateImage(req.file);
    if (!validation.valid) return res.status(400).json({ error: validation.error });

    const ext = path.extname(req.file.originalname).toLowerCase() || '.jpg';
    const key = `thumbnails/${Date.now()}-${uuidv4()}${ext}`;
    const url = await uploadFile(req.file.buffer, key, req.file.mimetype);

    res.json({ url, key });
  } catch (err) {
    console.error('Thumbnail upload error:', err);
    res.status(500).json({ error: 'Thumbnail upload failed' });
  }
});

// DELETE /api/upload/delete
router.post('/delete', express.json(), async (req, res) => {
  try {
    const { key } = req.body;
    if (!key) return res.status(400).json({ error: 'Key is required' });
    await deleteFile(key);
    res.json({ success: true });
  } catch (err) {
    console.error('Delete error:', err);
    res.status(500).json({ error: 'Delete failed' });
  }
});

module.exports = router;
