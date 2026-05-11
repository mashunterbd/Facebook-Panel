import { formatFileSize, formatDuration, getAspectRatio } from './utils.js';

let videoFile = null;
let thumbnailFile = null;

export function initUploader() {
  setupDropZone('videoDropZone', 'videoFileInput', 'video', handleVideoSelected);
  setupDropZone('thumbDropZone', 'thumbFileInput', 'image', handleThumbSelected);

  document.getElementById('cancelVideoBtn')?.addEventListener('click', removeVideo);
  document.getElementById('cancelThumbBtn')?.addEventListener('click', removeThumbnail);
  document.getElementById('replaceVideoBtn')?.addEventListener('click', () => document.getElementById('videoFileInput').click());
  document.getElementById('replaceThumbBtn')?.addEventListener('click', () => document.getElementById('thumbFileInput').click());
}

function setupDropZone(zoneId, inputId, acceptType, handler) {
  const zone = document.getElementById(zoneId);
  const input = document.getElementById(inputId);

  zone.addEventListener('click', () => input.click());
  zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('dragover'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith(acceptType)) handler(file);
    else alert(`Please drop a valid ${acceptType} file.`);
  });
  input.addEventListener('change', (e) => { if (e.target.files[0]) handler(e.target.files[0]); });
}

function handleVideoSelected(file) {
  videoFile = file;

  // Show local preview only — NO upload
  const previewSection = document.getElementById('videoPreviewSection');
  const player = document.getElementById('videoPlayer');
  player.src = URL.createObjectURL(file);
  previewSection.classList.remove('hidden');
  document.getElementById('videoDropZone').classList.add('hidden');
  document.getElementById('videoActions').classList.remove('hidden');

  // Extract metadata from local file
  player.addEventListener('loadedmetadata', () => {
    const w = player.videoWidth;
    const h = player.videoHeight;
    const ratio = getAspectRatio(w, h);

    document.getElementById('metaFilename').textContent = file.name;
    document.getElementById('metaSize').textContent = formatFileSize(file.size);
    document.getElementById('metaRatio').textContent = ratio;
    document.getElementById('metaDuration').textContent = formatDuration(player.duration);
    document.getElementById('videoMetadata').classList.remove('hidden');

    const warning = document.getElementById('videoRatioWarning');
    if (ratio !== '1:1') warning.classList.remove('hidden');
    else warning.classList.add('hidden');
  }, { once: true });
}

function handleThumbSelected(file) {
  thumbnailFile = file;

  // Show local preview only — NO upload
  const previewSection = document.getElementById('thumbPreviewSection');
  const img = document.getElementById('thumbPreviewImg');
  img.src = URL.createObjectURL(file);
  previewSection.classList.remove('hidden');
  document.getElementById('thumbDropZone').classList.add('hidden');
  document.getElementById('thumbActions').classList.remove('hidden');

  img.addEventListener('load', () => {
    const ratio = getAspectRatio(img.naturalWidth, img.naturalHeight);
    const warning = document.getElementById('thumbRatioWarning');
    if (ratio !== '1:1') warning.classList.remove('hidden');
    else warning.classList.add('hidden');
  }, { once: true });
}

function removeVideo() {
  videoFile = null;
  document.getElementById('videoPreviewSection').classList.add('hidden');
  document.getElementById('videoDropZone').classList.remove('hidden');
  document.getElementById('videoActions').classList.add('hidden');
  document.getElementById('videoMetadata').classList.add('hidden');
  document.getElementById('videoRatioWarning').classList.add('hidden');
  document.getElementById('videoFileInput').value = '';
  const player = document.getElementById('videoPlayer');
  if (player.src) { URL.revokeObjectURL(player.src); player.src = ''; }
}

function removeThumbnail() {
  thumbnailFile = null;
  document.getElementById('thumbPreviewSection').classList.add('hidden');
  document.getElementById('thumbDropZone').classList.remove('hidden');
  document.getElementById('thumbActions').classList.add('hidden');
  document.getElementById('thumbRatioWarning').classList.add('hidden');
  document.getElementById('thumbFileInput').value = '';
  const img = document.getElementById('thumbPreviewImg');
  if (img.src) { URL.revokeObjectURL(img.src); img.src = ''; }
}

// Upload to R2 — called ONLY during publish
export function uploadVideoToR2(onProgress) {
  return uploadFileToR2(videoFile, '/api/upload/video', 'video', onProgress);
}

export function uploadThumbnailToR2(onProgress) {
  if (!thumbnailFile) return Promise.resolve(null);
  return uploadFileToR2(thumbnailFile, '/api/upload/thumbnail', 'thumbnail', onProgress);
}

function uploadFileToR2(file, endpoint, fieldName, onProgress) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append(fieldName, file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint);

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    });

    xhr.addEventListener('load', () => {
      if (xhr.status === 200) {
        resolve(JSON.parse(xhr.responseText));
      } else {
        try { reject(new Error(JSON.parse(xhr.responseText).error)); }
        catch { reject(new Error('Upload failed')); }
      }
    });

    xhr.addEventListener('error', () => reject(new Error('Network error')));
    xhr.send(formData);
  });
}

export function getVideoFile() { return videoFile; }
export function getThumbnailFile() { return thumbnailFile; }

export function resetAll() {
  removeVideo();
  removeThumbnail();
}
