import Student from '../models/Student.js';
import Course from '../models/Course.js';

export const createStudent = async (req, res) => {
  try {
    const { studentId, name, marks, category, preferences, applicationDate } = req.body;

    // Check if studentId already exists
    const existing = await Student.findOne({ studentId });
    if (existing) {
      return res.status(400).json({ error: `Student ID ${studentId} already registered.` });
    }

    // Verify preferences exist
    if (!preferences || preferences.length !== 3) {
      return res.status(400).json({ error: 'Please provide exactly 3 preferred courses.' });
    }

    const newStudent = new Student({
      studentId,
      name,
      marks,
      category,
      preferences,
      applicationDate: applicationDate ? new Date(applicationDate) : new Date()
    });

    await newStudent.save();
    res.status(201).json(newStudent);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getStudents = async (req, res) => {
  try {
    const students = await Student.find({})
      .populate('preferences')
      .populate('allocatedCourse')
      .sort({ createdAt: -1 });
    res.json(students);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Student.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Student not found.' });
    }
    
    // Also remove from Course allocated lists if they were allocated
    if (deleted.allocatedCourse) {
      const course = await Course.findById(deleted.allocatedCourse);
      if (course) {
        const cat = deleted.allocatedCategory || 'General';
        course.allocatedSeats[cat] = course.allocatedSeats[cat].filter(
          sId => sId.toString() !== id
        );
        await course.save();
      }
    }

    res.json({ message: 'Student deleted successfully.' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const bulkImportStudents = async (req, res) => {
  try {
    const { students } = req.body;
    if (!Array.isArray(students)) {
      return res.status(400).json({ error: 'Payload must contain a students array.' });
    }

    const imported = [];
    for (const s of students) {
      // Find course IDs by names for preferences
      const preferencesIds = [];
      for (const prefName of s.preferences) {
        const course = await Course.findOne({ courseName: prefName });
        if (course) {
          preferencesIds.push(course._id);
        }
      }

      if (preferencesIds.length !== 3) {
        // Fallback or ignore if course names aren't matched
        continue;
      }

      // Check if student exists
      const exists = await Student.findOne({ studentId: s.studentId });
      if (exists) {
        exists.name = s.name;
        exists.marks = s.marks;
        exists.category = s.category;
        exists.preferences = preferencesIds;
        exists.applicationDate = s.applicationDate ? new Date(s.applicationDate) : new Date();
        exists.allocationStatus = 'Pending';
        exists.allocatedCourse = null;
        exists.allocatedCategory = null;
        await exists.save();
        imported.push(exists);
      } else {
        const newStudent = new Student({
          studentId: s.studentId,
          name: s.name,
          marks: s.marks,
          category: s.category,
          preferences: preferencesIds,
          applicationDate: s.applicationDate ? new Date(s.applicationDate) : new Date()
        });
        await newStudent.save();
        imported.push(newStudent);
      }
    }

    res.json({ message: `Successfully imported/updated ${imported.length} students.` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
