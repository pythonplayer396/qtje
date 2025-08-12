const mongoose = require('mongoose');

const staffActionsSchema = new mongoose.Schema({
  staffId: { type: String, required: true },
  userId: { type: String, required: true }, // Add user ID for permissions
  actions: [{
    type: { type: String, enum: ['points_added', 'points_removed', 'warning'], required: true },
    amount: { type: Number, default: 0 },
    reason: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now },
    issuedBy: { type: String, required: true },
    metadata: { type: Object, default: {} } // Additional JSON data
  }]
});

module.exports = mongoose.model('StaffActions', staffActionsSchema);