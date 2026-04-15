import { neon } from '@neondatabase/serverless';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

async function getDb() {
  const sql = neon('postgresql://neondb_owner:npg_QcDnCB90NlFa@ep-autumn-art-acfc5y7g-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require');
  await sql`
    CREATE TABLE IF NOT EXISTS visitors (
      id         SERIAL PRIMARY KEY,
      nome       TEXT NOT NULL,
      telefone   TEXT NOT NULL,
      origem     TEXT NOT NULL,
      data       TEXT,
      hora       TEXT,
      usuario    TEXT DEFAULT 'Admin',
      boas_vindas TEXT DEFAULT 'pendente',
      d1         TEXT DEFAULT 'pendente',
      d3         TEXT DEFAULT 'pendente',
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `;
  return sql;
}

export default async function handler(req, res) {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    return res.status(200).set(CORS).end();
  }
  Object.entries(CORS).forEach(([k, v]) => res.setHeader(k, v));

  try {
    const sql = await getDb();

    // GET /api/visitors — lista todos
    if (req.method === 'GET') {
      const rows = await sql`
        SELECT * FROM visitors ORDER BY created_at DESC
      `;
      return res.json(rows);
    }

    // POST /api/visitors — cadastrar
    if (req.method === 'POST') {
      const { nome, telefone, origem, data, hora, usuario = 'Admin' } = req.body;
      if (!nome || !telefone || !origem) {
        return res.status(400).json({ error: 'nome, telefone e origem são obrigatórios' });
      }
      const [row] = await sql`
        INSERT INTO visitors (nome, telefone, origem, data, hora, usuario, boas_vindas)
        VALUES (${nome}, ${telefone}, ${origem}, ${data}, ${hora}, ${usuario}, 'enviado')
        RETURNING *
      `;
      return res.status(201).json(row);
    }

    // PATCH /api/visitors — atualizar status
    if (req.method === 'PATCH') {
      const { id, field, value } = req.body;
      const allowed = ['boas_vindas', 'd1', 'd3'];
      if (!allowed.includes(field)) {
        return res.status(400).json({ error: 'Campo não permitido' });
      }
      // Neon não aceita column dinâmico — branching explícito
      let row;
      if (field === 'boas_vindas') {
        [row] = await sql`UPDATE visitors SET boas_vindas=${value} WHERE id=${id} RETURNING *`;
      } else if (field === 'd1') {
        [row] = await sql`UPDATE visitors SET d1=${value} WHERE id=${id} RETURNING *`;
      } else {
        [row] = await sql`UPDATE visitors SET d3=${value} WHERE id=${id} RETURNING *`;
      }
      return res.json(row);
    }

    // DELETE /api/visitors?id=123
    if (req.method === 'DELETE') {
      const { id } = req.query;
      if (!id) return res.status(400).json({ error: 'id obrigatório' });
      await sql`DELETE FROM visitors WHERE id = ${id}`;
      return res.json({ ok: true });
    }

    return res.status(405).json({ error: 'Método não suportado' });

  } catch (err) {
    console.error('[visitors]', err);
    return res.status(500).json({ error: err.message });
  }
}