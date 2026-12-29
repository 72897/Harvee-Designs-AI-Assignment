/**
 * Utility to dynamically detect database schemas from parsed CSV/Excel rows.
 */

// Sanitizes a column name to be database-safe (lowercase, replace space/specials with underscore)
export const sanitizeColumnName = (name) => {
  if (!name) return 'unnamed_column';
  let sanitized = name
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/gi, '_') // replace special characters with underscores
    .replace(/^[^a-z_]/g, '_$&')  // prefix with underscore if it starts with a number
    .replace(/__+/g, '_');        // squeeze multiple underscores
  
  if (sanitized === 'row_id') {
    sanitized = 'source_row_id'; // row_id is the generated primary key
  }
  return sanitized;
};

// Detects the type of a single value
const detectValueType = (val) => {
  if (val === null || val === undefined || val === '') return 'NULL';
  
  const str = val.toString().trim();
  if (str === '') return 'NULL';

  // Boolean check
  if (/^(true|false|yes|no|1|0)$/i.test(str)) {
    return 'INTEGER'; // SQLite uses INTEGER for booleans
  }

  // Integer check
  if (/^-?\d+$/.test(str)) {
    return 'INTEGER';
  }

  // Float check
  if (/^-?\d*\.\d+$/.test(str)) {
    return 'REAL'; // SQLite REAL or PG FLOAT
  }

  // Date check
  const dateParsed = Date.parse(str);
  if (!isNaN(dateParsed) && str.length > 5 && (str.includes('-') || str.includes('/') || str.includes(':'))) {
    return 'TEXT'; // SQLite stores dates as TEXT (ISO 8601) or NUMERIC. TEXT is most safe
  }

  return 'TEXT';
};

/**
 * Detects schema types for all columns based on data rows.
 * @param {Array<Object>} rows - Array of objects parsed from CSV/Excel.
 * @returns {Object} { columns: [{ name, originalName, dbType }], sanitizedRows: [Object] }
 */
export const detectSchema = (rows) => {
  if (!rows || rows.length === 0) {
    throw new Error('No rows found in dataset to detect schema.');
  }

  const sampleSize = Math.min(rows.length, 100); // Check up to 100 rows
  const headers = Object.keys(rows[0]);
  
  const columnTypeCounts = {};
  headers.forEach(h => {
    columnTypeCounts[h] = { INTEGER: 0, REAL: 0, TEXT: 0, NULL: 0 };
  });

  // Sample types
  for (let i = 0; i < sampleSize; i++) {
    const row = rows[i];
    headers.forEach(h => {
      const type = detectValueType(row[h]);
      columnTypeCounts[h][type]++;
    });
  }

  // Different headers can sanitize to the same name, so make each one unique
  const usedNames = new Set();
  const uniqueName = (header) => {
    const base = sanitizeColumnName(header);
    let name = base;
    for (let n = 2; usedNames.has(name); n++) name = `${base}_${n}`;
    usedNames.add(name);
    return name;
  };

  // Determine final type
  const columns = headers.map(header => {
    const counts = columnTypeCounts[header];
    const totalSamples = sampleSize - counts.NULL;

    let dbType = 'TEXT';
    
    if (totalSamples > 0) {
      if (counts.TEXT > 0) {
        dbType = 'TEXT';
      } else if (counts.REAL > 0) {
        dbType = 'REAL';
      } else if (counts.INTEGER > 0) {
        dbType = 'INTEGER';
      }
    }

    return {
      name: uniqueName(header),
      originalName: header,
      dbType
    };
  });

  // Map and clean rows
  const sanitizedRows = rows.map(row => {
    const sanitized = {};
    columns.forEach(col => {
      let val = row[col.originalName];
      // Normalize values based on type
      if (val === null || val === undefined || val === '') {
        sanitized[col.name] = null;
      } else if (col.dbType === 'INTEGER') {
        const parsed = parseInt(val, 10);
        sanitized[col.name] = isNaN(parsed) ? null : parsed;
      } else if (col.dbType === 'REAL') {
        const parsed = parseFloat(val);
        sanitized[col.name] = isNaN(parsed) ? null : parsed;
      } else {
        sanitized[col.name] = val.toString().trim();
      }
    });
    return sanitized;
  });

  return {
    columns,
    sanitizedRows
  };
};
