// server.js — servidor local para teste
// npm install express @neondatabase/serverless dotenv
// node server.js

import 'dotenv/config';
import express from 'express';
import { neon } from '@neondatabase/serverless';
import { createServer } from 'http';

const app = express();
app.use(express.json());
app.use(express.static('.'));  // serve index.html

// ─── DB ───────────────────────────────────────────────
async function getDb() {
  const sql = neon(process.env.DATABASE_URL);
  await sql`
    CREATE TABLE IF NOT EXISTS visitors (
      id          SERIAL PRIMARY KEY,
      nome        TEXT NOT NULL,
      telefone    TEXT NOT NULL,
      origem      TEXT NOT NULL,
      data        TEXT,
      hora        TEXT,
      usuario     TEXT DEFAULT 'Admin',
      boas_vindas TEXT DEFAULT 'pendente',
      d1          TEXT DEFAULT 'pendente',
      d3          TEXT DEFAULT 'pendente',
      created_at  TIMESTAMPTZ DEFAULT NOW()
    )
  `;
  return sql;
}

// ─── /api/visitors ────────────────────────────────────
app.get('/api/visitors', async (req, res) => {
  try {
    const sql = await getDb();
    const rows = await sql`SELECT * FROM visitors ORDER BY created_at DESC`;
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/visitors', async (req, res) => {
  try {
    const sql = await getDb();
    const { nome, telefone, origem, data, hora, usuario = 'Admin' } = req.body;
    const [row] = await sql`
      INSERT INTO visitors (nome, telefone, origem, data, hora, usuario, boas_vindas)
      VALUES (${nome}, ${telefone}, ${origem}, ${data}, ${hora}, ${usuario}, 'enviado')
      RETURNING *
    `;
    res.status(201).json(row);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.patch('/api/visitors', async (req, res) => {
  try {
    const sql = await getDb();
    const { id, field, value } = req.body;
    let row;
    if (field === 'boas_vindas') [row] = await sql`UPDATE visitors SET boas_vindas=${value} WHERE id=${id} RETURNING *`;
    else if (field === 'd1')     [row] = await sql`UPDATE visitors SET d1=${value}          WHERE id=${id} RETURNING *`;
    else                         [row] = await sql`UPDATE visitors SET d3=${value}          WHERE id=${id} RETURNING *`;
    res.json(row);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/visitors', async (req, res) => {
  try {
    const sql = await getDb();
    await sql`DELETE FROM visitors WHERE id = ${req.query.id}`;
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ─── /api/send-whatsapp ───────────────────────────────
function normalizePhone(raw) {
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('55') && d.length > 11) d = d.slice(2);
  const ddd = parseInt(d.slice(0, 2));
  if (d.length === 11 && ddd > 27) d = d.slice(0, 2) + d.slice(3);
  return '55' + d;
}

app.post('/api/send-whatsapp', async (req, res) => {
  try {
    const { telefone, mensagem, nome = '' } = req.body;
    const to  = normalizePhone(telefone);
    const url = process.env.WHATSAPP_API_URL;

    const payload = {
      whatsappId: process.env.WHATSAPP_ID,
      messages: [
        {
          number: to,
          name:   nome || '',
          body:   mensagem,
        }
      ],
    };

    console.log('[send-whatsapp] →', url, JSON.stringify(payload));

    const r = await fetch(url, {
      method:  'POST',
      headers: {
        'Content-Type':  'application/json',
        'Authorization': `Bearer ${process.env.WHATSAPP_TOKEN}`,
      },
      body: JSON.stringify(payload),
    });

    const body = await r.text();
    console.log('[send-whatsapp] ←', r.status, body);

    if (!r.ok) return res.status(r.status).json({ error: body });
    try { res.json({ ok: true, to, ...JSON.parse(body) }); }
    catch { res.json({ ok: true, to, raw: body }); }

  } catch (e) {
    console.error('[send-whatsapp]', e);
    res.status(500).json({ error: e.message });
  }
});

// ─── START ────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
createServer(app).listen(PORT, () => {
  console.log(`\n✅ Connect local rodando em http://localhost:${PORT}\n`);
});