// models/userModel.js
const pool = require('../db');
const { hashPassword } = require('../utils/auth');

class UserModel {
    static async findByEmail(email) {
        const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
        return rows[0];
    }

    static async findById(id) {
        const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [id]);
        return rows[0];
    }

    static async createUser(username, email, password) {
        const hashedPassword = await hashPassword(password);
        const [result] = await pool.query(
            'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
            [username, email, hashedPassword]
        );
        return { id: result.insertId, username, email };
    }
}

module.exports = UserModel;
