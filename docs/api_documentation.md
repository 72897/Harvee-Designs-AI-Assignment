# API Documentation

This document describes all API endpoints exposed by the Harvee AI Analytics backend service.

Base URL: `http://localhost:5000/api`

---

## 1. Student Registration API

### Get All Students
*   **Endpoint**: `GET /students`
*   **Response**: `200 OK`
    ```json
    [
      {
        "_id": "60d0fe4f53112b32f0e132b1",
        "studentId": "STU001",
        "name": "Aarav Sharma",
        "marks": 98,
        "category": "General",
        "preferences": [
          { "_id": "60d0fe4f53112b32f0e132a1", "courseName": "Computer Science Engineering" },
          { "_id": "60d0fe4f53112b32f0e132a2", "courseName": "Information Technology" },
          { "_id": "60d0fe4f53112b32f0e132a3", "courseName": "Electronics & Communication" }
        ],
        "allocationStatus": "Allocated",
        "allocatedCourse": "60d0fe4f53112b32f0e132a1",
        "allocatedCategory": "General"
      }
    ]
    ```

### Register a Student
*   **Endpoint**: `POST /students`
*   **Payload**:
    ```json
    {
      "studentId": "STU101",
      "name": "Kunal Singh",
      "marks": 95,
      "category": "OBC",
      "preferences": [
        "60d0fe4f53112b32f0e132a1",
        "60d0fe4f53112b32f0e132a2",
        "60d0fe4f53112b32f0e132a3"
      ],
      "applicationDate": "2026-07-07T00:00:00.000Z"
    }
    ```
*   **Response**: `201 Created`

### Delete a Student
*   **Endpoint**: `DELETE /students/:id`
*   **Response**: `200 OK`

---

## 2. Course Management API

### Get All Courses
*   **Endpoint**: `GET /courses`
*   **Response**: `200 OK`

### Create a Course
*   **Endpoint**: `POST /courses`
*   **Payload**:
    ```json
    {
      "courseName": "Civil Engineering",
      "totalSeats": 5,
      "reservedSeats": {
        "General": 2,
        "OBC": 1,
        "SC": 1,
        "ST": 1
      }
    }
    ```
*   **Response**: `201 Created`

---

## 3. Allocation Processing API

### Trigger Merit-Based Course Allocation
*   **Endpoint**: `POST /allocations/trigger`
*   **Description**: Resets existing allocations and re-allocates all candidates based on merit (marks and date) and reservations.
*   **Response**: `200 OK`
    ```json
    {
      "message": "Allocation process completed successfully.",
      "success": true,
      "totalProcessed": 25,
      "allocatedCount": 21,
      "unallocatedCount": 4
    }
    ```

### Get Allocation Statistics & Dashboard Aggregates
*   **Endpoint**: `GET /allocations/statistics`
*   **Response**: `200 OK`
    ```json
    {
      "summary": {
        "totalStudents": 25,
        "allocatedStudents": 21,
        "unallocatedStudents": 4,
        "pendingStudents": 0
      },
      "courseStats": [...],
      "categoryStats": [...],
      "courseRejectionStats": [...]
    }
    ```

---

## 4. AI Assistant API

### Ask Course Allocation Advisory Assistant (Task 1 Chatbot)
*   **Endpoint**: `POST /ai/allocation-chat`
*   **Payload**:
    ```json
    {
      "question": "Which course had the highest rejection rate?"
    }
    ```
*   **Response**: `200 OK`
    ```json
    {
      "answer": "Computer Science Engineering had the highest rejection rate. There were 12 students who chose it as their first preference, but only 5 General, 3 OBC, 1 SC and 1 ST seats were available, resulting in a rejection rate of..."
    }
    ```

### Ask Natural Language SQL Assistant (Task 2 SQL Assistant)
*   **Endpoint**: `POST /ai/sql-chat`
*   **Description**: Translates natural language questions to read-only SQL, runs it, and returns the query along with rows.
*   **Payload**:
    ```json
    {
      "tableName": "e_commerce_sales",
      "question": "Show top 3 customers by revenue"
    }
    ```
*   **Response**: `200 OK`
    ```json
    {
      "sqlQuery": "SELECT customer_name, SUM(sales_amount) as total_revenue FROM `e_commerce_sales` GROUP BY customer_name ORDER BY total_revenue DESC LIMIT 3",
      "results": [
        { "customer_name": "Tony Stark", "total_revenue": 12500 },
        { "customer_name": "Bruce Wayne", "total_revenue": 8500 },
        { "customer_name": "Sarah Connor", "total_revenue": 3200 }
      ]
    }
    ```

### Get SQL Query History
*   **Endpoint**: `GET /ai/sql-history`
*   **Response**: `200 OK`

---

## 5. Dataset Upload API

### Upload CSV or Excel Dataset
*   **Endpoint**: `POST /datasets/upload`
*   **Payload**: Form-data with key `dataset` (file)
*   **Response**: `200 OK`
    ```json
    {
      "message": "Dataset uploaded and imported successfully into table 'sales_report'.",
      "tableName": "sales_report",
      "rowCount": 150,
      "columns": [
        { "name": "product_id", "originalName": "Product ID", "type": "TEXT" },
        { "name": "quantity", "originalName": "Quantity", "type": "INTEGER" },
        { "name": "price", "originalName": "Price", "type": "REAL" }
      ]
    }
    ```

### Get All Uploaded Datasets
*   **Endpoint**: `GET /datasets`
*   **Response**: `200 OK`
