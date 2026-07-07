import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectMongoDB, getSQLConnection } from './config/db.js';

// Route Imports
import studentsRouter from './routes/students.js';
import coursesRouter from './routes/courses.js';
import allocationsRouter from './routes/allocations.js';
import datasetsRouter from './routes/datasets.js';
import aiRouter from './routes/ai.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'UP', 
    timestamp: new Date(),
    sqliteConnected: !!getSQLConnection()
  });
});

// Mount Routes
app.use('/api/students', studentsRouter);
app.use('/api/courses', coursesRouter);
app.use('/api/allocations', allocationsRouter);
app.use('/api/datasets', datasetsRouter);
app.use('/api/ai', aiRouter);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Error:', err);
  res.status(500).json({ 
    error: 'Internal Server Error',
    message: err.message 
  });
});

// Start Database & Express Server
const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectMongoDB();

    // Initialize SQL database
    getSQLConnection();

    app.listen(PORT, () => {
      console.log(`Backend Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Server Initialization Failure:', error);
    process.exit(1);
  }
};

startServer();
