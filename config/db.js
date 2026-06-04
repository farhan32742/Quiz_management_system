const mysql = require('mysql2/promise');
const config = require('./env');

const db = mysql.createPool({
    host: config.mysql.host,
    user: config.mysql.user,
    password: config.mysql.password,
    database: config.mysql.database,
    port: config.mysql.port,
    connectionLimit: 10,
});

module.exports = db;
