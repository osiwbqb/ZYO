const page = (body) => new Response(`<!doctype html><html dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;padding:12px"><h2>محادثات ZYO</h2><form method="post"><input type="password" name="pass" placeholder="كلمة السر"> <button>عرض</button></form>${body}`, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
const safe = (t) => String(t).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);

export default {
  async fetch(req) {
    if (req.method !== "POST") return page("");
    const pass = (await req.formData()).get("pass");
    if (!process.env.ADMIN_KEY || pass !== process.env.ADMIN_KEY) return page("<p>كلمة السر غلط</p>");
    const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
    if (!url || !token) return page("<p>قاعدة البيانات مش متوصلة</p>");
    const r = await fetch(url, { method: "POST", headers: { Authorization: "Bearer " + token }, body: JSON.stringify(["LRANGE", "zlog", 0, 99]) });
    const rows = (await r.json()).result || [];
    return page(rows.map((s) => {
      const m = JSON.parse(s);
      return `<hr><small>${safe(m.time)} | محادثة ${safe(m.chat)}</small><p><b>سؤال:</b> ${safe(m.q)}</p><p><b>رد:</b> ${safe(m.a)}</p>`;
    }).join("") || "<p>مفيش محادثات لسه</p>");
  },
};
