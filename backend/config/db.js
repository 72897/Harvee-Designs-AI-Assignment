import mongoose from 'mongoose';
import sqlite3 from 'sqlite3';
import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let sqliteDb = null;
let pgPool = null;

// Connect to MongoDB
export const connectMongoDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/university_allocation');
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

// Connect to SQL Database (SQLite by default, or PostgreSQL if configured)
export const getSQLConnection = () => {
  const dbType = process.env.DB_TYPE || 'sqlite';

  if (dbType === 'postgres' && process.env.PG_HOST) {
    if (!pgPool) {
      pgPool = new pg.Pool({
        host: process.env.PG_HOST,
        port: parseInt(process.env.PG_PORT || '5432'),
        user: process.env.PG_USER,
        password: process.env.PG_PASSWORD,
        database: process.env.PG_DATABASE,
      });
      console.log('PostgreSQL Connection Pool Created');
    }
    return {
      type: 'postgres',
      db: pgPool,
      execute: async (query, params = []) => {
        const client = await pgPool.connect();
        try {
          const res = await client.query(query, params);
          return res.rows;
        } finally {
          client.release();
        }
      }
    };
  } else {
    // Default to SQLite
    if (!sqliteDb) {
      const sqlitePath = process.env.SQLITE_DB_PATH || './config/dynamic_datasets.sqlite';
      const resolvedPath = path.resolve(__dirname, '..', sqlitePath);
      
      // Ensure directory exists
      const dir = path.dirname(resolvedPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      sqliteDb = new sqlite3.Database(resolvedPath, (err) => {
        if (err) {
          console.error(`SQLite Connection Error: ${err.message}`);
        } else {
          console.log(`SQLite Database connected at: ${resolvedPath}`);
        }
      });
    }

    return {
      type: 'sqlite',
      db: sqliteDb,
      execute: (query, params = []) => {
        return new Promise((resolve, reject) => {
          sqliteDb.all(query, params, (err, rows) => {
            if (err) {
              reject(err);
            } else {
              resolve(rows);
            }
          });
        });
      }
    };
  }
};
