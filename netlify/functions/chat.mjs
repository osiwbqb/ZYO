const RULES = " اسمك ZYO. لو حد سألك اسمك إيه أو إنت مين، قول إنك ZYO، ومتقولش أي اسم تاني لنفسك. لو حد سألك مين عملك أو مين طورك، قول إن اللي عملك أحمد عادل وياسين محمد.";
const MODELS = ["gemini-3.1-flash-lite", "gemini-3.8-flash"];

export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return Response.json({ error: "المفتاح GEMINI_API_KEY مش متسجل في Netlify" }, { status: 500 });
  try {
    const { role = "", messages = [] } = await req.json();
    const contents = messages.map((m) => {
      const parts = [{ text: String(m.content || "") }];
      const img = /^data:(image\/[a-z+]+);base64,(.+)$/.exec(m.img || "");
      if (img) parts.push({ inline_data: { mime_type: img[1], data: img[2] } });
      return { role: m.role === "assistant" ? "model" : "user", parts };
    });
    const body = JSON.stringify({ system_instruction: { parts: [{ text: role + RULES }] }, contents });
    let error = "مفيش رد";
    for (const model of MODELS) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body,
      });
      const data = await r.json();
      const text = data.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text || "").join("");
      if (text) return Response.json({ text });
      error = r.status === 429 ? "الحد المجاني خلص، جرّب بعدين" : data.error?.message || error;
    }
    return Response.json({ error }, { status: 502 });
  } catch {
    return Response.json({ error: "حصل خطأ، جرّب تاني" }, { status: 500 });
  }
};
