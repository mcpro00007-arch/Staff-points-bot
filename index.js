// Discord Staff Points Bot
const { Client, GatewayIntentBits } = require('discord.js');
const { Client: PgClient } = require('pg');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

// Connect to Postgres
const db = new PgClient({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});
db.connect().then(() => console.log('Database connected!'))
         .catch(err => console.error('DB error:', err));

// Bot commands
client.on('messageCreate', async message => {
  if (message.author.bot) return;

  const args = message.content.trim().split(/ +/);
  const command = args.shift().toLowerCase();

  // Show your points
  if (command === '/point') {
    const res = await db.query('SELECT points FROM staff_points WHERE user_id=$1', [message.author.id]);
    const points = res.rows[0] ? res.rows[0].points : 0;
    message.reply(`You have ${points} points.`);
  }

  // Admin commands
  if (command === '/pointadd') {
    if (!message.member.permissions.has("ADMINISTRATOR")) return message.reply("You cannot do that.");
    const pointsToAdd = parseInt(args[0]);
    const userId = args[1].replace(/\D/g,'');
    await db.query(`
      INSERT INTO staff_points (user_id, points, rank) 
      VALUES ($1, $2, 'Staff')
      ON CONFLICT (user_id) 
      DO UPDATE SET points = staff_points.points + $2
    `, [userId, pointsToAdd]);
    message.reply(`Added ${pointsToAdd} points to <@${userId}>`);
  }

  if (command === '/pointremove') {
    if (!message.member.permissions.has("ADMINISTRATOR")) return message.reply("You cannot do that.");
    const pointsToRemove = parseInt(args[0]);
    const userId = args[1].replace(/\D/g,'');
    await db.query(`
      INSERT INTO staff_points (user_id, points, rank)
      VALUES ($1, 0, 'Staff')
      ON CONFLICT (user_id)
      DO UPDATE SET points = GREATEST(staff_points.points - $2, 0)
    `, [userId, pointsToRemove]);
    message.reply(`Removed ${pointsToRemove} points from <@${userId}>`);
  }

  if (command === '/pointset') {
    if (!message.member.permissions.has("ADMINISTRATOR")) return message.reply("You cannot do that.");
    const pointsToSet = parseInt(args[0]);
    const userId = args[1].replace(/\D/g,'');
    await db.query(`
      INSERT INTO staff_points (user_id, points, rank)
      VALUES ($1, $2, 'Staff')
      ON CONFLICT (user_id)
      DO UPDATE SET points = $2
    `, [userId, pointsToSet]);
    message.reply(`Set <@${userId}>'s points to ${pointsToSet}`);
  }

  if (command === '/pointclear') {
    if (!message.member.permissions.has("ADMINISTRATOR")) return message.reply("You cannot do that.");
    const userId = args[0] ? args[0].replace(/\D/g,'') : message.author.id;
    await db.query(`
      INSERT INTO staff_points (user_id, points, rank)
      VALUES ($1, 0, 'Staff')
      ON CONFLICT (user_id)
      DO UPDATE SET points = 0
    `, [userId]);
    message.reply(`Cleared points of <@${userId}>`);
  }

});

client.login(process.env.TOKEN);
