// routes/chatRoutes.js
const express = require('express');
const router = express.Router();
const ChatModel = require('../models/chatModel');
const { authenticateToken } = require('../utils/auth'); // Middleware di autenticazione

/**
 * @route POST /api/chat/room
 * @desc Ottieni o crea una chat room tra l'utente autenticato e un altro utente.
 * @access Private (richiede JWT)
 */
router.post('/room', authenticateToken, async (req, res) => {
    const { other_user_id } = req.body;
    const currentUserId = req.user.user_id; // L'ID dell'utente autenticato dal token

    if (!other_user_id) {
        return res.status(400).json({ message: 'Missing other_user_id' });
    }
    // Impedisce a un utente di creare una chat con se stesso
    if (currentUserId === other_user_id) {
        return res.status(400).json({ message: 'Cannot create chat with self' });
    }

    try {
        const chatRoom = await ChatModel.findOrCreateChatRoom(currentUserId, other_user_id);
        res.status(200).json(chatRoom); // Restituisce sempre 200, il client può dedurre se è nuova o esistente dai dati
    } catch (error) {
        console.error('Error in findOrCreateChatRoom:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

/**
 * @route GET /api/chat/rooms
 * @desc Recupera tutte le chat room a cui partecipa l'utente autenticato.
 * @access Private (richiede JWT)
 */
router.get('/rooms', authenticateToken, async (req, res) => {
    const currentUserId = req.user.user_id; // L'ID dell'utente autenticato

    try {
        const chatRooms = await ChatModel.getUserChatRooms(currentUserId);
        res.json(chatRooms);
    } catch (error) {
        console.error('Error in getUserChatRooms:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

/**
 * @route GET /api/chat/messages/:chat_room_id
 * @desc Recupera i messaggi di una chat room specifica.
 * Marca automaticamente i messaggi come letti per l'utente richiedente.
 * @access Private (richiede JWT e autorizzazione nella chat room)
 */
router.get('/messages/:chat_room_id', authenticateToken, async (req, res) => {
    const chatRoomId = parseInt(req.params.chat_room_id);
    const currentUserId = req.user.user_id; // L'ID dell'utente autenticato

    if (isNaN(chatRoomId)) {
        return res.status(400).json({ message: 'Invalid chat_room_id' });
    }

    try {
        // Verifica che l'utente autenticato sia un partecipante della chat room
        const isAuthorized = await ChatModel.isUserInChatRoom(chatRoomId, currentUserId);
        if (!isAuthorized) {
            return res.status(403).json({ message: 'Unauthorized to view this chat room' });
        }

        const messages = await ChatModel.getChatMessages(chatRoomId);

        // Marcare i messaggi come letti dopo averli recuperati per l'utente che li ha letti
        await ChatModel.markMessagesAsRead(chatRoomId, currentUserId);
        // NOTA: Se vuoi notificare gli altri membri della chat in tempo reale che i messaggi sono stati letti,
        // dovresti usare Socket.IO qui, ma questo endpoint è REST. La notifica in tempo reale
        // può essere gestita quando l'utente si unisce alla room via Socket.IO.

        res.json(messages);
    } catch (error) {
        console.error('Error in getChatMessages or markMessagesAsRead:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

module.exports = router;
