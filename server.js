import express from "express";
import multer from "multer";
import fs from "fs";
import OpenAI from "openai";

const app = express();
const upload = multer({ dest: "uploads/" });

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.post("/whisper", upload.single("audio"), async (req, res) => {
  try {
    const result = await openai.audio.transcriptions.create({
      file: fs.createReadStream(req.file.path),
      model: "whisper-1",
      language: "en"
    });

    fs.unlinkSync(req.file.path);

    res.json({ text: result.text });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Whisper failed" });
  }
});

app.get("/", (req, res) => {
  res.send("Whisper server running");
});

app.listen(3000, () => console.log("Server running on port 3000"));
