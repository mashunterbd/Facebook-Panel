export function initPreview() {
  // Thumbnail zoom modal
  const thumbImg = document.getElementById('thumbPreviewImg');
  const zoomModal = document.getElementById('thumbZoomModal');
  const zoomImg = document.getElementById('thumbZoomImg');
  const zoomClose = document.getElementById('thumbZoomClose');

  thumbImg?.addEventListener('click', () => {
    zoomImg.src = thumbImg.src;
    zoomModal.classList.add('active');
  });

  zoomClose?.addEventListener('click', () => zoomModal.classList.remove('active'));
  zoomModal?.addEventListener('click', (e) => {
    if (e.target === zoomModal) zoomModal.classList.remove('active');
  });
}
