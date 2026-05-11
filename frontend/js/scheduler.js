export function initScheduler() {
  const nowBtn = document.getElementById('postTypeNow');
  const schedBtn = document.getElementById('postTypeSchedule');
  const schedSection = document.getElementById('scheduleSection');
  const dateInput = document.getElementById('schedDate');
  const hourInput = document.getElementById('schedHour');
  const minInput = document.getElementById('schedMinute');
  const ampmInput = document.getElementById('schedAmPm');

  // Set defaults
  setDefaultDateTime(dateInput, hourInput, minInput, ampmInput);

  // Set min/max date
  const today = new Date();
  dateInput.min = formatDateLocal(today);
  const maxDate = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
  dateInput.max = formatDateLocal(maxDate);

  nowBtn.addEventListener('click', () => {
    nowBtn.classList.add('active');
    schedBtn.classList.remove('active');
    schedSection.classList.add('hidden');
  });

  schedBtn.addEventListener('click', () => {
    schedBtn.classList.add('active');
    nowBtn.classList.remove('active');
    schedSection.classList.remove('hidden');
  });
}

function setDefaultDateTime(dateInput, hourInput, minInput, ampmInput) {
  const now = new Date();
  now.setMinutes(now.getMinutes() + 10);

  dateInput.value = formatDateLocal(now);

  let h = now.getHours();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  hourInput.value = h.toString().padStart(2, '0');
  minInput.value = now.getMinutes().toString().padStart(2, '0');
  ampmInput.value = ampm;
}

function formatDateLocal(d) {
  const y = d.getFullYear();
  const m = (d.getMonth() + 1).toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getPostType() {
  return document.getElementById('postTypeSchedule').classList.contains('active') ? 'schedule' : 'now';
}

export function getScheduledTime() {
  const date = document.getElementById('schedDate').value;
  let hour = parseInt(document.getElementById('schedHour').value);
  const min = document.getElementById('schedMinute').value;
  const ampm = document.getElementById('schedAmPm').value;

  if (ampm === 'PM' && hour !== 12) hour += 12;
  if (ampm === 'AM' && hour === 12) hour = 0;

  const dt = new Date(`${date}T${hour.toString().padStart(2, '0')}:${min}:00`);
  return dt.toISOString();
}

export function validateScheduleTime() {
  if (getPostType() !== 'schedule') return { valid: true };

  const scheduled = new Date(getScheduledTime());
  const now = new Date();
  const min = new Date(now.getTime() + 10 * 60 * 1000);
  const max = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  if (scheduled < min) return { valid: false, error: 'Schedule must be at least 10 minutes from now.' };
  if (scheduled > max) return { valid: false, error: 'Schedule must be within 30 days.' };
  return { valid: true };
}
