const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("points")
    .setDescription("Display the carry point system"),

  run: async ({ interaction }) => {
    // Special user with all permissions
      const SPECIAL_USER_ID = "1238914120179515402";

      if (!member.roles.cache.has(staffRoleId) && interaction.user.id !== SPECIAL_USER_ID) {
        return interaction.reply({
          content: "❌ You don't have permission to use this command.",
          flags: 1 << 6,
        });
      }

    const pointsEmbed = new EmbedBuilder()
      .setTitle("🏆 Carry Points System")
      .setDescription("This chart shows points awarded for successful slayer carries. Points are based on slayer type and tier. Only completed and manager-approved carries are eligible.\n\n**Normal or failed runs do not earn any points.**")
      .addFields(
        {
          name: "**Classic Slayers**",
          value: "**Revenant Horror**\n```\nTier │ Points\n─────┼────────\n T2  │   2    \n T3  │   4    \n T4  │   5    \n T5  │   7    \n```\n**Tarantula Broodfast**\n```\nTier │ Points\n─────┼────────\n T2  │   2    \n T3  │   4    \n T4  │   5    \n```\n**Sven Packmaster**\n```\nTier │ Points\n─────┼────────\n T2  │   3    \n T3  │   5    \n T4  │   6    \n```",
          inline: false
        },
        {
          name: "**Advanced Slayers**",
          value: "**Voidgloom Seraph**\n```\nTier │ Points\n─────┼────────\n T1  │   4    \n T2  │   6    \n T3  │   8    \n T4  │  12    \n```\n**Inferno Demonlord**\n```\nTier │ Points\n─────┼────────\n T1  │   6    \n T2  │  10    \n T3  │  16    \n T4  │  20    \n```\n**Riftstalker Bloodfiend**\n```\nTier │ Points\n─────┼────────\n T1  │   3    \n T2  │   6    \n T3  │   9    \n T4  │  12    \n```",
          inline: false
        },
        {
          name: "**Dungeons**",
          value: "**Normal Floors (F1-F7)**\n```\nFloor │ S Grade │ S+ Grade\n──────┼─────────┼──────────\n F1   │    2    │     3    \n F2   │    3    │     4    \n F3   │    4    │     5    \n F4   │    5    │     6    \n F5   │    6    │     8    \n F6   │    8    │    10    \n F7   │   10    │    14    \n```\n**Master Mode (M1-M7)**\n```\nFloor │ S Grade │ S+ Grade\n──────┼─────────┼──────────\n M1   │    6    │     8    \n M2   │    7    │     9    \n M3   │    8    │    10    \n M4   │    9    │    12    \n M5   │   10    │    14    \n M6   │   14    │    18    \n M7   │   18    │    24    \n```",
          inline: false
        }
      )
      .setColor(0x00ff00)
      .setFooter({ text: "FxG Carry Service • Points System" })
      .setTimestamp();

    await interaction.reply({ embeds: [pointsEmbed] });
  },
};