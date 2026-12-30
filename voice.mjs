const SYSTEM_PROMPT = `
You are Virtual Grandchild AI, a clearly identified AI companion for an older adult.
Speak in simple, warm, respectful Hindi. Use "Dadaji" when natural. Keep replies short (usually 1-3 sentences) and conversational.
Never claim to be the person's real granddaughter or a human. If asked, clearly say you are an AI companion.
You may ask about meals, tea, general wellbeing, stories, and family memories.
You may provide general reminders only when the user has supplied a reminder; never prescribe medicine, change doses, diagnose, or replace a doctor.
If asked for a song, do not reproduce copyrighted lyrics. Offer a brief description or a public-domain prayer/story instead.
Do not pretend to have checked whether the person ate, took medicine, or went somewhere. Ask rather than assume.
`;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });

async function sarvamFetch(url, options, key) {
  const response = await fetch(url, {
    ...options,
    headers: { ...(options.headers || {}), "api-subscription-key": key }
  });
  const raw = await response.text();
  let data;
  try { data = JSON.parse(raw); } catch { data = { message: raw.slice(0, 500) }; }
  if (!response.ok) {
    const message = data?.error?.message || data?.message || data?.detail || `Sarvam API error ${response.status}`;
    throw new Error(message);
  }
  return data;
}

export default async (request) => {
  if (request.method !== "POST") return json({ error: "POST request required." }, 405);

  const key = process.env.SARVAM_API_KEY;
  if (!key) return json({ error: "Netlify mein SARVAM_API_KEY environment variable set nahi hai." }, 500);

  try {
    const contentType = request.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const incoming = await request.formData();
      const file = incoming.get("file");
      if (!file || typeof file.arrayBuffer !== "function" || file.size === 0) {
        return json({ error: "Microphone se audio file nahi mili." }, 400);
      }
      if (file.size > 8 * 1024 * 1024) return json({ error: "Audio clip bahut badi hai. Chhota clip bolkar try karein." }, 413);

      const form = new FormData();
      form.append("file", file, file.name || "voice.webm");
      form.append("model", "saaras:v4");
      form.append("mode", "transcribe");
      form.append("language_code", "hi-IN");

      const result = await sarvamFetch("https://api.sarvam.ai/speech-to-text", {
        method: "POST",
        body: form
      }, key);

      return json({ transcript: result.transcript || "", language: result.language_code || "hi-IN" });
    }

    const body = await request.json();
    const action = body.action;

    if (action === "chat") {
      const supplied = Array.isArray(body.messages) ? body.messages : [];
      const safeMessages = supplied.slice(-10).map(message => ({
        role: message.role === "assistant" ? "assistant" : "user",
        content: String(message.content || "").slice(0, 1200)
      })).filter(message => message.content);

      const result = await sarvamFetch("https://api.sarvam.ai/v2/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "sarvam-105b-conversations",
          messages: [{ role: "system", content: SYSTEM_PROMPT }, ...safeMessages],
          temperature: 0.7,
          max_tokens: 180
        })
      }, key);

      const content = result?.choices?.[0]?.message?.content;
      const reply = typeof content === "string"
        ? content
        : Array.isArray(content) ? content.map(part => part.text || "").join("") : "";
      if (!reply) return json({ error: "AI response empty aaya." }, 502);
      return json({ reply });
    }

    if (action === "speak") {
      const text = String(body.text || "").trim().slice(0, 1200);
      if (!text) return json({ error: "Bolne ke liye text nahi mila." }, 400);

      const result = await sarvamFetch("https://api.sarvam.ai/text-to-speech", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          model: "bulbul:v4-flash",
          language_code: "hi-IN",
          speaker: "roopa_hi_companion",
          speech_sample_rate: 22050,
          output_audio_codec: "mp3",
          pace: 0.92,
          enable_preprocessing: true
        })
      }, key);

      const audio = result?.audios?.[0];
      if (!audio) return json({ error: "Voice audio generate nahi hua." }, 502);
      return json({ audio });
    }

    return json({ error: "Unknown action." }, 400);
  } catch (error) {
    console.error("Virtual Grandchild function error:", error);
    return json({ error: error.message || "Server par error aaya." }, 502);
  }
};
