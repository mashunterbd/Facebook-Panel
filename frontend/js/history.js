let historyData = [];
let selectedIds = new Set();

export async function initHistory() {
  document.getElementById('historyTab')?.addEventListener('click', showHistory);
  document.getElementById('uploadTab')?.addEventListener('click', showUpload);
  document.getElementById('selectAllHistory')?.addEventListener('change', toggleSelectAll);
  document.getElementById('deleteSelectedBtn')?.addEventListener('click', deleteSelected);
  await loadHistory();
}

function showHistory() {
  document.getElementById('historyTab').classList.add('active');
  document.getElementById('uploadTab').classList.remove('active');
  document.getElementById('uploadView').classList.add('hidden');
  document.getElementById('historyView').classList.remove('hidden');
  loadHistory();
}

function showUpload() {
  document.getElementById('uploadTab').classList.add('active');
  document.getElementById('historyTab').classList.remove('active');
  document.getElementById('historyView').classList.add('hidden');
  document.getElementById('uploadView').classList.remove('hidden');
}

export async function loadHistory() {
  try {
    const res = await fetch('/api/history');
    historyData = await res.json();
    renderHistory();
  } catch (err) {
    console.error('Failed to load history:', err);
  }
}

function renderHistory() {
  const list = document.getElementById('historyList');
  const empty = document.getElementById('historyEmpty');
  const bulkBar = document.getElementById('bulkBar');
  selectedIds.clear();

  if (!historyData.length) {
    list.innerHTML = '';
    empty.classList.remove('hidden');
    bulkBar.classList.add('hidden');
    return;
  }

  empty.classList.add('hidden');
  bulkBar.classList.remove('hidden');
  document.getElementById('selectAllHistory').checked = false;

  list.innerHTML = historyData.map(item => `
    <div class="history-item" data-id="${item.id}">
      <label class="history-check">
        <input type="checkbox" class="history-cb" data-id="${item.id}">
      </label>
      <div class="history-info">
        <div class="history-filename">${escapeHtml(item.videoFileName || 'Untitled video')}</div>
        <div class="history-meta">
          ${item.thumbnailFileName ? `<span>🖼 ${escapeHtml(item.thumbnailFileName)}</span>` : ''}
          <span>${item.postType === 'schedule' ? '📅 Scheduled' : '⚡ Published'}</span>
          <span>${formatDate(item.createdAt)}</span>
        </div>
        ${item.caption ? `<div class="history-caption">${escapeHtml(item.caption.slice(0, 80))}${item.caption.length > 80 ? '...' : ''}</div>` : ''}
      </div>
      <button class="btn btn-danger btn-sm history-delete-btn" data-id="${item.id}">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
      </button>
    </div>
  `).join('');

  // Bind checkboxes
  list.querySelectorAll('.history-cb').forEach(cb => {
    cb.addEventListener('change', () => {
      if (cb.checked) selectedIds.add(cb.dataset.id);
      else selectedIds.delete(cb.dataset.id);
      updateBulkCount();
    });
  });

  // Bind delete buttons
  list.querySelectorAll('.history-delete-btn').forEach(btn => {
    btn.addEventListener('click', () => deleteSingle(btn.dataset.id));
  });
}

function toggleSelectAll(e) {
  const checked = e.target.checked;
  document.querySelectorAll('.history-cb').forEach(cb => {
    cb.checked = checked;
    if (checked) selectedIds.add(cb.dataset.id);
    else selectedIds.delete(cb.dataset.id);
  });
  updateBulkCount();
}

function updateBulkCount() {
  const btn = document.getElementById('deleteSelectedBtn');
  btn.textContent = `Delete Selected (${selectedIds.size})`;
  btn.disabled = selectedIds.size === 0;
}

async function deleteSingle(id) {
  if (!confirm('Delete this upload and its files from storage?')) return;
  try {
    await fetch(`/api/history/${id}`, { method: 'DELETE' });
    await loadHistory();
  } catch (err) {
    alert('Delete failed: ' + err.message);
  }
}

async function deleteSelected() {
  if (selectedIds.size === 0) return;
  if (!confirm(`Delete ${selectedIds.size} upload(s) and their files from storage?`)) return;
  try {
    await fetch('/api/history/delete-bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: [...selectedIds] })
    });
    await loadHistory();
  } catch (err) {
    alert('Bulk delete failed: ' + err.message);
  }
}

export async function addToHistory(record) {
  try {
    await fetch('/api/history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record)
    });
  } catch (err) {
    console.error('Failed to save history:', err);
  }
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
