import fs from 'fs';
import path from 'path';
import csvParser from 'csv-parser';
import * as xlsx from 'xlsx';
import { detectSchema, sanitizeColumnName } from '../utils/schemaDetector.js';
import { 
  createTable, 
  insertRows, 
  dropTableIfExists, 
  getTableSchema 
} from '../utils/sqlExecutor.js';
import { getSQLConnection } from '../config/db.js';

/**
 * Controller for dataset uploads and schema discovery.
 */

// Helper to parse CSV file to row objects
const parseCSV = (filePath) => {
  return new Promise((resolve, reject) => {
    const results = [];
    fs.createReadStream(filePath)
      .pipe(csvParser())
      .on('data', (data) => results.push(data))
      .on('end', () => resolve(results))
      .on('error', (err) => reject(err));
  });
};

// Helper to parse Excel file to row objects
const parseExcel = (filePath) => {
  const workbook = xlsx.read(fs.readFileSync(filePath));
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  return xlsx.utils.sheet_to_json(worksheet);
};

export const uploadDataset = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload a CSV or Excel file.' });
    }

    const filePath = req.file.path;
    const fileExt = path.extname(req.file.originalname).toLowerCase();
    
    // Create clean table name from filename
    const baseName = path.basename(req.file.originalname, fileExt);
    const tableName = sanitizeColumnName(baseName);

    let rows = [];
    if (fileExt === '.csv') {
      rows = await parseCSV(filePath);
    } else if (['.xlsx', '.xls'].includes(fileExt)) {
      rows = await parseExcel(filePath);
    } else {
      // Cleanup file
      fs.unlinkSync(filePath);
      return res.status(400).json({ error: 'Unsupported file format. Upload CSV or Excel.' });
    }

    if (rows.length === 0) {
      fs.unlinkSync(filePath);
      return res.status(400).json({ error: 'Uploaded file is empty.' });
    }

    // 1. Detect schema dynamically
    const { columns, sanitizedRows } = detectSchema(rows);

    // 2. Drop existing table if exists and create new
    await dropTableIfExists(tableName);
    await createTable(tableName, columns);

    // 3. Batch insert the sanitized rows
    await insertRows(tableName, columns, sanitizedRows);

    // Clean up uploaded file from disk after inserting into DB
    fs.unlinkSync(filePath);

    res.json({
      message: `Dataset uploaded and imported successfully into table '${tableName}'.`,
      tableName,
      rowCount: rows.length,
      columns: columns.map(c => ({
        name: c.name,
        originalName: c.originalName,
        type: c.dbType
      }))
    });

  } catch (error) {
    console.error('Dataset Upload Error:', error);
    // Cleanup file in case of error
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: error.message });
  }
};

export const listDatasets = async (req, res) => {
  try {
    const sql = getSQLConnection();
    let tables = [];

    if (sql.type === 'postgres') {
      const q = `
        SELECT table_name as name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
          AND table_name NOT IN ('queryhistories', 'students', 'courses', 'sessions')
      `;
      const rows = await sql.execute(q);
      tables = rows.map(r => r.name);
    } else {
      // SQLite
      const q = `
        SELECT name FROM sqlite_master 
        WHERE type='table' 
          AND name NOT LIKE 'sqlite_%' 
          AND name NOT LIKE 'QueryHistories'
      `;
      const rows = await sql.execute(q);
      tables = rows.map(r => r.name);
    }

    // Fetch schema and count for each table to display nice stats in frontend
    const datasetsInfo = await Promise.all(
      tables.map(async (table) => {
        const schema = await getTableSchema(table);
        let count = 0;
        try {
          const countRes = await sql.execute(`SELECT COUNT(*) as cnt FROM \`${table}\``);
          count = countRes[0]?.cnt || countRes[0]?.count || 0;
        } catch (e) {
          console.error(`Error getting count for ${table}:`, e);
        }

        return {
          tableName: table,
          displayName: table.replace(/_/g, ' '),
          rowCount: count,
          columns: schema
        };
      })
    );

    res.json(datasetsInfo);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteDataset = async (req, res) => {
  try {
    const { tableName } = req.params;
    await dropTableIfExists(tableName);
    res.json({ message: `Dataset table '${tableName}' deleted successfully.` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
