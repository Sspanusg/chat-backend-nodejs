// server.js
require('dotenv').config(); // Carica le variabili d'ambiente all'inizio

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

// Importa le rotte e i modelli
const authRoutes = require('./routes/authRoutes');
const itemRoutes = require('./routes/itemRoutes');
const chatRoutes = require('./routes/chatRoutes');
const ChatModel = require('./models/chatModel'); // Per le operazioni di Socket.IO
const { verifyToken } = require('./utils/auth'); // Per l'autenticazione Socket.IO

// Assicurati che la connessione al DB sia stabilita (questo esegue il codice in db.js)
require('./db');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*", // Permetti connessioni da qualsiasi origine (per testing/sviluppo)
        methods: ["GET", "POST"]
    }
});

// Middleware per il parsing del JSON nel corpo delle richieste HTTP
app.use(express.json());

// --- Rotte API REST ---
app.use('/api/auth', authRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/chat', chatRoutes); // Le rotte REST per la chat

// --- Gestione Eventi Socket.IO ---
io.on('connection', async (socket) => {
    console.log('A user connected:', socket.id);

    // --- Autenticazione WebSocket ---
    // Il client deve inviare il token JWT nel `socket.handshake.auth.token`
    const token = socket.handshake.auth.token;
    if (!token) {
        console.log('Socket.IO: Connessione rifiutata - Nessun token.');
        socket.emit('auth_error', { message: 'Authentication token required.' });
        socket.disconnect(true);
        return;
    }

    const decodedUser = verifyToken(token);
    if (!decodedUser || !decodedUser.user_id) {
        console.log('Socket.IO: Connessione rifiutata - Token invalido o utente non trovato.');
        socket.emit('auth_error', { message: 'Invalid or expired token.' });
        socket.disconnect(true);
        return;
    }

    socket.userId = decodedUser.user_id; // Salva l'ID utente sul socket
    console.log(`Socket.IO: User ${socket.userId} authenticated.`);

    // --- Evento: join_room ---
    socket.on('join_room', async (data) => {
        const { chat_room_id } = data;

        // Verifica che l'utente sia un partecipante della chat room
        const isAuthorized = await ChatModel.isUserInChatRoom(chat_room_id, socket.userId);
        if (!isAuthorized) {
            console.warn(`Socket.IO: User ${socket.userId} tried to join unauthorized room ${chat_room_id}`);
            socket.emit('error', { message: 'Unauthorized to join this room.' });
            return;
        }

        const roomName = `chat_${chat_room_id}`;
        socket.join(roomName);
        console.log(`Socket.IO: User ${socket.userId} joined room ${roomName}.`);

        // Opzionale: Marcare i messaggi come letti quando un utente si unisce alla chat room
        // Questo potrebbe essere gestito anche tramite API REST quando si visualizza la chat
        await ChatModel.markMessagesAsRead(chat_room_id, socket.userId);
        // Emetti un evento che informa gli altri membri della room che i messaggi sono stati letti
        io.to(roomName).emit('messages_read', { chat_room_id: chat_room_id, reader_id: socket.userId });
    });

    // --- Evento: send_message ---
    socket.on('send_message', async (data) => {
        const { chat_room_id, content, item_id } = data;
        const sender_id = socket.userId; // Prendi l'ID del mittente dal socket autenticato

        if (!chat_room_id || !content) {
            socket.emit('error', { message: 'Missing chat_room_id or content.' });
            return;
        }

        // Verifica che il mittente sia autorizzato a inviare messaggi in questa chat room
        const isAuthorized = await ChatModel.isUserInChatRoom(chat_room_id, sender_id);
        if (!isAuthorized) {
            socket.emit('error', { message: 'Unauthorized to send message to this room.' });
            return;
        }

        try {
            const newMessage = await ChatModel.saveMessage({
                chat_room_id,
                sender_id,
                content,
                item_id: item_id || null // item_id può essere null
            });

            const roomName = `chat_${chat_room_id}`;
            // Emetti il messaggio a tutti i client nella chat room, incluso il mittente
            io.to(roomName).emit('receive_message', newMessage);
            console.log(`Socket.IO: Message sent in room ${roomName} by ${sender_id}: ${content}`);

        } catch (error) {
            console.error('Socket.IO: Error saving message:', error);
            socket.emit('error', { message: 'Failed to send message.' });
        }
    });

    // --- Evento: disconnect ---
    socket.on('disconnect', () => {
        console.log('A user disconnected:', socket.id);
        // Socket.IO gestisce automaticamente il fatto che l'utente lasci le room alla disconnessione
    });
});

// --- Avvio del Server ---
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`Server Node.js listening on port ${PORT}`);
});
