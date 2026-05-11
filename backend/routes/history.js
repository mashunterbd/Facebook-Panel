const express = require('express');
const fs = require('fs');
const path = require('path');
const { deleteFile } = require('../services/r2');

const router = express.Router();
const HISTORY_FILE = path.join(__dirname, '..', 'data', 'history.json');

// Ensure data dir exists
function ensureDataDir() {
  const dir = path.dirname(HISTORY_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(HISTORY_FILE)) fs.writeFileSync(HISTORY_FILE, '[]');
}

function readHistory() {
  ensureDataDir();
  try { return JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8')); }
  catch { return []; }
}

function writeHistory(data) {
  ensureDataDir();
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(data, null, 2));
}

// GET /api/history
router.get('/', (req, res) => {
  res.json(readHistory());
});

// POST /api/history — add new record
router.post('/', express.json(), (req, res) => {
  const { videoFileName, thumbnailFileName, caption, videoUrl, thumbnailUrl, videoKey, thumbnailKey, postType, scheduledTime } = req.body;
  const record = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    videoFileName: videoFileName || '',
    thumbnailFileName: thumbnailFileName || '',
    caption: caption || '',
    videoUrl: videoUrl || '',
    thumbnailUrl: thumbnailUrl || '',
    videoKey: videoKey || '',
    thumbnailKey: thumbnailKey || '',
    postType: postType || 'now',
    scheduledTime: scheduledTime || null,
    createdAt: new Date().toISOString(),
    status: 'published'
  };
  const history = readHistory();
  history.unshift(record);
  writeHistory(history);
  res.json(record);
});

// DELETE /api/history/:id — delete single record + R2 files
router.delete('/:id', async (req, res) => {
  try {
    let history = readHistory();
    const item = history.find(h => h.id === req.params.id);
    if (!item) return res.status(404).json({ error: 'Not found' });

    // Delete from R2
    if (item.videoKey) await deleteFile(item.videoKey).catch(() => {});
    if (item.thumbnailKey) await deleteFile(item.thumbnailKey).catch(() => {});

    history = history.filter(h => h.id !== req.params.id);
    writeHistory(history);
    res.json({ success: true });
  } catch (err) {
    console.error('Delete history error:', err);
    res.status(500).json({ error: 'Delete failed' });
  }
});

// POST /api/history/delete-bulk — delete multiple records
router.post('/delete-bulk', express.json(), async (req, res) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids)) return res.status(400).json({ error: 'ids must be array' });

    let history = readHistory();
    const toDelete = history.filter(h => ids.includes(h.id));

    // Delete from R2
    for (const item of toDelete) {
      if (item.videoKey) await deleteFile(item.videoKey).catch(() => {});
      if (item.thumbnailKey) await deleteFile(item.thumbnailKey).catch(() => {});
    }

    history = history.filter(h => !ids.includes(h.id));
    writeHistory(history);
    res.json({ success: true, deleted: toDelete.length });
  } catch (err) {
    console.error('Bulk delete error:', err);
    res.status(500).json({ error: 'Bulk delete failed' });
  }
});

// Auto-cleanup: delete records older than 24 hours
async function cleanupOldRecords() {
  try {
    let history = readHistory();
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    const old = history.filter(h => new Date(h.createdAt).getTime() < cutoff);

    if (old.length === 0) return;

    for (const item of old) {
      if (item.videoKey) await deleteFile(item.videoKey).catch(() => {});
      if (item.thumbnailKey) await deleteFile(item.thumbnailKey).catch(() => {});
    }

    history = history.filter(h => new Date(h.createdAt).getTime() >= cutoff);
    writeHistory(history);
    console.log(`🧹 Auto-cleanup: removed ${old.length} old record(s)`);
  } catch (err) {
    console.error('Cleanup error:', err);
  }
}

// Run cleanup every hour
setInterval(cleanupOldRecords, 60 * 60 * 1000);
// Run once on startup
setTimeout(cleanupOldRecords, 5000);

module.exports = router;
