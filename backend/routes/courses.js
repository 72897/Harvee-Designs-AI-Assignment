import express from 'express';
import { 
  createCourse, 
  getCourses, 
  deleteCourse, 
  bulkImportCourses 
} from '../controllers/courseController.js';

const router = express.Router();

router.post('/', createCourse);
router.get('/', getCourses);
router.delete('/:id', deleteCourse);
router.post('/bulk', bulkImportCourses);

export default router;
