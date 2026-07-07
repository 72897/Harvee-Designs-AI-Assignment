import express from 'express';
import { 
  askAllocationAssistant, 
  askSqlAssistant, 
  getQueryHistory,
  askSqlInsights
} from '../controllers/aiController.js';

const router = express.Router();

router.post('/allocation-chat', askAllocationAssistant);
router.post('/sql-chat', askSqlAssistant);
router.post('/sql-insights', askSqlInsights);
router.get('/sql-history', getQueryHistory);

export default router;
