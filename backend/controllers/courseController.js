import Course from '../models/Course.js';
import Student from '../models/Student.js';

export const createCourse = async (req, res) => {
  try {
    const { courseName, totalSeats, reservedSeats } = req.body;

    const existing = await Course.findOne({ courseName });
    if (existing) {
      return res.status(400).json({ error: `Course ${courseName} already exists.` });
    }

    // Verify seat sum matches totalSeats
    const reservedSum = (reservedSeats.General || 0) + 
                        (reservedSeats.OBC || 0) + 
                        (reservedSeats.SC || 0) + 
                        (reservedSeats.ST || 0);

    if (reservedSum !== totalSeats) {
      return res.status(400).json({ 
        error: `Sum of reserved seats (${reservedSum}) must equal total seats (${totalSeats}).` 
      });
    }

    const newCourse = new Course({
      courseName,
      totalSeats,
      reservedSeats
    });

    await newCourse.save();
    res.status(201).json(newCourse);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getCourses = async (req, res) => {
  try {
    const courses = await Course.find({}).sort({ courseName: 1 });
    res.json(courses);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteCourse = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Course.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Course not found.' });
    }

    // Reset students allocated to this course
    await Student.updateMany(
      { allocatedCourse: id },
      { allocationStatus: 'Pending', allocatedCourse: null, allocatedCategory: null }
    );

    res.json({ message: 'Course deleted successfully.' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const bulkImportCourses = async (req, res) => {
  try {
    const { courses } = req.body;
    if (!Array.isArray(courses)) {
      return res.status(400).json({ error: 'Payload must contain a courses array.' });
    }

    const imported = [];
    for (const c of courses) {
      const exists = await Course.findOne({ courseName: c.courseName });
      
      // Calculate seats
      const reservedSum = (c.reservedSeats.General || 0) + 
                          (c.reservedSeats.OBC || 0) + 
                          (c.reservedSeats.SC || 0) + 
                          (c.reservedSeats.ST || 0);
      
      if (reservedSum !== c.totalSeats) {
        continue;
      }

      if (exists) {
        exists.totalSeats = c.totalSeats;
        exists.reservedSeats = c.reservedSeats;
        exists.allocatedSeats = { General: [], OBC: [], SC: [], ST: [] };
        await exists.save();
        imported.push(exists);
      } else {
        const newCourse = new Course({
          courseName: c.courseName,
          totalSeats: c.totalSeats,
          reservedSeats: c.reservedSeats
        });
        await newCourse.save();
        imported.push(newCourse);
      }
    }

    // Since course seats changed, reset student allocations
    await Student.updateMany({}, {
      allocationStatus: 'Pending',
      allocatedCourse: null,
      allocatedCategory: null
    });

    res.json({ message: `Successfully imported/updated ${imported.length} courses.` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
