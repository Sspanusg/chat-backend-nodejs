// db.js
require('dotenv').config(); // Carica le variabili d'ambiente

const mysql = require('mysql2/promise'); // Per MySQL. Se usi PgSQL: const pg = require('pg');

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

pool.getConnection()
    .then(connection => {
        console.log('Connesso al database MySQL con successo!');
        connection.release();
    })
    .catch(err => {
        console.error('Errore di connessione al database:', err.message);
        process.exit(1); // Termina l'applicazione se non può connettersi al DB
    });

module.exports = pool;
