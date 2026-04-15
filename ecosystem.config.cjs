module.exports = {
  apps: [{
    name: 'connect-api',
    script: 'server.js',
    cwd: '/root/connect-api',
    env: {
      DATABASE_URL: 'postgresql://neondb_owner:npg_QcDnCB90NlFa@ep-autumn-art-acfc5y7g-pooler.sa-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require',
      WHATSAPP_TOKEN: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzY29wZSI6WyJjcmVhdGU6bWVzc2FnZXMiLCJjcmVhdGU6bWVkaWFzIiwicmVhZDp3aGF0c2FwcHMiLCJ1cGRhdGU6d2hhdHNhcHBzIl0sImNvbXBhbnlJZCI6ImJkMzFiOGYxLTdlYjUtNGVlYy04NzBiLWQ3M2QwZjIyMmU5MSIsImlhdCI6MTc3NTMxMzM3N30.xYgjkwXHOyEbt8shsxt1h0E0S77U_xD-89bfIKNzYSg',
      WHATSAPP_ID: '1ebe01af-1b57-4a96-84e0-50f18defdde6',
      WHATSAPP_API_URL: 'https://backend-chat.vaidavenda.com.br/api/v1/messages',
      PORT: '3000'
    }
  }]
}
