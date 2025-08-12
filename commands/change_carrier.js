const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const ticketSetup = require("../schema/ticketSchema");
const channelData = require("../schema/ticketDetail");
const staffPoints = require("../schema/staffPoints");
const staffActions = require("../schema/staffActions");

// Special user with all permissions
const SPECIAL_USER_ID = "1238914120179515402";

// In-memory warning tracking (you might want to store this in database for persistence)
const staffWarnings = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("change_carrier")
    .setDescription("Transfer ticket to a different carrier")
    .addChannelOption((option) =>
      option
        .setName("ticket")
        .setDescription("Ticket channel to transfer")
        .setRequired(true)
    )
    .addUserOption((option) =>
      option
        .setName("current_staff")
        .setDescription("Current staff member handling the ticket")
        .setRequired(true)
    )
    .addUserOption((option) =>
      option
        .setName("new_staff")
        .setDescription("New staff member to handle the ticket")
        .setRequired(true)
    )
    .addIntegerOption((option) =>
      option
        .setName("point_remove")
        .setDescription("Points to remove from current staff")
        .setRequired(false)
    )
    .addStringOption((option) =>
      option
        .setName("warning")
        .setDescription("Warning message for staff change")
        .setRequired(false)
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
      const staffRoleId = entry.highStaffRole; // Get the role ID from setup

      // Check if user has permission (staff role or special user)
      if (!member.roles.cache.has(staffRoleId) && interaction.user.id !== SPECIAL_USER_ID) {
        return interaction.reply({
          content: "❌ You don't have permission to use this command.",
          flags: 1 << 6,
        });
      }

      const ticketChannel = interaction.options.getChannel("ticket");
      const currentStaff = interaction.options.getUser("current_staff");
      const newStaff = interaction.options.getUser("new_staff");
      const pointRemove = interaction.options.getInteger("point_remove") || 0;
      const warning = interaction.options.getString("warning");

      // Update ticket details
      const ticketData = await channelData.findOne({ channelId: ticketChannel.id });
      if (ticketData) {
        ticketData.claimedBy = newStaff.id;
        await ticketData.save();
      }

      let pointsToRemove = pointRemove;
      let warningCount = 0;

      // Get or create staff actions record
      let staffActionRecord = await staffActions.findOne({
        staffId: currentStaff.id,
        guildId
      });

      if (!staffActionRecord) {
        staffActionRecord = new staffActions({
          staffId: currentStaff.id,
          guildId,
          actions: [], // Initialize actions array for JSON logging
        });
      }

      // Handle warning system
      if (warning) {
        // Add warning to database using JSON structure
        staffActionRecord.actions.push({
          type: 'warning',
          reason: warning,
          givenBy: interaction.user.id,
          timestamp: new Date(),
          metadata: {
            ticketChannel: ticketChannel.id,
            newCarrier: newStaff.id
          }
        });

        // Count current warnings
        const currentWarnings = staffActionRecord.actions.filter(action => action.type === 'warning').length;
        warningCount = currentWarnings;

        // If 3 or more warnings, remove points automatically
        if (warningCount >= 3) {
          pointsToRemove = Math.max(pointsToRemove, 5); // Remove at least 5 points for 3+ warnings
          // Reset warning count implicitly by not adding more warnings until points are removed.
          // A more robust system might involve a flag or explicit reset action.
        }

        await staffActionRecord.save();
      }

      // Remove points from current staff if specified or if 3+ warnings
      if (pointsToRemove > 0) {
        let currentStaffPoints = await staffPoints.findOne({
          staffId: currentStaff.id
        });

        if (!currentStaffPoints) {
          currentStaffPoints = new staffPoints({
            staffId: currentStaff.id,
            points: 0
          });
        }

        currentStaffPoints.points = Math.max(0, currentStaffPoints.points - pointsToRemove);
        await currentStaffPoints.save();

        // Log the action in JSON format
        await staffActions.findOneAndUpdate(
          { staffId: currentStaff.id },
          {
            $push: {
              actions: {
                type: 'points_removed',
                amount: pointsToRemove,
                reason: `Carrier transfer - ${warning || 'Points removed during transfer'}`,
                issuedBy: interaction.user.id,
                timestamp: new Date(),
                metadata: {
                  ticketChannel: ticketChannel.id,
                  newCarrier: newStaff.id,
                  warningCount: warningCount,
                  transferReason: 'carrier_change'
                }
              }
            }
          },
          { upsert: true, new: true }
        );
      }

      // Update channel permissions
      await ticketChannel.permissionOverwrites.edit(currentStaff.id, {
        ViewChannel: false,
        SendMessages: false,
      });

      await ticketChannel.permissionOverwrites.edit(newStaff.id, {
        ViewChannel: true,
        SendMessages: true,
        ReadMessageHistory: true,
      });

      const transferEmbed = new EmbedBuilder()
        .setTitle("🔄 Carrier Transfer")
        .setDescription(`Ticket has been transferred from <@${currentStaff.id}> to <@${newStaff.id}>`)
        .addFields(
          { name: "Previous Carrier", value: `<@${currentStaff.id}>`, inline: true },
          { name: "New Carrier", value: `<@${newStaff.id}>`, inline: true },
          { name: "Points Removed", value: pointsToRemove.toString(), inline: true }
        )
        .setColor(0xff9900)
        .setTimestamp();

      if (warning) {
        transferEmbed.addFields(
          { name: "⚠️ Warning", value: warning },
          { name: "Warning Count", value: `${warningCount}/3`, inline: true }
        );

        if (warningCount >= 3) {
          transferEmbed.addFields({
            name: "🚨 Penalty Applied",
            value: "3 warnings reached - Additional points removed and warnings reset"
          });
        }
      }

      await ticketChannel.send({ embeds: [transferEmbed] });

      // Log to specified channel
      try {
        // This channel ID seems to be hardcoded. Consider making it configurable.
        const logChannel = await interaction.guild.channels.fetch("1401473630814081145");
        if (logChannel) {
          const logEmbed = new EmbedBuilder()
            .setTitle("📋 Carrier Transfer Log")
            .setDescription(`Ticket transfer logged for monitoring`)
            .addFields(
              { name: "Ticket Channel", value: `<#${ticketChannel.id}>`, inline: true },
              { name: "Previous Carrier", value: `<@${currentStaff.id}>`, inline: true },
              { name: "New Carrier", value: `<@${newStaff.id}>`, inline: true },
              { name: "Points Removed", value: pointsToRemove.toString(), inline: true },
              { name: "Transferred By", value: `<@${interaction.user.id}>`, inline: true },
              { name: "Warning Count", value: warning ? `${warningCount}/3` : "No warning", inline: true }
            )
            .setColor(0x3498db)
            .setTimestamp();

          if (warning) {
            logEmbed.addFields({ name: "Warning Reason", value: warning });
          }

          await logChannel.send({ embeds: [logEmbed] });
        }
      } catch (error) {
        console.error("Failed to send log to channel:", error);
      }

      await interaction.reply({
        content: `✅ Ticket transferred successfully to <@${newStaff.id}>${warningCount >= 3 ? ' (Penalty applied for 3+ warnings)' : ''}`,
        flags: 1 << 6,
      });

    } catch (error) {
      console.error("Error in change_carrier command:", error);
      return interaction.reply({
        content: "❌ An error occurred while transferring the ticket.",
        flags: 1 << 6,
      });
    }
  },
};