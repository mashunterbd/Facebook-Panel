const express = require('express');
const { sendWebhook } = require('../services/webhook');
const { sanitize, validateWebhookUrl, validateSchedule } = require('../middleware/validate');

const router = express.Router();

// POST /api/publish
router.post('/', express.json(), async (req, res) => {
  try {
    const { caption, thumbnailUrl, videoUrl, postType, scheduledTime, webhookUrl } = req.body;

    // Validate required fields
    if (!videoUrl) return res.status(400).json({ error: 'Video URL is required' });
    if (!webhookUrl) return res.status(400).json({ error: 'Webhook URL is required' });

    // Validate webhook URL
    const urlCheck = validateWebhookUrl(webhookUrl);
    if (!urlCheck.valid) return res.status(400).json({ error: urlCheck.error });

    // Validate schedule if applicable
    if (postType === 'schedule') {
      if (!scheduledTime) return res.status(400).json({ error: 'Scheduled time is required' });
      const schedCheck = validateSchedule(scheduledTime);
      if (!schedCheck.valid) return res.status(400).json({ error: schedCheck.error });
    }

    // Build clean payload (no metadata per user request)
    const payload = {
      caption: sanitize(caption || ''),
      videoUrl,
      postType: postType || 'now',
    };

    if (thumbnailUrl) payload.thumbnailUrl = thumbnailUrl;
    if (postType === 'schedule') payload.scheduledTime = scheduledTime;

    // Send to webhook
    const result = await sendWebhook(webhookUrl, payload);
    res.json({ success: true, webhookStatus: result.status });
  } catch (err) {
    console.error('Publish error:', err);
    res.status(500).json({ error: 'Publish failed: ' + err.message });
  }
});

module.exports = router;
