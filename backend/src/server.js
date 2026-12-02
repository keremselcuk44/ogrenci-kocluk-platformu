// Sorumlu: Kerem (ortak dosya - değiştirmeden önce gruba haber verin)
const http = require('http');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');

const db = require('./config/db');
const errorHandler = require('./shared/middleware/errorHandler');

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || '*' }));
app.use(express.json());

// Sağlık kontrolü: http://localhost:5000/api/health
app.get('/api/health', async (req, res) => {
  let database = 'bağlı değil';
  try { await db.query('SELECT 1'); database = 'bağlı'; } catch (e) { /* DB yoksa da API açık kalsın */ }
  res.json({ durum: 'çalışıyor', veritabani: database });
});

// ---- MODÜLLER (her modül kendi klasöründe) ----
app.use('/api/auth', require('./modules/auth/auth.routes'));              // Kerem
app.use('/api/exams', require('./modules/exam-analysis/exam.routes'));    // Kerem
app.use('/api/listings', require('./modules/listings/listings.routes'));  // Recep
app.use('/api/requests', require('./modules/requests/requests.routes'));  // Recep
app.use('/api/payments', require('./modules/payment/payment.routes'));    // Recep
app.use('/api/study-plan', require('./modules/study-plan/studyPlan.routes')); // Kenan (API)
app.use('/api/notifications', require('./modules/notifications/notifications.routes')); // Emir Ali
app.use('/api/chat', require('./modules/chat/chat.routes'));              // Emir Ali
app.use('/api/admin', require('./modules/admin/admin.routes'));           // Emir Ali

app.use(errorHandler);

// ---- SOCKET.IO (anlık sohbet + bildirim) ----
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: process.env.CLIENT_URL || '*' } });
require('./modules/chat/chat.socket')(io);                 // Emir Ali
require('./modules/notifications/notification.observers')(io); // Emir Ali

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`✅ Backend http://localhost:${PORT} adresinde çalışıyor`));
