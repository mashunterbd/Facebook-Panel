const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm', 'video/avi'];
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_VIDEO_SIZE = 2 * 1024 * 1024 * 1024; // 2GB
const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB

function sanitize(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/[<>&"']/g, (c) => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function validateVideo(file) {
  if (!file) return { valid: false, error: 'No video file provided' };
  if (!ALLOWED_VIDEO_TYPES.includes(file.mimetype)) {
    return { valid: false, error: `Invalid video type: ${file.mimetype}. Allowed: mp4, mov, avi, webm` };
  }
  if (file.size > MAX_VIDEO_SIZE) {
    return { valid: false, error: `Video too large. Max: 2GB` };
  }
  return { valid: true };
}

function validateImage(file) {
  if (!file) return { valid: false, error: 'No image file provided' };
  if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
    return { valid: false, error: `Invalid image type: ${file.mimetype}. Allowed: jpg, png, webp` };
  }
  if (file.size > MAX_IMAGE_SIZE) {
    return { valid: false, error: `Image too large. Max: 10MB` };
  }
  return { valid: true };
}

function validateSchedule(scheduledTime) {
  const now = new Date();
  const scheduled = new Date(scheduledTime);
  if (isNaN(scheduled.getTime())) return { valid: false, error: 'Invalid date format' };
  const minTime = new Date(now.getTime() + 10 * 60 * 1000);
  if (scheduled < minTime) return { valid: false, error: 'Schedule must be at least 10 minutes from now' };
  const maxTime = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  if (scheduled > maxTime) return { valid: false, error: 'Schedule must be within 30 days' };
  return { valid: true };
}

function validateWebhookUrl(url) {
  try {
    const parsed = new URL(url);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') 
      ? { valid: true } 
      : { valid: false, error: 'URL must use http or https' };
  } catch {
    return { valid: false, error: 'Invalid URL format' };
  }
}

module.exports = { sanitize, validateVideo, validateImage, validateSchedule, validateWebhookUrl, ALLOWED_VIDEO_TYPES, ALLOWED_IMAGE_TYPES };
