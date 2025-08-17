// models/itemModel.js
const pool = require('../db');

class ItemModel {
    static async getAllItems() {
        const [rows] = await pool.query('SELECT i.*, u.username FROM items i JOIN users u ON i.user_id = u.id ORDER BY i.created_at DESC');
        return rows;
    }

    static async getItemById(id) {
        const [rows] = await pool.query('SELECT i.*, u.username FROM items i JOIN users u ON i.user_id = u.id WHERE i.id = ?', [id]);
        return rows[0];
    }

    static async createItem(itemData) {
        const { title, description, price, unit, user_id, latitude, longitude, location, thumbnail_url } = itemData;
        const [result] = await pool.query(
            'INSERT INTO items (title, description, price, unit, user_id, latitude, longitude, location, thumbnail_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [title, description, price, unit, user_id, latitude, longitude, location, thumbnail_url]
        );
        return { id: result.insertId, ...itemData };
    }

    static async updateItem(id, itemData) {
        const { title, description, price, unit, latitude, longitude, location, thumbnail_url } = itemData;
        await pool.query(
            'UPDATE items SET title = ?, description = ?, price = ?, unit = ?, latitude = ?, longitude = ?, location = ?, thumbnail_url = ? WHERE id = ?',
            [title, description, price, unit, latitude, longitude, location, thumbnail_url, id]
        );
        return { id, ...itemData };
    }

    static async deleteItem(id) {
        await pool.query('DELETE FROM items WHERE id = ?', [id]);
    }
}

module.exports = ItemModel;
