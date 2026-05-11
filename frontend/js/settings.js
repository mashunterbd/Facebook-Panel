export function initSettings() {
  const settingsBtn = document.getElementById('settingsBtn');
  const settingsModal = document.getElementById('settingsModal');
  const settingsClose = document.getElementById('settingsClose');
  const webhookInput = document.getElementById('webhookUrlInput');
  const saveBtn = document.getElementById('saveWebhookBtn');

  // Load saved
  webhookInput.value = localStorage.getItem('webhookUrl') || '';

  settingsBtn.addEventListener('click', () => {
    settingsModal.classList.add('active');
  });

  settingsClose.addEventListener('click', () => {
    settingsModal.classList.remove('active');
  });

  settingsModal.addEventListener('click', (e) => {
    if (e.target === settingsModal) settingsModal.classList.remove('active');
  });

  saveBtn.addEventListener('click', () => {
    const url = webhookInput.value.trim();
    if (url && !isValidUrl(url)) {
      alert('Please enter a valid URL (http:// or https://)');
      return;
    }
    localStorage.setItem('webhookUrl', url);
    settingsModal.classList.remove('active');
    showToast('Webhook URL saved!');
  });
}

function isValidUrl(str) {
  try {
    const u = new URL(str);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch { return false; }
}

function showToast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2500);
}

export function getWebhookUrl() {
  return localStorage.getItem('webhookUrl') || '';
}
