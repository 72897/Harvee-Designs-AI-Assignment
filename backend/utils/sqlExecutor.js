import { getSQLConnection } from '../config/db.js';

/**
 * Utility to execute dynamic table operations (create, insert, query) on SQLite/PostgreSQL.
 */

// Drops table if it exists (for re-uploading)
export const dropTableIfExists = async (tableName) => {
  const sql = getSQLConnection();
  const query = sql.type === 'postgres'
    ? `DROP TABLE IF EXISTS "${tableName}"`
    : `DROP TABLE IF EXISTS \`${tableName}\``;
  
  await sql.execute(query);
};

// Creates a table based on detected columns
export const createTable = async (tableName, columns) => {
  const sql = getSQLConnection();
  
  // Use appropriate quoting depending on DB type
  const quote = sql.type === 'postgres' ? '"' : '`';
  
  const columnDefs = columns.map(col => {
    let type = col.dbType;
    if (sql.type === 'postgres') {
      if (type === 'TEXT') type = 'VARCHAR(2048)';
      if (type === 'REAL') type = 'DOUBLE PRECISION';
    }
    return `${quote}${col.name}${quote} ${type}`;
  });
  
  // Primary key column definition
  const pkDef = sql.type === 'postgres' 
    ? 'row_id SERIAL PRIMARY KEY' 
    : 'row_id INTEGER PRIMARY KEY AUTOINCREMENT';

  const query = `CREATE TABLE ${quote}${tableName}${quote} (${pkDef}, ${columnDefs.join(', ')})`;
  
  await sql.execute(query);
};

// Inserts parsed rows in chunks to prevent parameter limit overflow
export const insertRows = async (tableName, columns, rows) => {
  const sql = getSQLConnection();
  const quote = sql.type === 'postgres' ? '"' : '`';
  
  const colNames = columns.map(c => c.name);
  const colString = colNames.map(name => `${quote}${name}${quote}`).join(', ');

  // SQLite max parameters is ~999. Let's do batches of 50 or 100 rows depending on column count
  const batchSize = Math.max(1, Math.floor(900 / colNames.length));
  
  for (let i = 0; i < rows.length; i += batchSize) {
    const chunk = rows.slice(i, i + batchSize);
    
    if (sql.type === 'postgres') {
      // Postgres parameterized insert: ($1, $2), ($3, $4)
      let paramIndex = 1;
      const valuePlaceholders = [];
      const flatValues = [];
      
      chunk.forEach(row => {
        const rowPlaceholders = [];
        colNames.forEach(col => {
          rowPlaceholders.push(`$${paramIndex++}`);
          flatValues.push(row[col]);
        });
        valuePlaceholders.push(`(${rowPlaceholders.join(', ')})`);
      });
      
      const query = `INSERT INTO ${quote}${tableName}${quote} (${colString}) VALUES ${valuePlaceholders.join(', ')}`;
      await sql.execute(query, flatValues);
    } else {
      // SQLite parameterized insert: (?, ?), (?, ?)
      const valuePlaceholders = [];
      const flatValues = [];
      
      chunk.forEach(row => {
        const rowPlaceholders = colNames.map(() => '?');
        valuePlaceholders.push(`(${rowPlaceholders.join(', ')})`);
        colNames.forEach(col => {
          flatValues.push(row[col]);
        });
      });
      
      const query = `INSERT INTO ${quote}${tableName}${quote} (${colString}) VALUES ${valuePlaceholders.join(', ')}`;
      
      // Execute standard statement
      await new Promise((resolve, reject) => {
        sql.db.serialize(() => {
          const stmt = sql.db.prepare(query);
          stmt.run(flatValues, function(err) {
            if (err) {
              reject(err);
            } else {
              resolve();
            }
          });
          stmt.finalize();
        });
      });
    }
  }
};

// Safe SELECT query executor
export const executeQuery = async (query) => {
  const sql = getSQLConnection();
  return await sql.execute(query);
};

// Gets schema of a table
export const getTableSchema = async (tableName) => {
  const sql = getSQLConnection();
  if (sql.type === 'postgres') {
    const q = `
      SELECT column_name as name, data_type as type 
      FROM information_schema.columns 
      WHERE table_name = $1
    `;
    const rows = await sql.execute(q, [tableName]);
    return rows.map(r => ({ name: r.name, type: r.type }));
  } else {
    // SQLite pragma
    const q = `PRAGMA table_info(\`${tableName}\`)`;
    const rows = await sql.execute(q);
    return rows.map(r => ({ name: r.name, type: r.type }));
  }
};
