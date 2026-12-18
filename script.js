/* ─────────────────────────────────────────────
   INSA CHOPSTICK WORKSHOP — script.js
   - 현장 결제 (온라인 결제 없음): 1인당 20,000원
   - 예약 시 예약자명 / 전화번호 / 인원 등이 NOTIFY_EMAIL 로 전송됨 (FormSubmit 사용)
───────────────────────────────────────────── */

// ── CONFIG ────────────────────────────────
const PRICE_PER_PERSON = 20000;            // 1인당 20,000원 (현장 결제)
const CURRENCY_SYMBOL  = '₩';
const NOTIFY_EMAIL     = 'lkj1769@gmail.com';
const FORM_ENDPOINT    = 'https://formsubmit.co/ajax/' + NOTIFY_EMAIL;
// ───────────────────────────────────────────

// ── STATE ─────────────────────────────────
let guestCount = 1;
let formData = {};

// ── DOM READY ─────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initNav();
  initGuestCounter();
  updatePriceDisplay();
  setMinDate();
});

// ── NAV SCROLL & MOBILE MENU ──────────────
function initNav() {
  const nav        = document.getElementById('nav');
  const hamburger  = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobileMenu');

  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 40);
  });

  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('open');
    mobileMenu.classList.toggle('open');
  });
}

function closeMobileMenu() {
  document.getElementById('hamburger').classList.remove('open');
  document.getElementById('mobileMenu').classList.remove('open');
}

// ── MINIMUM DATE (today) ──────────────────
function setMinDate() {
  const d = new Date();
  const today = d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0');
  document.getElementById('sessionDate').min = today;
}

// ── GUEST COUNTER (1–20) ──────────────────
function initGuestCounter() {
  document.getElementById('guestMinus').addEventListener('click', () => {
    if (guestCount > 1) { guestCount--; updateGuests(); }
  });
  document.getElementById('guestPlus').addEventListener('click', () => {
    if (guestCount < 20) { guestCount++; updateGuests(); }
  });
}

function updateGuests() {
  document.getElementById('guestCount').textContent = guestCount;
  document.getElementById('guestInput').value = guestCount;
  updatePriceDisplay();
}

// ── PRICE ─────────────────────────────────
function updatePriceDisplay() {
  document.getElementById('priceTotal').textContent = formatPrice(PRICE_PER_PERSON * guestCount);
}

function formatPrice(amount) {
  return CURRENCY_SYMBOL + amount.toLocaleString('en-US');
}

// ── FORM STEP NAVIGATION ──────────────────
function goToStep(step) {
  if (step > 1 && !validateCurrentStep(step - 1)) return;

  document.querySelectorAll('.form-step').forEach(s => s.classList.remove('active'));
  document.getElementById('step' + step).classList.add('active');

  document.querySelectorAll('.step-dot').forEach((dot, i) => {
    dot.classList.remove('active', 'done');
    if (i + 1 === step)    dot.classList.add('active');
    else if (i + 1 < step) dot.classList.add('done');
  });

  if (step === 3) populateSummary();

  document.getElementById('booking').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ── VALIDATION ────────────────────────────
function validateCurrentStep(stepNum) {
  if (stepNum === 1) {
    const date = document.getElementById('sessionDate').value;
    const time = document.getElementById('sessionTime').value;
    if (!date) { alert('Please choose a date.'); return false; }
    if (!time) { alert('Please choose a time.'); return false; }
    formData.date   = date;
    formData.time   = time;
    formData.guests = guestCount;
  }

  if (stepNum === 2) {
    const firstName = document.getElementById('firstName').value.trim();
    const lastName  = document.getElementById('lastName').value.trim();
    const email     = document.getElementById('email').value.trim();
    const phone     = document.getElementById('phone').value.trim();

    if (!firstName) { alert('Please enter your first name.'); return false; }
    if (!lastName)  { alert('Please enter your last name.'); return false; }
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) { alert('Please enter a valid email address.'); return false; }
    if (phone.replace(/\D/g, '').length < 7) { alert('Please enter a valid phone number.'); return false; }

    formData.firstName = firstName;
    formData.lastName  = lastName;
    formData.email     = email;
    formData.phone     = phone;
    formData.notes     = document.getElementById('notes').value.trim();
  }

  return true;
}

// ── BOOKING SUMMARY (step 3) ──────────────
function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC'
  });
}

function formatTime(t) {
  const [h, m] = t.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour   = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return `${hour}:${String(m).padStart(2, '0')} ${suffix}`;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function populateSummary() {
  const total = PRICE_PER_PERSON * guestCount;

  document.getElementById('bookingSummary').innerHTML = `
    <div><strong>Name:</strong> ${escapeHtml(formData.firstName)} ${escapeHtml(formData.lastName)}</div>
    <div><strong>Phone:</strong> ${escapeHtml(formData.phone)}</div>
    <div><strong>Date:</strong> ${formatDate(formData.date)}</div>
    <div><strong>Time:</strong> ${formatTime(formData.time)}</div>
    <div><strong>Guests:</strong> ${formData.guests}</div>
    <div style="margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.08);">
      <strong>Total (pay on-site):</strong> <span style="color: #b8936a; font-size: 16px;">${formatPrice(total)}</span>
    </div>
  `;
}

// ── FORM SUBMIT → email to owner ──────────
document.getElementById('bookingForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  // Pressing Enter on step 1/2 must not submit the booking
  if (!document.getElementById('step3').classList.contains('active')) return;
  if (!validateCurrentStep(1) || !validateCurrentStep(2)) return;

  const submitBtn  = document.getElementById('submitBtn');
  const submitText = document.getElementById('submitText');
  const spinner    = document.getElementById('submitSpinner');
  const errorEl    = document.getElementById('submitError');

  submitBtn.disabled = true;
  submitText.classList.add('hidden');
  spinner.classList.remove('hidden');
  errorEl.textContent = '';

  const total = PRICE_PER_PERSON * formData.guests;
  const ref   = 'INSA-' + Math.random().toString(36).slice(2, 8).toUpperCase();
  const fullName = `${formData.firstName} ${formData.lastName}`;

  const payload = {
    _subject:  `New booking: ${fullName} / ${formData.guests} guest(s) / ${formData.date} ${formatTime(formData.time)}`,
    _template: 'table',
    _captcha:  'false',
    booking_id: ref,
    name:       fullName,
    phone:      formData.phone,
    guests:     formData.guests,
    date:       formData.date,
    time:       formatTime(formData.time),
    total_pay_on_site: formatPrice(total),
    email:      formData.email,
    notes:      formData.notes || '-'
  };

  try {
    const res = await fetch(FORM_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (!res.ok || !(data.success === true || data.success === 'true')) {
      throw new Error(data.message || 'Send failed');
    }

    showSuccess(ref, total);
  } catch (err) {
    console.error(err);
    errorEl.textContent = 'Sorry, we could not send your booking. Please try again, or email us at ' + NOTIFY_EMAIL + '.';
  } finally {
    submitBtn.disabled = false;
    submitText.classList.remove('hidden');
    spinner.classList.add('hidden');
  }
});

// ── SUCCESS STATE ─────────────────────────
function showSuccess(ref, total) {
  document.querySelectorAll('.form-step').forEach(s => s.classList.remove('active'));
  document.getElementById('step4').classList.add('active');
  document.querySelectorAll('.step-dot').forEach(d => { d.classList.remove('active'); d.classList.add('done'); });

  document.getElementById('successPay').innerHTML =
    `Please pay <strong>₩20,000 per person</strong> on-site.<br />Total due on-site: <strong>${formatPrice(total)}</strong>`;
  document.getElementById('bookingRef').textContent = 'Booking ID: ' + ref;
}

// ── RESET ─────────────────────────────────
function resetForm() {
  document.getElementById('bookingForm').reset();
  guestCount = 1;
  updateGuests();
  formData = {};
  document.getElementById('submitError').textContent = '';
  goToStep(1);
}
