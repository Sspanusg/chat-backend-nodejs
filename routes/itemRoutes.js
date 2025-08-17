// routes/itemRoutes.js
const express = require('express');
const router = express.Router();
const ItemModel = require('../models/itemModel');
const { authenticateToken } = require('../utils/auth');

// Ottieni tutti gli item
router.get('/', async (req, res) => {
    try {
        const items = await ItemModel.getAllItems();
        res.json(items);
    } catch (error) {
        console.error('Error getting all items:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Ottieni item per ID
router.get('/:id', async (req, res) => {
    const itemId = parseInt(req.params.id);
    try {
        const item = await ItemModel.getItemById(itemId);
        if (!item) {
            return res.status(404).json({ message: 'Item not found' });
        }
        res.json(item);
    } catch (error) {
        console.error('Error getting item by ID:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Crea un nuovo item (richiede autenticazione)
router.post('/', authenticateToken, async (req, res) => {
    const itemData = req.body;
    itemData.user_id = req.user.user_id; // L'ID del venditore è l'utente autenticato

    if (!itemData.title || !itemData.price || !itemData.user_id) {
        return res.status(400).json({ message: 'Missing required item fields (title, price, user_id)' });
    }

    try {
        const newItem = await ItemModel.createItem(itemData);
        res.status(201).json(newItem);
    } catch (error) {
        console.error('Error creating item:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Aggiorna un item (richiede autenticazione e autorizzazione)
router.put('/:id', authenticateToken, async (req, res) => {
    const itemId = parseInt(req.params.id);
    const itemData = req.body;
    const currentUserId = req.user.user_id;

    try {
        const existingItem = await ItemModel.getItemById(itemId);
        if (!existingItem) {
            return res.status(404).json({ message: 'Item not found' });
        }
        if (existingItem.user_id !== currentUserId) {
            return res.status(403).json({ message: 'Unauthorized to update this item' });
        }

        const updatedItem = await ItemModel.updateItem(itemId, itemData);
        res.json(updatedItem);
    } catch (error) {
        console.error('Error updating item:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Elimina un item (richiede autenticazione e autorizzazione)
router.delete('/:id', authenticateToken, async (req, res) => {
    const itemId = parseInt(req.params.id);
    const currentUserId = req.user.user_id;

    try {
        const existingItem = await ItemModel.getItemById(itemId);
        if (!existingItem) {
            return res.status(404).json({ message: 'Item not found' });
        }
        if (existingItem.user_id !== currentUserId) {
            return res.status(403).json({ message: 'Unauthorized to delete this item' });
        }

        await ItemModel.deleteItem(itemId);
        res.status(204).send(); // No content
    } catch (error) {
        console.error('Error deleting item:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

module.exports = router;
