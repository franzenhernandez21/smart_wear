const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const Staff = require('./models/Staff');

const app = express();
app.use(cors());
app.use(express.json());

// Connect MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB Connected!'))
  .catch(err => console.log('❌ MongoDB Error:', err));

// ── LOG SCHEMA ──
const logSchema = new mongoose.Schema({
  empID:     String,
  name:      String,
  role:      String,
  initials:  String,
  color:     String,
  wbId:      String,
  zone:      String,
  ppeStatus: String,
  timestamp: { type: Date, default: Date.now }
});
const Log = mongoose.model('Log', logSchema);

// ── STAFF ROUTES ──
app.get('/api/staff', async (req, res) => {
  try {
    const staff = await Staff.find();
    res.json(staff);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/staff', async (req, res) => {
  try {
    const staff = new Staff(req.body);
    await staff.save();
    res.json({ success: true, data: staff });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/staff/:empID', async (req, res) => {
  try {
    const staff = await Staff.findOneAndUpdate(
      { empID: req.params.empID },
      req.body,
      { new: true }
    );
    res.json({ success: true, data: staff });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/staff/:empID', async (req, res) => {
  try {
    await Staff.findOneAndDelete({ empID: req.params.empID });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── RFID ROUTES ──
let latestRFID = null;

app.post('/api/rfid/latest', (req, res) => {
  latestRFID = req.body.uid;
  console.log('📡 RFID Scanned:', latestRFID);
  res.json({ success: true });
});

app.get('/api/rfid/latest', (req, res) => {
  res.json({ uid: latestRFID });
  latestRFID = null;
});

// ── GET STAFF BY UID ──
app.get('/api/staff/uid/:uid', async (req, res) => {
  try {
    const rawUID = req.params.uid.toUpperCase().replace(/\s/g, '');
    const allStaff = await Staff.find();
    const match = allStaff.find(s =>
      (s.wbId || '').toUpperCase().replace(/\s/g, '') === rawUID
    );
    if (!match) return res.json({ found: false });
    res.json({ found: true, data: match });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── TAP ROUTE — update lastSeen + ppeStatus + save log ──
app.post('/api/staff/tap/:uid', async (req, res) => {
  try {
    const { ppeStatus } = req.body;
    const rawUID = req.params.uid.toUpperCase().replace(/\s/g, '');
    const allStaff = await Staff.find();
    const found = allStaff.find(s =>
      (s.wbId || '').toUpperCase().replace(/\s/g, '') === rawUID
    );
    if (!found) return res.json({ found: false });

    const staff = await Staff.findOneAndUpdate(
      { empID: found.empID },
      {
        lastSeen: new Date(),
        onlineStatus: 'Online',
        lastPPEStatus: ppeStatus
      },
      { new: true }
    );

    // ── Save to logs ──
    await Log.create({
      empID:     found.empID,
      name:      found.name,
      role:      found.role,
      initials:  found.initials,
      color:     found.color,
      wbId:      found.wbId,
      zone:      found.zones && found.zones[0] ? found.zones[0] : 'Main Kitchen Entrance',
      ppeStatus: ppeStatus,
      timestamp: new Date()
    });

    console.log(`📋 Log saved: ${found.name} — ${ppeStatus}`);
    res.json({ found: true, data: staff });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── GET LOGS ──
app.get('/api/logs', async (req, res) => {
  try {
    const logs = await Log.find().sort({ timestamp: -1 }).limit(50);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── AUTO-OFFLINE after 8 hours ──
setInterval(async () => {
  try {
    const eightHoursAgo = new Date(Date.now() - 8 * 60 * 60 * 1000);
    await Staff.updateMany(
      { lastSeen: { $lt: eightHoursAgo }, onlineStatus: 'Online' },
      { onlineStatus: 'Offline' }
    );
  } catch (err) {
    console.error('Auto-offline error:', err);
  }
}, 60000);

// ── START SERVER ──
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});

// ── HANDWASH SCHEMA ──
const handwashSchema = new mongoose.Schema({
  uid:       String,
  name:      String,
  role:      String,
  initials:  String,
  color:     String,
  duration:  Number,
  timestamp: { type: Date, default: Date.now }
});
const Handwash = mongoose.model('Handwash', handwashSchema);

// ── POST HANDWASH LOG (from ESP32 SmartSink bridge) ──
app.post('/api/handwash', async (req, res) => {
  try {
    const { uid, duration } = req.body;
    const rawUID = (uid || '').toUpperCase().replace(/\s/g, '');

    const allStaff = await Staff.find();
    const found = allStaff.find(s =>
      (s.wbId || '').toUpperCase().replace(/\s/g, '') === rawUID
    );

    const entry = await Handwash.create({
      uid:       uid,
      name:      found ? found.name : 'Unknown',
      role:      found ? found.role : '',
      initials:  found ? found.initials : '??',
      color:     found ? found.color : 'av-indigo',
      duration:  duration,
      timestamp: new Date()
    });

    console.log(`💧 Handwash logged: ${entry.name} — ${duration}ms`);
    res.json({ success: true, data: entry });
  } catch (err) {
    console.error('Handwash POST error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ── GET HANDWASH LOGS ──
app.get('/api/handwash', async (req, res) => {
  try {
    const logs = await Handwash.find().sort({ timestamp: -1 }).limit(100);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});