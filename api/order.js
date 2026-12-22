const PACKAGES = {
  "110": { label: "110 diamantes", first: 7, offer: 7.8, final: 8 },
  "341": { label: "341 diamantes", first: 21.21, offer: 23.63, final: 24.24 },
  "572": { label: "572 diamantes", first: 34.74, offer: 38.72, final: 39.71 },
  "1166": { label: "1,166 diamantes", first: 66.55, offer: 74.15, final: 76.06 },
  "2398": { label: "2,398 diamantes", first: 131.58, offer: 146.62, final: 150.38 },
  "6160": { label: "6,160 diamantes", first: 334.95, offer: 373.23, final: 382.80 }
};
const send = (res, code, body) => res.status(code).setHeader("Cache-Control", "no-store").json(body);
module.exports = async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { message: "Método no permitido." });
  const secret = process.env.RECURRENTE_SECRET_KEY;
  if (!secret) return send(res, 503, { message: "Falta RECURRENTE_SECRET_KEY en este entorno de Vercel." });
  const body = req.body || {};
  const player = String(body.playerId || "").trim();
  const pkg = PACKAGES[String(body.packageId || "")];
  const tier = ["first", "offer", "final"].includes(body.priceTier) ? body.priceTier : "final";
  if (!/^\d{5,20}$/.test(player)) return send(res, 400, { message: "El ID debe contener entre 5 y 20 números." });
  if (!pkg) return send(res, 400, { message: "Paquete no válido." });
  if (! ["card", "payment_link"].includes(body.paymentMethod)) return send(res, 400, { message: "En esta prueba selecciona Tarjeta o Enlace de pago. Las transferencias aún no están conectadas." });
  if (body.region && body.region !== "LATAM") return send(res, 400, { message: "Región no válida." });
  const cents = Math.round(pkg[tier] * 100);
  if (cents < 500) return send(res, 400, { message: "El importe es menor al mínimo de Q5." });
  const idem = String(req.headers["idempotency-key"] || "");
  if (!/^[A-Za-z0-9._:-]{8,120}$/.test(idem)) return send(res, 400, { message: "Falta la clave de solicitud." });
  const host = process.env.VERCEL_URL ? "https://" + process.env.VERCEL_URL : (req.headers.origin || "").replace(/\/$/, "");
  const payload = { items: [{ name: "FUEGOff2 · " + pkg.label, amount_in_cents: cents, currency: "GTQ", quantity: 1 }], success_url: host + "/?recharge=return", cancel_url: host + "/?recharge=cancelled" };
  try {
    const r = await fetch("https://app.recurrente.com/api/checkouts", { method: "POST", headers: { "X-SECRET-KEY": secret, "Content-Type": "application/json", "Idempotency-Key": idem }, body: JSON.stringify(payload) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) return send(res, r.status, { message: data.error || data.message || "Recurrente no pudo crear el checkout." });
    if (!data.checkout_url) return send(res, 502, { message: "La respuesta de Recurrente no incluyó checkout_url." });
    return send(res, 201, { ok: true, checkoutUrl: data.checkout_url, message: "Checkout creado. Aún no se ha confirmado el pago ni se han enviado diamantes." });
  } catch (_) { return send(res, 502, { message: "No se pudo conectar con Recurrente." }); }
};
