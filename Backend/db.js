//connecting backend to the MySQL database
const mysql = require('mysql2/promise'); //mysql2:package used to connect Node.js with MySQL and /promise:allows us to use async and await with database queries
require('dotenv').config({ quiet: true }); //Loads variables from .env file

//Creating the connection pool
const pool = mysql.createPool({  //creates a connection pool
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,  //If all connections are busy:new queries wait until a connection becomes available
  connectionLimit: 10, //Allows the pool to use a maximum of 10 database connections at a time
});
module.exports = pool;  //Makes the pool available to other files