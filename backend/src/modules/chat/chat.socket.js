// Sorumlu: Emir Ali — Socket.IO anlık sohbet
module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log('🔌 Bağlandı:', socket.id);

    // Frontend bağlanınca: socket.emit('join', userId)
    socket.on('join', (userId) => socket.join(`user:${userId}`));

    // Mesaj: socket.emit('message', { to, from, text })
    socket.on('message', (msg) => {
      // TODO: messages tablosuna kaydet + EventBus.publish(EVENTS.NEW_MESSAGE, msg)
      io.to(`user:${msg.to}`).emit('message', { ...msg, at: new Date().toISOString() });
    });

    socket.on('disconnect', () => console.log('❎ Ayrıldı:', socket.id));
  });
};
