require("dotenv/config");
const { Client, GatewayIntentBits, ActivityType } = require("discord.js");
const { CommandHandler } = require("djs-commander");
const path = require("path");
const mongoose = require("mongoose");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent, // Remember to enable in Dev Portal!
    GatewayIntentBits.GuildMembers, // Add this if you need member data
  ],
});

// MongoDB Connection
async function connectToDatabase() {
  try {
    if (!process.env.MONGODB_URI) {
      process.env.MONGODB_URI =
        "mongodb+srv://rian3030:rian3030@cluster0.rl59syz.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0";
      console.error("❌ MONGODB_URI not found in environment variables!");
      console.error("❌ Using URI Instead!");
      // process.exit(1);
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ Connected to MongoDB successfully!");
  } catch (error) {
    console.error("❌ Failed to connect to MongoDB:", error);
    process.exit(1);
  }
}

// Initialize djs-commander for command + event handling
const commandHandler = new CommandHandler({
  client,
  commandsPath: path.join(__dirname, "commands"),
  eventsPath: path.join(__dirname, "events"), // Optional if you have events
});

// ================================  No Staff Ping LOGIC ==========================================
// client.on("messageCreate", async (message) => {
//   if (message.author.bot) return;

//   const staffRoleId = '1295341291994873886';
//   if (message.mentions.roles.has(staffRoleId)) {
//     if (!message.member.roles.cache.has(staffRoleId)) {
//       try {
//         await message.delete();

//         await message.author.send({
//           content: `You are not allowed to ping the staff role in **${message.guild.name}**.`,
//         });
//       } catch (err) {
//         console.error('Failed to delete message or send DM:', err);
//       }
//     }
//   }
// });

client.on("ready", () => {
  console.log("✅ Bot Online Successfully!");

  function updatePresence() {
    client.user.setActivity({
      name: `Carrying ${client.guilds.cache.reduce((acc, guild) => acc + guild.memberCount, 0)} Users`,
      type: ActivityType.Watching,
    });
  }

  updatePresence();
  setInterval(updatePresence, 60000); // Update every 60 seconds (adjust as needed)
});

// Error handling for the bot
client.on("error", (error) => {
  console.error("❌ Discord client error:", error);
});

process.on("unhandledRejection", (error) => {
  console.error("❌ Unhandled promise rejection:", error);
});

// Initialize bot
async function startBot() {
  try {
    console.log("🔄 Starting bot initialization...");
    await connectToDatabase();

    if (!process.env.TOKEN) {
      process.env.TOKEN =
        "MTM5MDk4MjMyNTgzNTEzNzA5NA.GyFRAe.rwQFuPovBD-rn4-iodn9qseJtFI06h_UkEgKTY";
      console.error("❌ TOKEN not found in environment variables!");
      console.error("❌ Using Token Instead!");
    }

    console.log("🔄 Attempting to login to Discord...");
    await client.login(process.env.TOKEN);
    console.log("✅ Discord login successful!");
  } catch (error) {
    console.error("❌ Failed to start bot:", error);
    console.error("❌ Error details:", error.message);
    process.exit(1);
  }
}

// Call the start function
startBot();
