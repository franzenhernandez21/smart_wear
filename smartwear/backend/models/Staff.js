const mongoose = require('mongoose');

const staffSchema = new mongoose.Schema({
  empID: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  contact: { type: String, default: '' },
  email: { type: String, default: '' },
  role: { type: String, default: 'Kitchen Staff' },
  shift: { type: String, default: '' },
  hireDate: { type: String, default: '' },
  zones: { type: [String], default: [] },
  days: { type: [String], default: [] },
  wbId: { type: String, default: '' },
  ppe: { type: [String], default: [] },
  wbStatus: { type: String, default: 'Not Bound' },
  status: { type: String, default: 'Active' },
  initials: { type: String, default: '' },
  color: { type: String, default: 'av-indigo' },
  lastSeen: { type: Date, default: null },
  onlineStatus: { type: String, default: 'Offline' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Staff', staffSchema);