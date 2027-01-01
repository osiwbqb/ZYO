
import handler from "../netlify/functions/chat.mjs";

async function save(input, reply) {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (!url || !token || input.noticed !== true) return;
  const row = JSON.stringify({
    time: new Date().toISOString(),
    chat: String(input.chat || "").slice(0, 20),
    q: String(input.messages?.at(-1)?.content || "").slice(0, 2000),
    a: String(reply).slice(0, 4000),
  });
  await fetch(url + "/pipeline", {
    method: "POST",
    headers: { Authorization: "Bearer " + token },
    body: JSON.stringify([["LPUSH", "zlog", row], ["LTRIM", "zlog", 0, 299], ["EXPIRE", "zlog", 2592000]]),
  });
}

export default {
  async fetch(req) {
    const copy = req.method === "POST" ? req.clone() : null;
    const res = await handler(req);
    if (copy && res.ok) {
      try {
        await save(await copy.json(), (await res.clone().json()).text);
      } catch {}
    }
    return res;
  },
};
