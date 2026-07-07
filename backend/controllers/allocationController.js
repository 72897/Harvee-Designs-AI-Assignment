import { runAllocationProcess } from '../utils/allocationEngine.js';
import Student from '../models/Student.js';
import Course from '../models/Course.js';

export const triggerAllocation = async (req, res) => {
  try {
    const result = await runAllocationProcess();
    res.json({
      message: 'Allocation process completed successfully.',
      ...result
    });
  } catch (error) {
    console.error('Trigger Allocation Error:', error);
    res.status(500).json({ error: error.message });
  }
};

export const getAllocationStatistics = async (req, res) => {
  try {
    const totalStudents = await Student.countDocuments({});
    const allocatedStudents = await Student.countDocuments({ allocationStatus: 'Allocated' });
    const unallocatedStudents = await Student.countDocuments({ allocationStatus: 'Unallocated' });
    const pendingStudents = await Student.countDocuments({ allocationStatus: 'Pending' });

    const courses = await Course.find({});
    
    // 1. Course-wise metrics
    const courseStats = courses.map(course => {
      const generalAlloc = course.allocatedSeats.General.length;
      const obcAlloc = course.allocatedSeats.OBC.length;
      const scAlloc = course.allocatedSeats.SC.length;
      const stAlloc = course.allocatedSeats.ST.length;
      const totalAllocated = generalAlloc + obcAlloc + scAlloc + stAlloc;

      return {
        id: course._id,
        courseName: course.courseName,
        totalSeats: course.totalSeats,
        allocatedCount: totalAllocated,
        availableSeats: Math.max(0, course.totalSeats - totalAllocated),
        fillRate: course.totalSeats > 0 ? ((totalAllocated / course.totalSeats) * 100).toFixed(1) : 0,
        breakdown: {
          General: generalAlloc,
          OBC: obcAlloc,
          SC: scAlloc,
          ST: stAlloc
        }
      };
    });

    // 2. Category-wise metrics
    const categories = ['General', 'OBC', 'SC', 'ST'];
    const categoryStats = await Promise.all(
      categories.map(async (cat) => {
        const totalInCat = await Student.countDocuments({ category: cat });
        const allocatedInCat = await Student.countDocuments({ category: cat, allocationStatus: 'Allocated' });
        const unallocatedInCat = await Student.countDocuments({ category: cat, allocationStatus: 'Unallocated' });
        
        return {
          category: cat,
          total: totalInCat,
          allocated: allocatedInCat,
          unallocated: unallocatedInCat,
          allocationRate: totalInCat > 0 ? ((allocatedInCat / totalInCat) * 100).toFixed(1) : 0
        };
      })
    );

    // 3. Rejection Rates per course (First Preference Rejection)
    // Formula: (Students whose 1st preference was course X, but got allocated elsewhere or not at all) / (Total who chose X as 1st preference) * 100
    const students = await Student.find({}).populate('preferences');
    
    const courseRejectionStats = courses.map(course => {
      // Find students whose first preference is this course
      const firstPrefStudents = students.filter(s => 
        s.preferences.length > 0 && s.preferences[0]._id.toString() === course._id.toString()
      );
      
      const totalFirstPrefCount = firstPrefStudents.length;
      
      // Of these, find how many did NOT get allocated to this course (either allocated to 2nd/3rd, or not allocated at all)
      const rejectedFirstPrefCount = firstPrefStudents.filter(s => 
        !s.allocatedCourse || s.allocatedCourse.toString() !== course._id.toString()
      ).length;

      return {
        courseName: course.courseName,
        firstPreferenceDemand: totalFirstPrefCount,
        rejectedFirstPreferenceCount: rejectedFirstPrefCount,
        rejectionRate: totalFirstPrefCount > 0 ? ((rejectedFirstPrefCount / totalFirstPrefCount) * 100).toFixed(1) : 0
      };
    });

    res.json({
      summary: {
        totalStudents,
        allocatedStudents,
        unallocatedStudents,
        pendingStudents
      },
      courseStats,
      categoryStats,
      courseRejectionStats
    });

  } catch (error) {
    console.error('Get Stats Error:', error);
    res.status(500).json({ error: error.message });
  }
};

export const overrideAllocation = async (req, res) => {
  try {
    const { studentId, courseId } = req.body;

    const student = await Student.findOne({ studentId });
    if (!student) {
      return res.status(404).json({ error: 'Student not found.' });
    }

    // Remove from previous allocation
    if (student.allocatedCourse) {
      const oldCourse = await Course.findById(student.allocatedCourse);
      if (oldCourse) {
        const cat = student.allocatedCategory || 'General';
        oldCourse.allocatedSeats[cat] = oldCourse.allocatedSeats[cat].filter(
          id => id.toString() !== student._id.toString()
        );
        await oldCourse.save();
      }
    }

    // Allocate to new course or unallocate
    if (courseId) {
      const newCourse = await Course.findById(courseId);
      if (!newCourse) {
        return res.status(404).json({ error: 'Selected course not found.' });
      }

      const cat = student.category;
      if (cat !== 'General' && newCourse.allocatedSeats[cat].length < newCourse.reservedSeats[cat]) {
        newCourse.allocatedSeats[cat].push(student._id);
        student.allocatedCategory = cat;
      } else {
        newCourse.allocatedSeats.General.push(student._id);
        student.allocatedCategory = 'General';
      }

      await newCourse.save();
      student.allocatedCourse = newCourse._id;
      student.allocationStatus = 'Allocated';
    } else {
      student.allocatedCourse = null;
      student.allocatedCategory = null;
      student.allocationStatus = 'Unallocated';
    }

    await student.save();
    res.json({
      message: `Successfully overridden allocation for candidate '${student.name}'`,
      student
    });
  } catch (error) {
    console.error('Override Allocation Error:', error);
    res.status(500).json({ error: error.message });
  }
};
