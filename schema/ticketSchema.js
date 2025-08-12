const { Schema, model } = require("mongoose");

const ticketSetupSchema = new Schema({
  guildId: { type: String, required: true },
  highStaffRole: { type: String, required: true },
  staffRole: { type: String, required: true },
  transcriptChannelId: { type: String, required: true },
  slayerCarryC: { type: String, required: true },
  dungeonCarryC: { type: String, required: true },
});

module.exports = model("TicketSetup", ticketSetupSchema);