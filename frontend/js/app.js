import { initUploader, getVideoFile, getThumbnailFile, uploadVideoToR2, uploadThumbnailToR2, resetAll } from './uploader.js';
import { initPreview } from './preview.js';
import { initScheduler, getPostType, getScheduledTime, validateScheduleTime } from './scheduler.js';
import { initSettings, getWebhookUrl } from './settings.js';
import { initHistory, addToHistory } from './history.js';

document.addEventListener('DOMContentLoaded', () => {
  initUploader();
  initPreview();
  initScheduler();
  initSettings();
  initHistory();

  document.getElementById('publishBtn').addEventListener('click', handlePublish);
  document.getElementById('newUploadBtn').addEventListener('click', handleNewUpload);
});

async function handlePublish() {
  const publishBtn = document.getElementById('publishBtn');
  const progressWrap = document.getElementById('publishProgressWrap');
  const progressBar = document.getElementById('publishProgress');
  const progressText = document.getElementById('publishProgressText');

  const webhookUrl = getWebhookUrl();
  if (!webhookUrl) { alert('Please configure your Webhook URL in Settings first.'); return; }
  if (!getVideoFile()) { alert('Please select a video first.'); return; }

  const schedCheck = validateScheduleTime();
  if (!schedCheck.valid) { alert(schedCheck.error); return; }

  publishBtn.disabled = true;
  publishBtn.textContent = 'Uploading...';
  if (progressWrap) progressWrap.classList.remove('hidden');

  try {
    // Upload video
    if (progressText) progressText.textContent = 'Uploading video...';
    const videoData = await uploadVideoToR2((pct) => {
      if (progressBar) progressBar.style.width = pct + '%';
      if (progressText) progressText.textContent = `Uploading video... ${pct}%`;
    });

    // Upload thumbnail
    let thumbData = null;
    if (getThumbnailFile()) {
      if (progressText) progressText.textContent = 'Uploading thumbnail...';
      if (progressBar) progressBar.style.width = '0%';
      thumbData = await uploadThumbnailToR2((pct) => {
        if (progressBar) progressBar.style.width = pct + '%';
        if (progressText) progressText.textContent = `Uploading thumbnail... ${pct}%`;
      });
    }

    // Send to webhook
    if (progressText) progressText.textContent = 'Publishing...';
    if (progressBar) { progressBar.style.width = '100%'; progressBar.classList.add('complete'); }

    const payload = {
      caption: document.getElementById('captionInput').value.trim(),
      videoUrl: videoData.url,
      postType: getPostType(),
      webhookUrl,
    };
    if (thumbData) payload.thumbnailUrl = thumbData.url;
    if (payload.postType === 'schedule') payload.scheduledTime = getScheduledTime();

    const res = await fetch('/api/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();

    if (res.ok && data.success) {
      // Save to history
      await addToHistory({
        videoFileName: getVideoFile().name,
        thumbnailFileName: getThumbnailFile()?.name || '',
        caption: payload.caption,
        videoUrl: videoData.url,
        thumbnailUrl: thumbData?.url || '',
        videoKey: videoData.key,
        thumbnailKey: thumbData?.key || '',
        postType: payload.postType,
        scheduledTime: payload.scheduledTime || null,
      });
      document.getElementById('successOverlay').classList.add('active');
    } else {
      alert('Publish failed: ' + (data.error || 'Unknown error'));
    }
  } catch (err) {
    alert('Error: ' + err.message);
  } finally {
    publishBtn.disabled = false;
    publishBtn.textContent = 'Publish';
    if (progressWrap) progressWrap.classList.add('hidden');
    if (progressBar) { progressBar.style.width = '0%'; progressBar.classList.remove('complete'); }
  }
}

function handleNewUpload() {
  document.getElementById('successOverlay').classList.remove('active');
  document.getElementById('captionInput').value = '';
  document.getElementById('charCount').textContent = '0';
  document.getElementById('postTypeNow').click();
  resetAll();
}
