const { Telegraf, Markup } = require('telegraf');
const axios = require("axios");

const OWNER_ID = 7696715531;

const tokens = [
  "70f103f72a16d72976bf5c06d2305fbe33a2f02051e4d320bd5c8a6d6f869ad6"
];

let currentTokenIndex = 0;
const cooldown = new Map();
const COOLDOWN_MS = 180000;

// ===============================
// FUNCTION REACT API
// ===============================
async function reactToPost(postUrl, emojis) {
  let attempts = 0;

  while (attempts < tokens.length) {
    const apiKey = tokens[currentTokenIndex];

    try {
      await axios({
        method: 'POST',
        url: `https://foreign-marna-sithaunarathnapromax-9a005c2e.koyeb.app/api/channel/react-to-post?apiKey=${apiKey}`,
        headers: { 'content-type': 'application/json' },
        data: { post_link: postUrl, reacts: emojis }
      });

      return { success: true };

    } catch (e) {
      const msg = e.response?.data?.message || "";

      if (e.response?.status === 402 || msg.includes("limit")) {
        currentTokenIndex = (currentTokenIndex + 1) % tokens.length;
        attempts++;
        continue;
      }

      return { success: false };
    }
  }

  return { success: false };
}


// ===============================
// MUST JOIN CHECKER
// ===============================
const CHANNELS = ["@All_Testi_By_Ganz", "@poucrt1detiknjir", "@ubotganz", "@aboutlelek", "@NandoOficial"];

async function mustJoin(ctx, next) {
  const userId = ctx.from.id;

  if (userId === OWNER_ID) return next();

  try {
    for (let ch of CHANNELS) {
      let member;

      try {
        member = await ctx.telegram.getChatMember(ch, userId);
      } catch (err) {
        return ctx.reply(
          `⚠️ Bot tidak punya akses untuk cek channel:\n${ch}\n\nPastikan bot admin di channel tersebut.`
        );
      }

      if (!member || member.status === "left" || member.status === "kicked") {
        return ctx.reply(
          "⚠️ Kamu belum join semua channel!\n\n" +
          "👉 Wajib join dulu sebelum bisa memakai fitur react.",
          Markup.inlineKeyboard([
            [Markup.button.url("📌 Join Channel 1", "https://t.me/All_Testi_By_Ganz")],
            [Markup.button.url("📌 Join Channel 2", "https://t.me/poucrt1detiknjir")],
            [Markup.button.url("📌 Join Room Public 3", "https://t.me/ubotganz")],
            [Markup.button.url("📌 Join Channel 4", "https://t.me/aboutlelek")],
            [Markup.button.url("📌 Join Channel 5", "https://t.me/NandoOficial")],
            [Markup.button.callback("✔️ Sudah Join", "CHECK_JOIN")]
          ])
        );
      }
    }
  } catch (e) {
    return ctx.reply("❌ Bot tidak bisa mengecek keanggotaan channel!");
  }

  return next();
}


// ===============================
// BOT START
// ===============================
const bot = new Telegraf("7917175183:AAGAZiHkVIrQP6_v11cbjvKox18F7CnTWR4");

bot.start(async ctx => {
  return ctx.reply(
    "👋 Selamat datang di *Bot React WhatsApp Channel!*\n\n" +
    "⬡ Author : @Ganzz_Alwayss 😶‍🌫️\n\n" +
    "Silakan pilih menu yang tersedia di bawah.",
    {
      parse_mode: "Markdown",
      ...Markup.inlineKeyboard([
        [Markup.button.callback("⚡ Mulai Kirim React", "OPEN_REACT_MENU")],
        [Markup.button.url("📌 Channel Info", "https://t.me/All_Testi_By_Ganz")]
      ])
    }
  );
});


// ===============================
// MENU REACT
// ===============================
bot.action("OPEN_REACT_MENU", mustJoin, async ctx => {
  await ctx.answerCbQuery();

  return ctx.reply(
    "Untuk menggunakan /react kamu wajib join semua channel:",
    Markup.inlineKeyboard([
      [Markup.button.url("📌 Join Channel 1", "https://t.me/All_Testi_By_Ganz")],
      [Markup.button.url("📌 Join Channel 2", "https://t.me/poucrt1detiknjir")],
      [Markup.button.url("📌 Join Room Public 3", "https://t.me/ubotganz")],
      [Markup.button.url("📌 Join Channel 4", "https://t.me/aboutlelek")],
      [Markup.button.url("📌 Join Channel 5", "https://t.me/NandoOficial")],
      [Markup.button.callback("✔️ Sudah Join", "CHECK_JOIN")]
    ])
  );
});

bot.action("CHECK_JOIN", async ctx => {
  await ctx.answerCbQuery();
  return ctx.reply("Silakan gunakan perintah:\n\n/react <link> 😈🔥🤍🤩");
});


// ===============================
// COMMAND REACT
// ===============================
bot.command("react", mustJoin, async ctx => {
  const userId = ctx.from.id;
  const now = Date.now();
  const isOwner = userId === OWNER_ID;

  if (!isOwner) {
    if (cooldown.has(userId)) {
      const exp = cooldown.get(userId);
      if (now < exp) {
        const sec = Math.ceil((exp - now) / 1000);
        return ctx.reply("Tunggu " + sec + " detik sebelum react lagi.");
      }
    }
  }

  const args = ctx.message.text.split(" ").slice(1);
  if (args.length < 2)
    return ctx.reply("Example:\n/react <post link> 🤩😈🫡👻");

  const link = args[0];
  const emojis = [...args.slice(1).join("")];

  const regex = /^https:\/\/whatsapp\.com\/channel\/[A-Za-z0-9-_]+\/[0-9]+$/;

  if (!regex.test(link)) {
    return ctx.reply(
      "Format link salah!\n\nContoh:\n/react https://whatsapp.com/channel/0029Vai2z6I2kNFonTn6qR3a/4219 🔥💥🤍🤩"
    );
  }

  if (!isOwner) cooldown.set(userId, now + COOLDOWN_MS);

  await ctx.reply("Mengirim react...");

  const r = await reactToPost(link, emojis);

  // =============================
  // HASIL + PM OWNER
  // =============================
  if (r.success) {
    ctx.reply("React sukses dikirim!");

    const user = ctx.from;

    const notif =
      `📩 *React Baru Masuk!*\n\n` +
      `👤 User: ${user.first_name || "NoName"} (${user.id})\n` +
      (user.username ? `🌐 Username: @${user.username}\n` : "") +
      `\n` +
      `🔗 Link: ${link}\n` +
      `🎭 React: ${emojis.join("")}`;

    bot.telegram.sendMessage(OWNER_ID, notif, { parse_mode: "Markdown" });

  } else {
    ctx.reply("Gagal: semua token limit atau error.");
  }
});

bot.command("play", async (ctx) => {
  try {
    const text = ctx.message.text.split(" ").slice(1).join(" ");
    if (!text) return ctx.reply("❌ Contoh: /play mangu");

    const progressMsg = await ctx.reply("🔎 Sedang mencari lagu...\n\n0%  ▱▱▱▱▱");
    const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    const progressSteps = [
      { percent: "20%", bar: "▰▱▱▱▱" },
      { percent: "40%", bar: "▰▰▱▱▱" },
      { percent: "60%", bar: "▰▰▰▱▱" },
      { percent: "80%", bar: "▰▰▰▰▱" },
      { percent: "100%", bar: "▰▰▰▰▰" },
    ];

    for (const step of progressSteps) {
      await delay(500);
      await ctx.telegram.editMessageText(
        ctx.chat.id,
        progressMsg.message_id,
        undefined,
        `🔎 Sedang mencari lagu...\n\n${step.percent}  ${step.bar}`
      );
    }

    const res = await fetch(`https://svnnk-api.vercel.app/download/play?apikey=savant15&query=${encodeURIComponent(text)}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    
    const data = await res.json();

    if (!data?.status || !data.result?.download) { // ⬅️ DIBALIK JADI ! (NOT)
      return ctx.reply("❌ Gagal mengambil data dari API.");
    }
      
    const title = data.result.title || "-";
    const audioUrl = data.result.download;
    const author = data.result.author || "-";
    const thumb = data.result.thumbnail;
    const duration = data.result.duration;

    await ctx.replyWithAudio(
      { url: audioUrl },
      {
        title: title,
        performer: author,
        caption: `🎶 *${title}*\n📀 Author: ${author}\n⏱️ Duration: ${duration}`,
        parse_mode: "Markdown",
        thumbnail: { url: thumb },
      }
    );

    await ctx.telegram.deleteMessage(ctx.chat.id, progressMsg.message_id);
    
  } catch (err) {
    console.error("Error play:", err);
    ctx.reply("⚠️ Terjadi kesalahan");
  }
});

// ===============================
bot.launch();