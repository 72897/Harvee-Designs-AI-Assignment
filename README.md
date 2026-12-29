# Harvee Full-Stack Developer Assessment Platform

This repository contains the complete implementation for the Full-Stack Developer evaluation assessment at Harvee Designs. It comprises two AI-powered tasks:
1.  **AI-Powered Student Course Allocation System (Task 1)**: Merit-based university course allocation with category reservation policies and an advisory chatbot.
2.  **AI SQL Assistant (Task 2)**: Natural language to SQL conversion, executing SELECT queries on uploaded CSV/Excel datasets with charts and data exporting.

---

## The problem it solves

A university has to give out course seats by marks, preferences and reserved categories. Done in a spreadsheet, it takes days, and rejected students get no reason. The second task is about people who have data but do not know SQL and wait for a developer with every question.

**What users run into**

- Students ask why they were rejected and nobody can answer quickly
- One mistake in the reservation rules changes every seat after it
- Simple questions about an Excel file need SQL
- A generated query could change or delete data, so only SELECT is allowed

## 🛠️ Technology Stack
*   **Frontend**: React (Vite), Tailwind CSS (Premium Dark Mode + Glassmorphism UI), Lucide Icons, Recharts (Dynamic Visualization), Axios.
*   **Backend**: Node.js, Express.js (ES Modules), Multer (file parsing), csv-parser, xlsx.
*   **Database (Task 1)**: MongoDB (for candidate records, courses, and AI chat logs).
*   **Database (Task 2)**: SQLite (Default zero-config in-process SQL engine) or PostgreSQL (fully supported via `.env` configuration).
*   **AI Integration**: Wrapper supporting Google Gemini API (`gemini-3.5-flash-lite`) or OpenAI API (`gpt-4o-mini`).

---

## 📂 Project Structure
```
harvee_design_kunal/
├── backend/
│   ├── config/           # DB connection pools
│   ├── controllers/      # Route controllers (Allocation, Datasets, LLMs)
│   ├── models/           # Mongoose schemas (Student, Course, QueryHistory)
│   ├── routes/           # Express routes mapping
│   ├── utils/            # Core logical engines (Allocation, SQL Safety, Schema)
│   ├── server.js         # Entry point server
│   └── .env.example      # Env templates
├── frontend/
│   ├── src/
│   │   ├── components/   # Dashboard charts, chatbots, managers, uploaders
│   │   ├── utils/        # Mock data seeder
│   │   ├── App.jsx       # State coordinator
│   │   └── index.css     # Styling tokens
│   └── index.html        # Fonts & configuration
├── docs/                 # Architecture & API details
└── README.md             # Setup guide
```

---

## 🚀 Setup & Execution Guide

### Prerequisites
1.  **Node.js**: Version 22 or newer.
2.  **MongoDB**: Ensure a local MongoDB server is running on `mongodb://localhost:27017` (default port).

### 1. Backend Environment Setup
1.  Navigate to the `backend/` directory:
    ```bash
    cd backend
    ```
2.  Create your `.env` file from the example:
    ```bash
    cp .env.example .env
    ```
3.  Open the newly created `.env` file and supply your API keys:
    ```env
    # Supply either Gemini or OpenAI API Key
    GEMINI_API_KEY=your_gemini_api_key_here
    OPENAI_API_KEY=your_openai_api_key_here
    
    # Define which provider to use: 'gemini' or 'openai'
    AI_PROVIDER=gemini
    ```

### 2. Start Services Concurrently
We packaged a monorepo setup script at the root folder so you can start both frontend and backend development servers in a single terminal.

1.  Open a terminal at the root directory (`harvee_design_kunal/`).
2.  Install dependencies for the workspace, backend, and frontend:
    ```bash
    npm install
    npm run install:all
    ```
3.  Launch both backend (port 5000) and frontend (port 5173) concurrently:
    ```bash
    npm run dev
    ```
4.  Open the frontend application in your browser:
    ```
    http://localhost:5173
    ```

---

## 💡 Quick Evaluation Instructions

### Task 1: Student Course Allocation System
1.  Open the **Student Course Allocation** tab in the UI.
2.  Click the **Seed & Auto Alloc** button. This will instantly seed the database with 4 engineering courses, 25 candidate profiles with varying marks/categories/dates, and trigger the allocation engine.
3.  The dashboard will load with statistics: success rates, course fill limits, category breakdown charts, and rejection analysis tables.
4.  Use the **AI Allocation Advisory Assistant** chatbot on the right panel to ask questions like:
    *   *Which course had the highest rejection rate?*
    *   *Which students did not receive their first preference?*

### Task 2: AI SQL Assistant
1.  Open the **AI SQL Assistant** tab in the UI.
2.  Click **Load E-Commerce Sales Demo CSV** inside the uploader card (or upload your own CSV/Excel file).
3.  A dynamic SQLite/PG table (`e_commerce_sales`) will be created and populate the rows.
4.  Select the table and ask natural language questions in the chat console:
    *   *Show top 3 customers by revenue*
    *   *Find duplicate records*
    *   *Which month generated the highest sales?*
5.  View the generated SQL query, click between **Data Grid** and **Visual Chart** views, or click **Export CSV** to download results.
