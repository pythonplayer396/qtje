
const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const staffActions = require("../schema/staffActions");
const ticketSetup = require("../schema/ticketSchema");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("staff_history")
    .setDescription("View a staff member's point and warning history")
    .addUserOption((option) =>
      option
        .setName("staff")
        .setDescription("Staff member to check history for")
        .setRequired(true)
    ),

  run: async ({ interaction }) => {
    try {
      const guildId = interaction.guild.id;
      const entry = await ticketSetup.findOne({ guildId });

      if (!entry) {
        return interaction.reply({
          content: "❌ Ticket setup not found. Please run `/ticketsetup` first.",
          flags: 1 << 6,
        });
      }

      const member = await interaction.guild.members.fetch(interaction.user.id);
      if (!member.roles.cache.has(entry.highStaffRole)) {
        return interaction.reply({
          content: "❌ You don't have permission to use this command.",
          flags: 1 << 6,
        });
      }

      const targetStaff = interaction.options.getUser("staff");
      const staffActionRecord = await staffActions.findOne({
        staffId: targetStaff.id,
        guildId
      });

      if (!staffActionRecord) {
        return interaction.reply({
          content: `❌ No history found for <@${targetStaff.id}>`,
          flags: 1 << 6,
        });
      }

      const embed = new EmbedBuilder()
        .setTitle(`📊 Staff History: ${targetStaff.username}`)
        .setColor(0x3498db)
        .setTimestamp();

      // Points Earned Summary
      const totalEarned = staffActionRecord.pointsEarned.reduce((sum, entry) => sum + entry.amount, 0);
      const recentEarned = staffActionRecord.pointsEarned.slice(-5).map(entry => 
        `+${entry.amount} - ${entry.reason} (${new Date(entry.timestamp).toLocaleDateString()})`
      ).join('\n') || 'None';

      // Points Removed Summary
      const totalRemoved = staffActionRecord.pointsRemoved.reduce((sum, entry) => sum + entry.amount, 0);
      const recentRemoved = staffActionRecord.pointsRemoved.slice(-5).map(entry => 
        `-${entry.amount} - ${entry.reason} (${new Date(entry.timestamp).toLocaleDateString()})`
      ).join('\n') || 'None';

      // Warnings Summary
      const recentWarnings = staffActionRecord.warnings.slice(-5).map(entry => 
        `⚠️ ${entry.reason} by <@${entry.givenBy}> (${new Date(entry.timestamp).toLocaleDateString()})`
      ).join('\n') || 'None';

      embed.addFields(
        { name: "📈 Total Points Earned", value: totalEarned.toString(), inline: true },
        { name: "📉 Total Points Removed", value: totalRemoved.toString(), inline: true },
        { name: "⚠️ Current Warnings", value: staffActionRecord.totalWarnings.toString(), inline: true },
        { name: "Recent Points Earned", value: recentEarned.substring(0, 1024) },
        { name: "Recent Points Removed", value: recentRemoved.substring(0, 1024) },
        { name: "Recent Warnings", value: recentWarnings.substring(0, 1024) }
      );

      await interaction.reply({ embeds: [embed], flags: 1 << 6 });

    } catch (error) {
      console.error("Error in staff_history command:", error);
      return interaction.reply({
        content: "❌ An error occurred while fetching staff history.",
        flags: 1 << 6,
      });
    }
  },
};
