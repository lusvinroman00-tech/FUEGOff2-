module.exports = async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ message: "Método no permitido." });
  const secret = process.env.RECURRENTE_SECRET_KEY;
  if (!secret) return res.status(503).json({ ok: false, message: "Falta RECURRENTE_SECRET_KEY en Vercel." });
  try {
    const r = await fetch("https://app.recurrente.com/api/test", { headers: { "X-SECRET-KEY": secret } });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) return res.status(r.status).json({ ok: false, message: data.error || data.message || "Recurrente rechazó la llave." });
    return res.status(200).json({ ok: true, environment: data.environment || "Verificado por Recurrente", message: "Conexión con Recurrente correcta." });
  } catch (_) { return res.status(502).json({ ok: false, message: "No se pudo contactar Recurrente." }); }
};
