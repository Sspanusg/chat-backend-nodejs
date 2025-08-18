// db.js (for PostgreSQL)
require('dotenv').config(); // Ensure this is at the very top

const { Pool } = require('pg'); // <-- CONFIRM 'pg' is used here

// Create a new Pool instance using environment variables
const pool = new Pool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    port: process.env.DB_PORT, // <-- Ensure this is present and will get 5432
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
});

// Attempt to connect to the database to log success/failure
pool.connect()
    .then(client => {
        console.log('Connesso al database PostgreSQL con successo!');
        client.release(); // Release the client back to the pool immediately after test
    })
    .catch(err => {
        // Log the full error message for debugging
        console.error('Errore di connessione al database:', err.message);
        // Important: If you get here, it means connection failed.
        // It's good practice to exit if DB connection is critical.
        process.exit(1);
    });

module.exports = pool;
