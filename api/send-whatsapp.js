/**
 * Proxy para VAI WhatsApp API
 * Necessário porque Cloudflare bloqueia IPs da AWS (Vercel)
 * 
 * Se tiver proxy server disponível, defina:
 *   VAI_PROXY_URL=https://seu-proxy.com   (sem barra no final)
 * Caso contrário, chama direto (pode falhar por Cloudflare)
 */

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const VAI_TOKEN    = process.env.VAI_TOKEN    || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzY29wZSI6WyJjcmVhdGU6bWVzc2FnZXMiLCJjcmVhdGU6bWVkaWFzIiwicmVhZDp3aGF0c2FwcHMiLCJ1cGRhdGU6d2hhdHNhcHBzIl0sImNvbXBhbnlJZCI6ImJkMzFiOGYxLTdlYjUtNGVlYy04NzBiLWQ3M2QwZjIyMmU5MSIsImlhdCI6MTc3NTMxMzM3N30.xYgjkwXHOyEbt8shsxt1h0E0S77U_xD-89bfIKNzYSg';
const VAI_INSTANCE = process.env.VAI_INSTANCE || '1ebe01af-1b57-4a96-84e0-50f18defdde6';
const VAI_BASE     = process.env.VAI_PROXY_URL || 'https://backend-chat.vaidavenda.com.br';

function normalizePhone(raw) {
  // Remove tudo que não é dígito
  let digits = raw.replace(/\D/g, '');
  // Remove country code se já vier com 55
  if (digits.startsWith('55') && digits.length > 11) {
    digits = digits.slice(2);
  }
  // DDD 11-27: mantém 9º dígito → 11 dígitos
  // DDD 28+: remove 9º dígito → 10 dígitos  (regra padrão VAI)
  const ddd = parseInt(digits.slice(0, 2));
  if (digits.length === 11 && ddd > 27) {
    // remove o 9 extra (posição 2)
    digits = digits.slice(0, 2) + digits.slice(3);
  }
  return '55' + digits;
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).set(CORS).end();
  }
  Object.entries(CORS).forEach(([k, v]) => res.setHeader(k, v));

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'POST apenas' });
  }

  const { telefone, mensagem } = req.body;
  if (!telefone || !mensagem) {
    return res.status(400).json({ error: 'telefone e mensagem obrigatórios' });
  }

  const to = normalizePhone(telefone);

  try {
    const endpoint = `${VAI_BASE}/api/v1/messages`;
    const payload  = {
      whatsappId: VAI_INSTANCE,
      number:     to,
      text:       mensagem,
    };

    console.log('[send-whatsapp] POST', endpoint, JSON.stringify(payload));

    const vairesp = await fetch(endpoint, {
      method:  'POST',
      headers: {
        'Content-Type':  'application/json',
        'Authorization': `Bearer ${VAI_TOKEN}`,
      },
      body: JSON.stringify(payload),
    });

    const body = await vairesp.text();
    console.log('[send-whatsapp] status', vairesp.status, body);

    if (!vairesp.ok) {
      return res.status(vairesp.status).json({ error: body });
    }

    let json;
    try { json = JSON.parse(body); } catch { json = { raw: body }; }
    return res.json({ ok: true, to, ...json });

  } catch (err) {
    console.error('[send-whatsapp]', err);
    return res.status(500).json({ error: err.message });
  }
}