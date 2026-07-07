import express from 'express';
import { 
  createStudent, 
  getStudents, 
  deleteStudent, 
  bulkImportStudents 
} from '../controllers/studentController.js';

const router = express.Router();

router.post('/', createStudent);
router.get('/', getStudents);
router.delete('/:id', deleteStudent);
router.post('/bulk', bulkImportStudents);

export default router;
