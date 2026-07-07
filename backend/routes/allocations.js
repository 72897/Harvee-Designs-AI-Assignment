import express from 'express';
import { 
  triggerAllocation, 
  getAllocationStatistics,
  overrideAllocation
} from '../controllers/allocationController.js';

const router = express.Router();

router.post('/trigger', triggerAllocation);
router.get('/statistics', getAllocationStatistics);
router.post('/override', overrideAllocation);

export default router;
