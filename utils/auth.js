// utils/auth.js
require('dotenv').config();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs'); // Per l'hashing delle password

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRATION_TIME = process.env.JWT_EXPIRATION_TIME;

if (!JWT_SECRET) {
    console.error("JWT_SECRET non è definito nel file .env!");
    process.exit(1);
}

const generateToken = (payload) => {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRATION_TIME });
};

const verifyToken = (token) => {
    try {
        return jwt.verify(token, JWT_SECRET);
    } catch (error) {
        console.error("Token verification failed:", error.message);
        return null;
    }
};

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // "Bearer TOKEN"

    if (token == null) return res.sendStatus(401); // Unauthorized

    const decoded = verifyToken(token);
    if (!decoded) return res.sendStatus(403); // Forbidden (invalid token)

    req.user = decoded; // Salva l'informazione dell'utente decodificata nel request object
    next();
};

const hashPassword = async (password) => {
    const salt = await bcrypt.genSalt(10);
    return bcrypt.hash(password, salt);
};

const comparePassword = async (password, hashedPassword) => {
    return bcrypt.compare(password, hashedPassword);
};

module.exports = {
    generateToken,
    verifyToken,
    authenticateToken,
    hashPassword,
    comparePassword
};
