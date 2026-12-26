// GAME RECARGAS — consulta segura del catálogo Central One.
// Solo permite GET. No crea pedidos ni utiliza saldo.
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, error: 'method_not_allowed' });
  }

  const apiKey = process.env.CENTRAL_ONE_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      ok: false,
      error: 'missing_server_configuration',
      message: 'Falta configurar CENTRAL_ONE_API_KEY en Vercel.'
    });
  }

  try {
    const upstream = await fetch('https://portal.centraloneglobal.com/api/v1/catalog?lang=es', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json'
      }
    });

    const raw = await upstream.text();
    let data;
    try {
      data = raw ? JSON.parse(raw) : {};
    } catch {
      data = { message: 'Central One devolvió una respuesta no JSON.' };
    }

    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=30');
    return res.status(upstream.status).json({
      ok: upstream.ok,
      source: 'central_one',
      data
    });
  } catch (error) {
    return res.status(502).json({
      ok: false,
      error: 'central_one_unreachable',
      message: 'No se pudo conectar con Central One. Inténtalo de nuevo.'
    });
  }
}
