# System Architecture & Design Document

This document explains the technical architecture, database schemas, AI integrations, security aspects, and challenge resolutions for the Harvee AI Analytics Platform.

---

## 1. System Architecture

The application is built on a **decoupled MERN architecture** combined with a **serverless dynamic SQL execution engine**:

```
 ┌─────────────────────────────────────────────────────────┐
 │                   React client (Vite)                   │
 └────────────────────────────┬────────────────────────────┘
                              │ HTTP Requests
                              ▼
 ┌─────────────────────────────────────────────────────────┐
 │                   Express.js Backend                    │
 └──────┬─────────────────────┬─────────────────────┬──────┘
        │                     │                     │
        ▼                     ▼                     ▼
 ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
 │  MongoDB     │     │  SQLite / PG │     │  LLM APIs    │
 │ (Task 1 data)│     │ (Task 2 data)│     │(Gemini/OpenAI│
 └──────────────┘     └──────────────┘     └──────────────┘
```

*   **Frontend**: Built with React.js using Vite. The user interface leverages Tailwind CSS for styling, incorporating custom dark mode tokens, glassmorphism containers, and interactive states. Recharts is utilized for interactive analytics and dynamic graphs.
*   **Backend**: Node.js & Express.js server utilizing ES Modules. Multer acts as the file parser for handling incoming dataset uploads.
*   **Database (Task 1)**: MongoDB stores Candidate Registrations, Course Catalog details, and AI Query History. Mongoose is used as the Object Data Modeling (ODM) layer.
*   **Database (Task 2)**: SQLite is integrated as the default SQL engine (PostgreSQL is fully supported as an option through the `.env` file). Dynamic table creation and data insertion are handled dynamically via JS-SQL mapping.
*   **AI Integration**: Wrapper around Gemini (via Google Generative AI SDK) and OpenAI. It abstracts model prompts, handles context injection for allocations, converts natural language questions into SQL SELECT queries, and heals incorrect queries in real-time.

---

## 2. Database Design Decisions

### Task 1: Student Course Allocation System
We designed a normalized MongoDB schema to manage courses and candidates deterministically:
*   **Course Document**: Holds the total seat capacity and tracks available slots by mapping category limits (`General`, `OBC`, `SC`, `ST`) to matching candidate ObjectIds. Using nested category arrays (`allocatedSeats.General`, etc.) makes seat utilization queries and category checks atomic.
*   **Student Document**: Tracks the candidate's scores, category, application date, and lists exactly 3 preferred courses as ObjectIds. This design allows simple updates to allocation states without deleting or corrupting historical profile data.

### Task 2: AI SQL Assistant
To manage dynamic table creation from arbitrary user CSV/Excel files:
*   **Dynamic SQLite/Postgres schemas**: Datasets are read as raw JSON objects, and their types (INTEGER, REAL, TEXT) are inferred by sampling the first 100 rows.
*   **Identifier Sanitization**: Column names and table names are sanitized to prevent syntax errors (alphanumeric and underscores only, converted to lowercase, prefixed with an underscore if starting with numbers).
*   **Index Creation**: SQLite automatically creates indices for Primary Keys (`row_id`) to optimize SELECT queries.

---

## 3. Allocation Engine Algorithm

Our allocation algorithm guarantees merit-based fair-quota allocation matching Indian university regulations:
1.  **Sorting**: Sort all students by `marks` in descending order. For ties, sort by `applicationDate` in ascending order (earlier applications get higher priority).
2.  **Quota Flow**:
    *   For each student, evaluate their course preferences in order.
    *   **Open Competition (General)**: Try to allocate from the General quota of the course first, regardless of the student's category. If a reserved student qualifies on merit, they occupy a General seat (preserving their reserved quota for peers).
    *   **Reserved Quota**: If the General quota is full, check if the student belongs to a reserved category (`OBC`/`SC`/`ST`). If yes, check seat availability in their specific quota and allocate if available.
    *   If no seats are available in the current preference, evaluate the next preference. If all preferences are exhausted, the student is marked `Unallocated`.

---

## 4. AI Integration Approach

### Task 1: Contextual Advisory chatbot
We inject courses and students data aggregates in JSON format into the LLM system prompt. Since the dataset size is moderate, feeding the actual state ensures the assistant produces 100% accurate, zero-hallucination stats about course fill rates and candidate rejection details.

### Task 2: Prompt-to-SQL & Self-Healing
1.  **Schema Injection**: We extract the table schema (columns and data types) and include the first 3 rows of data in the system instructions. This teaches the model what kind of values are stored (e.g. date formats, categories, currencies) and helps it write perfect queries.
2.  **Self-Healing Loop**: If the LLM generates a syntactically invalid SQL query that crashes during execution, the backend catches the error. It sends the failed query and the database error message back to the LLM to get a corrected query. This automatic correction handles schema mismatch and syntax differences seamlessly.

---

## 5. Security & Safety Considerations

*   **SQL Injection Prevention**: All CSV/Excel data insertion uses parameterized queries (e.g. `INSERT INTO table (cols) VALUES (?, ?)`), securing the database against malicious cell values in uploaded files.
*   **Banned Write Keywords**: AI-generated SQL queries are inspected on the backend using a strict validator. Any query containing keywords like `DROP`, `DELETE`, `UPDATE`, `INSERT`, `ALTER`, `TRUNCATE`, `CREATE`, `REPLACE` is blocked immediately to prevent database tampering or data loss. Only read-only `SELECT` and `WITH` statements are permitted.
*   **Rate Limiting / Payload Limits**: Express limits payload sizes to 50MB to prevent Denial of Service (DoS) attacks via oversized CSV file uploads.

---

## 6. Challenges Faced & Solutions

*   **Challenge 1: Native SQLite compiling errors on Windows**
    *   *Solution*: Configured `sqlite3` which has pre-built binaries for Node on Windows, avoiding node-gyp compilation issues during setups. We also abstracted the connection so PostgreSQL can be connected instantly via pg pool.
*   **Challenge 2: SQLite Parameter Limit Overflow (SQLITE_ERROR: too many SQLVariables)**
    *   *Solution*: SQLite has a default limit of 999 parameters. When bulk inserting a CSV of 100 rows with 10 columns, parameters total 1000, crashing the engine. We solved this by batching insert operations dynamically based on the number of columns.
*   **Challenge 3: Hallucinations in generated SQL column names**
    *   *Solution*: Solved by passing the exact database schema columns and 3 sample rows to the LLM as system instructions, forcing it to stick strictly to valid column names.
