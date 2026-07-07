import Student from '../models/Student.js';
import Course from '../models/Course.js';

/**
 * Runs the merit-based course allocation algorithm with reservations.
 * 
 * Rules:
 * 1. Students with higher marks receive higher priority.
 * 2. If marks are equal, the student with the earlier application date receives priority.
 * 3. Students compete for General (Open) seats first, regardless of their category.
 * 4. If General seats are full, students from reserved categories (OBC/SC/ST) compete for their respective reserved seats.
 * 5. Evaluates preferences in order (Priority 1, then 2, then 3).
 * 6. Each student receives at most one course allocation.
 */
export const runAllocationProcess = async () => {
  // 1. Reset all previous allocations
  await Student.updateMany({}, {
    allocationStatus: 'Pending',
    allocatedCourse: null,
    allocatedCategory: null
  });

  await Course.updateMany({}, {
    'allocatedSeats.General': [],
    'allocatedSeats.OBC': [],
    'allocatedSeats.SC': [],
    'allocatedSeats.ST': []
  });

  // 2. Fetch all students and courses
  const students = await Student.find({}).populate('preferences');
  const courses = await Course.find({});

  // Map courses by ID for quick lookups and updates during the loop
  const courseMap = new Map(courses.map(c => [c._id.toString(), c]));

  // 3. Sort students: marks descending, applicationDate ascending
  const sortedStudents = [...students].sort((a, b) => {
    if (b.marks !== a.marks) {
      return b.marks - a.marks; // Higher marks first
    }
    return new Date(a.applicationDate) - new Date(b.applicationDate); // Earlier application date first
  });

  const allocationResults = [];

  // 4. Run allocation loop
  for (const student of sortedStudents) {
    let isAllocated = false;

    for (let prefIndex = 0; prefIndex < student.preferences.length; prefIndex++) {
      const prefCourseRef = student.preferences[prefIndex];
      const course = courseMap.get(prefCourseRef._id.toString());

      if (!course) continue;

      // Check General seat availability
      const generalLimit = course.reservedSeats.General || 0;
      const generalAllocatedCount = course.allocatedSeats.General.length;

      if (generalAllocatedCount < generalLimit) {
        // Allocate student under General quota (Open merit)
        course.allocatedSeats.General.push(student._id);
        student.allocationStatus = 'Allocated';
        student.allocatedCourse = course._id;
        student.allocatedCategory = 'General';
        isAllocated = true;
        break;
      }

      // If General is full, check reserved category quota if applicable
      const studentCat = student.category;
      if (studentCat !== 'General') {
        const catLimit = course.reservedSeats[studentCat] || 0;
        const catAllocatedCount = course.allocatedSeats[studentCat].length;

        if (catAllocatedCount < catLimit) {
          // Allocate student under their specific category reserved quota
          course.allocatedSeats[studentCat].push(student._id);
          student.allocationStatus = 'Allocated';
          student.allocatedCourse = course._id;
          student.allocatedCategory = studentCat;
          isAllocated = true;
          break;
        }
      }
    }

    if (!isAllocated) {
      student.allocationStatus = 'Unallocated';
      student.allocatedCourse = null;
      student.allocatedCategory = null;
    }

    allocationResults.push(student);
  }

  // 5. Save all modifications back to the DB
  // Save all courses
  for (const course of courseMap.values()) {
    await course.save();
  }

  // Save all students
  for (const student of allocationResults) {
    await student.save();
  }

  console.log(`Allocation completed. Total processed: ${sortedStudents.length}`);
  return {
    success: true,
    totalProcessed: sortedStudents.length,
    allocatedCount: allocationResults.filter(s => s.allocationStatus === 'Allocated').length,
    unallocatedCount: allocationResults.filter(s => s.allocationStatus === 'Unallocated').length
  };
};
