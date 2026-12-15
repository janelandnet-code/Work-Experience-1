const path = require('path');
const express = require('express');
const { sendToSupport } = require('./support');

const app = express();
const PORT = process.env.PORT || 3000;
const MIN_FILL_TIME_MS = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, '..', 'public'), { extensions: ['html'] }));

// Spam checks. A real person never fills in the hidden "website" field and
// can't type a name, email and message in under 3 seconds. Both times are
// taken from the visitor's own clock, so a wrong clock can't block them.
function isSpam(body) {
  const honeypotFilled = (body.website || '').trim() !== '';
  const timeTaken = Number(body.submittedAt) - Number(body.loadedAt);
  const tooFast = Number.isNaN(timeTaken) || timeTaken < MIN_FILL_TIME_MS;
  return honeypotFilled || tooFast;
}

app.post('/contact', (req, res) => {
  // Drop spam quietly. Bots get the same success reply as everyone else,
  // so they move on instead of adapting.
  if (isSpam(req.body)) {
    console.log('[spam] Dropped a contact form submission');
    return res.json({ ok: true });
  }
  
  const name = (req.body.name || '').trim();
  const email = (req.body.email || '').trim();
  const message = (req.body.message || '').trim();

  if (!name || !email || !message) {
    return res.status(400).json({ ok: false, error: 'Please fill in your name, email and message.' });
  }

  sendToSupport({ name, email, message });
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Calico Media site running at http://localhost:${PORT}`);
});
