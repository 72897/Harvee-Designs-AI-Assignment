import Student from '../models/Student.js';
import Course from '../models/Course.js';
import QueryHistory from '../models/QueryHistory.js';
import { callLLM } from '../utils/llm.js';
import { executeQuery, getTableSchema } from '../utils/sqlExecutor.js';

// Cleans AI-generated SQL query to remove markdown wrappers
const cleanSqlQuery = (sql) => {
  let cleaned = sql.replace(/```sql/gi, '');
  cleaned = cleaned.replace(/```/g, '');
  cleaned = cleaned.trim();
  if (cleaned.endsWith(';')) {
    cleaned = cleaned.substring(0, cleaned.length - 1);
  }
  return cleaned;
};

// Strict check to block modifications
const isReadOnlySelect = (sql) => {
  const normalized = sql.toUpperCase().replace(/\s+/g, ' ');
  
  // Banned write keywords
  const bannedKeywords = [
    'INSERT ', 'UPDATE ', 'DELETE ', 'DROP ', 'ALTER ', 'CREATE ', 
    'TRUNCATE ', 'REPLACE ', 'RENAME ', 'GRANT ', 'REVOKE'
  ];
  
  // Must start with SELECT or WITH
  const startsWithSelect = normalized.startsWith('SELECT') || normalized.startsWith('WITH');
  
  // None of the banned words should appear as words
  const containsBanned = bannedKeywords.some(keyword => normalized.includes(keyword));
  
  return startsWithSelect && !containsBanned;
};

/**
 * Controller for Allocation Assistant (Task 1)
 */
export const askAllocationAssistant = async (req, res) => {
  try {
    const { question } = req.body;
    if (!question) {
      return res.status(400).json({ error: 'Question is required.' });
    }

    // 1. Gather all student and course data
    const courses = await Course.find({});
    const students = await Student.find({}).populate('preferences').populate('allocatedCourse');

    // 2. Format a concise context for the LLM
    const coursesSummary = courses.map(c => ({
      courseId: c._id.toString(),
      name: c.courseName,
      totalSeats: c.totalSeats,
      reservedSeats: c.reservedSeats,
      allocatedSeats: {
        General: c.allocatedSeats.General.length,
        OBC: c.allocatedSeats.OBC.length,
        SC: c.allocatedSeats.SC.length,
        ST: c.allocatedSeats.ST.length,
        Total: (c.allocatedSeats.General.length + c.allocatedSeats.OBC.length + c.allocatedSeats.SC.length + c.allocatedSeats.ST.length)
      }
    }));

    const studentsSummary = students.map(s => ({
      studentId: s.studentId,
      name: s.name,
      marks: s.marks,
      category: s.category,
      applicationDate: s.applicationDate.toISOString().split('T')[0],
      preferences: s.preferences.map(p => p.courseName),
      status: s.allocationStatus,
      allocatedCourse: s.allocatedCourse ? s.allocatedCourse.courseName : 'None',
      allocatedCategory: s.allocatedCategory || 'None'
    }));

    const systemInstruction = `You are the University Course Allocation AI Assistant.
Using the university data below, answer the user's questions accurately.
Be direct, helpful, and show statistics or lists in clean tables or markdown format.

UNIVERSITY ALLOCATION DATA CONTEXT:
Courses Details:
${JSON.stringify(coursesSummary, null, 2)}

Students Allocation Details:
${JSON.stringify(studentsSummary, null, 2)}
`;

    // 3. Request answer from LLM
    const answer = await callLLM(question, systemInstruction);
    res.json({ answer });

  } catch (error) {
    console.error('Allocation Assistant Error:', error);
    res.status(500).json({ 
      error: error.message || 'Error occurred in AI Allocation Assistant' 
    });
  }
};

/**
 * Controller for SQL Assistant (Task 2)
 */
export const askSqlAssistant = async (req, res) => {
  let generatedSql = '';
  let cleanedSql = '';
  let runError = null;
  const { tableName, question } = req.body;

  if (!tableName || !question) {
    return res.status(400).json({ error: 'tableName and question are required.' });
  }

  try {
    // 1. Fetch schema and sample rows
    const schema = await getTableSchema(tableName);
    const sampleRows = await executeQuery(`SELECT * FROM \`${tableName}\` LIMIT 3`);
    
    // 2. Build system instructions
    const systemInstruction = `You are a SQL query generator. Generate ONLY a valid SQL SELECT query compatible with SQLite.
DO NOT wrap the response in markdown code blocks. DO NOT write explanations. Just output the raw query.
The query MUST be read-only. Avoid writing INSERT, UPDATE, DELETE, DROP, ALTER, TRUNCATE, REPLACE, or CREATE commands.

Table Name: ${tableName}
Columns and Data Types:
${schema.map(s => `- ${s.name} (${s.type})`).join('\n')}

First 3 Sample Rows:
${JSON.stringify(sampleRows, null, 2)}
`;

    // 3. Get query from LLM
    generatedSql = await callLLM(`Question: ${question}`, systemInstruction);
    cleanedSql = cleanSqlQuery(generatedSql);

    // Validate Read-only
    if (!isReadOnlySelect(cleanedSql)) {
      return res.status(400).json({
        error: 'Generated query is not read-only or invalid.',
        generatedSql: cleanedSql
      });
    }

    let results = [];
    try {
      // Execute query
      results = await executeQuery(cleanedSql);
    } catch (dbError) {
      console.warn(`Query execution failed. Triggering Self-Healing: ${dbError.message}`);
      
      // Self-Healing loop: Send query + error back to LLM to correct
      const healInstruction = `${systemInstruction}
The previous SQL query failed to run.
Previous Query: ${cleanedSql}
Database Error: ${dbError.message}
Please analyze the error and output a corrected SQLite-compatible SELECT query. Output ONLY the query, no explanations.`;

      const healedSqlRaw = await callLLM('Correct the SQL query', healInstruction);
      const healedSql = cleanSqlQuery(healedSqlRaw);

      if (!isReadOnlySelect(healedSql)) {
        throw new Error(`Self-healed query validation failed. Query: ${healedSql}`);
      }

      // Try running the healed query
      results = await executeQuery(healedSql);
      cleanedSql = healedSql; // Update final SQL
    }

    // Save query to history
    await QueryHistory.create({
      datasetName: tableName.replace(/_/g, ' '),
      tableName,
      question,
      sqlQuery: cleanedSql,
      success: true,
      resultCount: results.length
    });

    res.json({
      sqlQuery: cleanedSql,
      results
    });

  } catch (error) {
    console.error('SQL Assistant Error:', error);
    runError = error.message;

    // Log failed attempt in query history if we generated SQL
    if (cleanedSql) {
      await QueryHistory.create({
        datasetName: tableName.replace(/_/g, ' '),
        tableName,
        question,
        sqlQuery: cleanedSql,
        success: false,
        errorMessage: runError,
        resultCount: 0
      });
    }

    res.status(500).json({
      error: 'Failed to process AI SQL query.',
      details: runError,
      generatedSql: cleanedSql || generatedSql
    });
  }
};

/**
 * Controller to fetch query history
 */
export const getQueryHistory = async (req, res) => {
  try {
    const history = await QueryHistory.find({}).sort({ createdAt: -1 }).limit(50);
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/**
 * Controller to generate AI-powered summaries/insights on query results
 */
export const askSqlInsights = async (req, res) => {
  try {
    const { question, sqlQuery, results } = req.body;
    if (!results || results.length === 0) {
      return res.json({ insights: 'No query result rows to analyze.' });
    }

    const systemInstruction = `You are an expert data analyst.
Analyze the dataset query results below and generate 3 key, bulleted, high-value visual takeaways/insights.
Focus strictly on explaining what the data numbers show (trends, highest category, unusual values). Keep it concise and professional.
Avoid writing explanations of the SQL code itself.

User Question: ${question}
Executed SQL: ${sqlQuery}
`;

    // Send a slice of first 30 rows to avoid token overflow but give enough details
    const prompt = `Analyze this dataset result:
${JSON.stringify(results.slice(0, 30), null, 2)}`;

    const insights = await callLLM(prompt, systemInstruction);
    res.json({ insights });
  } catch (error) {
    console.error('Insights Error:', error);
    res.status(500).json({ error: error.message });
  }
};
