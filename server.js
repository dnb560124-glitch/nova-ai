import express from "express";
import multer from "multer";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

dotenv.config();
const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 12 * 1024 * 1024 } });
const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

const apiKey = () => process.env.OPENAI_API_KEY;

app.get("/api/status", (_req, res) => {
  res.json({
    chat: Boolean(apiKey()),
    image: Boolean(apiKey()),
    video: Boolean(process.env.VIDEO_API_URL && process.env.VIDEO_API_KEY)
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    if (!apiKey()) return res.status(503).json({ error: "Add OPENAI_API_KEY to your .env file to enable chat." });
    const { messages = [] } = req.body;
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey()}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_CHAT_MODEL || "gpt-4.1-mini",
        input: messages.map(m => ({ role: m.role, content: [{ type: "input_text", text: String(m.content || "") }] }))
      })
    });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data.error?.message || "Chat provider error." });
    const answer = (data.output || []).flatMap(o => o.content || []).filter(c => c.type === "output_text").map(c => c.text).join("\n");
    res.json({ text: answer || "I couldn't produce a text response." });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post("/api/image", upload.single("image"), async (req, res) => {
  try {
    if (!apiKey()) return res.status(503).json({ error: "Add OPENAI_API_KEY to your .env file to enable image generation." });
    const prompt = String(req.body.prompt || "").trim();
    if (!prompt) return res.status(400).json({ error: "Please describe the image you want." });
    let endpoint = "https://api.openai.com/v1/images/generations";
    let body;
    let headers = { Authorization: `Bearer ${apiKey()}` };
    if (req.file) {
      endpoint = "https://api.openai.com/v1/images/edits";
      body = new FormData();
      body.append("model", process.env.OPENAI_IMAGE_MODEL || "gpt-image-1");
      body.append("prompt", prompt);
      body.append("image", new Blob([req.file.buffer], { type: req.file.mimetype }), req.file.originalname || "upload.png");
    } else {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify({ model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-1", prompt, size: "1024x1024" });
    }
    const response = await fetch(endpoint, { method: "POST", headers, body });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data.error?.message || "Image provider error." });
    const item = data.data?.[0];
    if (item?.b64_json) return res.json({ image: `data:image/png;base64,${item.b64_json}` });
    if (item?.url) return res.json({ image: item.url });
    res.status(502).json({ error: "The image provider returned no image." });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post("/api/video", async (req, res) => {
  if (!process.env.VIDEO_API_URL || !process.env.VIDEO_API_KEY) {
    return res.status(503).json({ error: "Video generation needs a video provider account and API credentials. Nova's Video Studio is ready for that connection, but no provider has been configured yet." });
  }
  try {
    const response = await fetch(process.env.VIDEO_API_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.VIDEO_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: String(req.body.prompt || "") })
    });
    const data = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: data.error?.message || data.message || "Video provider error." });
    res.json(data);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Nova AI running at http://localhost:${port}`));
