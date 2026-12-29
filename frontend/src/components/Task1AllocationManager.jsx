import React, { useState } from 'react';
import axios from 'axios';
import { 
  UserPlus, Award, Calendar, Check, Play, RefreshCw, Trash2, ArrowUpDown, Info
} from 'lucide-react';
import { sampleCourses, sampleStudents } from '../utils/sampleData';

export default function Task1AllocationManager({ 
  students, courses, onRefresh, API_URL 
}) {
  const [showAddCourse, setShowAddCourse] = useState(false);
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [loading, setLoading] = useState(false);

  // Forms states
  const [courseForm, setCourseForm] = useState({
    courseName: '', totalSeats: 10, General: 5, OBC: 3, SC: 1, ST: 1
  });
  const [studentForm, setStudentForm] = useState({
    studentId: '', name: '', marks: 85, category: 'General',
    pref1: '', pref2: '', pref3: '', applicationDate: new Date().toISOString().split('T')[0]
  });

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const showNotification = (msg, isError = false) => {
    if (isError) {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(''), 5000);
    } else {
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(''), 5000);
    }
  };

  // 1. Seed demo data
  const handleSeedData = async () => {
    setLoading(true);
    try {
      // Import courses
      const cRes = await axios.post(`${API_URL}/courses/bulk`, { courses: sampleCourses });
      
      // We must fetch courses first to get their ObjectIds, because student payload in DB requires ObjectIds
      const currentCourses = await axios.get(`${API_URL}/courses`);
      
      // Map names to IDs for student payload
      const mappedStudents = sampleStudents.map(s => {
        const prefIds = s.preferences.map(pName => {
          const matched = currentCourses.data.find(c => c.courseName === pName);
          return matched ? matched._id : null;
        }).filter(Boolean);

        return {
          ...s,
          preferences: prefIds
        };
      });

      // Import students
      const sRes = await axios.post(`${API_URL}/students/bulk`, { students: mappedStudents });
      
      // Trigger Allocation
      const allocRes = await axios.post(`${API_URL}/allocations/trigger`);
      
      showNotification('Demo data seeded and course allocation triggered successfully!');
      onRefresh();
    } catch (error) {
      console.error(error);
      showNotification(error.response?.data?.error || 'Failed to seed data', true);
    } finally {
      setLoading(false);
    }
  };

  // 2. Trigger allocation
  const handleTriggerAllocation = async () => {
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/allocations/trigger`);
      showNotification(`Allocation algorithm run completed! Allocated: ${res.data.allocatedCount}, Unallocated: ${res.data.unallocatedCount}`);
      onRefresh();
    } catch (error) {
      console.error(error);
      showNotification('Failed to run allocation engine.', true);
    } finally {
      setLoading(false);
    }
  };

  // 3. Create course
  const handleCreateCourse = async (e) => {
    e.preventDefault();
    const sum = parseInt(courseForm.General) + parseInt(courseForm.OBC) + parseInt(courseForm.SC) + parseInt(courseForm.ST);
    if (sum !== parseInt(courseForm.totalSeats)) {
      showNotification(`Seat distribution sum (${sum}) must equal total seats (${courseForm.totalSeats})`, true);
      return;
    }

    try {
      await axios.post(`${API_URL}/courses`, {
        courseName: courseForm.courseName,
        totalSeats: parseInt(courseForm.totalSeats),
        reservedSeats: {
          General: parseInt(courseForm.General),
          OBC: parseInt(courseForm.OBC),
          SC: parseInt(courseForm.SC),
          ST: parseInt(courseForm.ST)
        }
      });
      showNotification(`Course ${courseForm.courseName} created successfully.`);
      setCourseForm({ courseName: '', totalSeats: 10, General: 5, OBC: 3, SC: 1, ST: 1 });
      setShowAddCourse(false);
      onRefresh();
    } catch (error) {
      showNotification(error.response?.data?.error || 'Failed to create course', true);
    }
  };

  // 4. Create student
  const handleCreateStudent = async (e) => {
    e.preventDefault();
    const { studentId, name, marks, category, pref1, pref2, pref3, applicationDate } = studentForm;
    if (!pref1 || !pref2 || !pref3) {
      showNotification('Please select 3 different preferences.', true);
      return;
    }
    if (pref1 === pref2 || pref1 === pref3 || pref2 === pref3) {
      showNotification('Preferences must be unique courses.', true);
      return;
    }

    try {
      await axios.post(`${API_URL}/students`, {
        studentId,
        name,
        marks: parseFloat(marks),
        category,
        preferences: [pref1, pref2, pref3],
        applicationDate: new Date(applicationDate)
      });
      showNotification(`Student ${name} registered successfully.`);
      setStudentForm({
        studentId: '', name: '', marks: 85, category: 'General',
        pref1: '', pref2: '', pref3: '', applicationDate: new Date().toISOString().split('T')[0]
      });
      setShowAddStudent(false);
      onRefresh();
    } catch (error) {
      showNotification(error.response?.data?.error || 'Failed to register student', true);
    }
  };

  // 5. Delete student
  const handleDeleteStudent = async (id) => {
    if (!confirm('Are you sure you want to delete this student?')) return;
    try {
      await axios.delete(`${API_URL}/students/${id}`);
      showNotification('Student profile deleted.');
      onRefresh();
    } catch (error) {
      showNotification('Failed to delete student.', true);
    }
  };

  // 6. Delete course
  const handleDeleteCourse = async (id) => {
    if (!confirm('Are you sure you want to delete this course? Doing so will reset allocations.')) return;
    try {
      await axios.delete(`${API_URL}/courses/${id}`);
      showNotification('Course catalog updated.');
      onRefresh();
    } catch (error) {
      showNotification('Failed to delete course.', true);
    }
  };

  // 7. Override allocation
  const handleOverrideAllocation = async (studentId, courseId) => {
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    
    const targetCourseId = courseId === 'unalloc' ? '' : courseId;
    if (courseId === '') return;

    try {
      const res = await axios.post(`${API_URL}/allocations/override`, {
        studentId,
        courseId: targetCourseId
      });
      showNotification(res.data.message);
      onRefresh();
    } catch (error) {
      console.error(error);
      showNotification(error.response?.data?.error || 'Failed to override allocation.', true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Action panel */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-6 glass-panel">
        <div>
          <h2 className="text-xl font-bold text-white">Allocation Management Console</h2>
          <p className="text-xs text-slate-400 mt-1">Manage registration of courses and candidates, or trigger allocation engine.</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowAddCourse(true)}
            className="px-4 py-2 border border-slate-700 rounded-lg text-sm bg-dark-900 text-slate-200 hover:bg-slate-800 transition-colors"
          >
            + Add Course
          </button>
          <button
            onClick={() => setShowAddStudent(true)}
            className="px-4 py-2 border border-slate-700 rounded-lg text-sm bg-dark-900 text-slate-200 hover:bg-slate-800 transition-colors"
          >
            + Register Student
          </button>
          <button
            onClick={handleSeedData}
            disabled={loading}
            className="px-4 py-2 bg-linear-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 rounded-lg text-sm text-white font-medium shadow-md shadow-indigo-500/10 flex items-center space-x-2 disabled:opacity-50"
          >
            {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : null}
            <span>Seed & Auto Alloc</span>
          </button>
          <button
            onClick={handleTriggerAllocation}
            disabled={loading || students.length === 0}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-sm text-white font-semibold flex items-center space-x-2 shadow-md shadow-emerald-500/10 disabled:opacity-50"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Run Allocation</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {errorMsg && (
        <div className="p-4 bg-red-950/40 border border-red-500/30 text-red-400 text-sm rounded-lg flex items-center space-x-2">
          <Info className="h-5 w-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="p-4 bg-emerald-950/40 border border-emerald-500/30 text-emerald-400 text-sm rounded-lg flex items-center space-x-2">
          <Check className="h-5 w-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Course Catalog Table */}
        <div className="glass-panel p-6 xl:col-span-1">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Course Catalog ({courses.length})</h3>
          </div>
          <div className="space-y-4 max-h-[600px] overflow-y-auto pr-1">
            {courses.length === 0 ? (
              <p className="text-sm text-slate-500 py-10 text-center">No courses in catalog. Seed or add a course.</p>
            ) : (
              courses.map(course => {
                const totalAlloc = (course.allocatedSeats.General?.length || 0) +
                  (course.allocatedSeats.OBC?.length || 0) +
                  (course.allocatedSeats.SC?.length || 0) +
                  (course.allocatedSeats.ST?.length || 0);

                return (
                  <div key={course._id} className="p-4 border border-slate-800 rounded-lg bg-dark-950/40 hover:border-slate-700 transition-all">
                    <div className="flex justify-between items-start">
                      <h4 className="font-semibold text-sm text-slate-100">{course.courseName}</h4>
                      <button
                        onClick={() => handleDeleteCourse(course._id)}
                        className="text-slate-500 hover:text-red-400 p-1 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    
                    <div className="mt-3 flex justify-between text-xs text-slate-400">
                      <span>Capacity: <strong className="text-slate-200">{course.totalSeats} seats</strong></span>
                      <span>Allocated: <strong className="text-indigo-400">{totalAlloc} / {course.totalSeats}</strong></span>
                    </div>

                    <div className="mt-3 grid grid-cols-4 gap-1 text-[10px] text-center border-t border-slate-900 pt-3">
                      <div>
                        <div className="text-slate-500 uppercase">GEN</div>
                        <div className="font-semibold text-slate-300">
                          {course.allocatedSeats.General.length}/{course.reservedSeats.General}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500 uppercase">OBC</div>
                        <div className="font-semibold text-slate-300">
                          {course.allocatedSeats.OBC.length}/{course.reservedSeats.OBC}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500 uppercase">SC</div>
                        <div className="font-semibold text-slate-300">
                          {course.allocatedSeats.SC.length}/{course.reservedSeats.SC}
                        </div>
                      </div>
                      <div>
                        <div className="text-slate-500 uppercase">ST</div>
                        <div className="font-semibold text-slate-300">
                          {course.allocatedSeats.ST.length}/{course.reservedSeats.ST}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Registered Students Table */}
        <div className="glass-panel p-6 xl:col-span-2">
          <h3 className="text-lg font-semibold text-white mb-4">Registered Students ({students.length})</h3>
          <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
            {students.length === 0 ? (
              <p className="text-sm text-slate-500 py-20 text-center">No students registered yet. Seed or register a student.</p>
            ) : (
              <table className="min-w-full divide-y divide-slate-800 text-sm">
                <thead>
                  <tr className="text-left text-slate-400">
                    <th className="pb-3 font-semibold">Student ID & Name</th>
                    <th className="pb-3 font-semibold text-center">Marks</th>
                    <th className="pb-3 font-semibold text-center">Category</th>
                    <th className="pb-3 font-semibold">Preferences</th>
                    <th className="pb-3 font-semibold text-center">Status</th>
                    <th className="pb-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-slate-300">
                  {students.map((student) => (
                    <tr key={student._id} className="hover:bg-slate-900/20 transition-colors">
                      <td className="py-3">
                        <div className="font-semibold text-white">{student.name}</div>
                        <div className="text-xs text-slate-500">{student.studentId}</div>
                      </td>
                      <td className="py-3 text-center font-bold text-indigo-400">{student.marks}</td>
                      <td className="py-3 text-center">
                        <span className="px-2 py-0.5 rounded-sm text-[10px] font-bold border border-slate-700 bg-slate-800/50">
                          {student.category}
                        </span>
                      </td>
                      <td className="py-3 max-w-[200px] truncate text-xs">
                        <ol className="list-decimal pl-4 text-slate-400">
                          {student.preferences.map((p, idx) => (
                            <li key={idx} className={idx === 0 ? 'text-slate-200' : ''}>
                              {p.courseName}
                            </li>
                          ))}
                        </ol>
                      </td>
                      <td className="py-3 text-center">
                        <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                          student.allocationStatus === 'Allocated' 
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                            : student.allocationStatus === 'Unallocated' 
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                        }`}>
                          {student.allocationStatus}
                        </span>
                        {student.allocationStatus === 'Allocated' && student.allocatedCourse && (
                          <div className="text-[10px] text-slate-400 mt-1 max-w-[150px] truncate" title={student.allocatedCourse.courseName}>
                            {student.allocatedCourse.courseName} ({student.allocatedCategory} Q)
                          </div>
                        )}
                        <div className="mt-1.5">
                          <select
                            value={student.allocatedCourse?._id || (student.allocationStatus === 'Unallocated' ? 'unalloc' : '')}
                            onChange={(e) => handleOverrideAllocation(student.studentId, e.target.value)}
                            className="bg-dark-950 border border-slate-800 text-[9px] text-slate-400 p-0.5 rounded-sm focus:outline-hidden max-w-[110px]"
                          >
                            <option value="">-- Override --</option>
                            <option value="unalloc">❌ Unallocate</option>
                            {courses.map(c => (
                              <option key={c._id} value={c._id}>
                                🎯 {c.courseName.substring(0, 15)}...
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => handleDeleteStudent(student._id)}
                          className="text-slate-500 hover:text-red-400 p-1"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Add Course Modal */}
      {showAddCourse && (
        <div className="fixed inset-0 bg-dark-950/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="glass-panel p-6 w-full max-w-md border border-slate-700">
            <h3 className="text-lg font-bold text-white mb-4">Add Course</h3>
            <form onSubmit={handleCreateCourse} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 font-semibold mb-1">Course Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Computer Science Engineering"
                  value={courseForm.courseName}
                  onChange={e => setCourseForm({ ...courseForm, courseName: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-800 rounded-sm px-3 py-2 text-sm text-white focus:outline-hidden focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 font-semibold mb-1">Total Seats</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={courseForm.totalSeats}
                    onChange={e => setCourseForm({ ...courseForm, totalSeats: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-sm px-3 py-2 text-sm text-white focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 font-semibold mb-1">General Quota</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={courseForm.General}
                    onChange={e => setCourseForm({ ...courseForm, General: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-sm px-3 py-2 text-sm text-white focus:outline-hidden focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs text-slate-500 font-semibold mb-1">OBC Quota</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={courseForm.OBC}
                    onChange={e => setCourseForm({ ...courseForm, OBC: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-sm px-2 py-1 text-sm text-white focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 font-semibold mb-1">SC Quota</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={courseForm.SC}
                    onChange={e => setCourseForm({ ...courseForm, SC: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-sm px-2 py-1 text-sm text-white focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 font-semibold mb-1">ST Quota</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={courseForm.ST}
                    onChange={e => setCourseForm({ ...courseForm, ST: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-sm px-2 py-1 text-sm text-white focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddCourse(false)}
                  className="px-4 py-2 text-sm text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-sm text-white font-semibold rounded-sm"
                >
                  Create Course
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Student Modal */}
      {showAddStudent && (
        <div className="fixed inset-0 bg-dark-950/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="glass-panel p-6 w-full max-w-lg border border-slate-700">
            <h3 className="text-lg font-bold text-white mb-4">Register Student</h3>
            <form onSubmit={handleCreateStudent} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 font-semibold mb-1">Student ID (Unique)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. STU101"
                    value={studentForm.studentId}
                    onChange={e => setStudentForm({ ...studentForm, studentId: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-sm px-3 py-2 text-sm text-white focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 font-semibold mb-1">Candidate Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Kunal Singh"
                    value={studentForm.name}
                    onChange={e => setStudentForm({ ...studentForm, name: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-sm px-3 py-2 text-sm text-white focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 font-semibold mb-1">Marks (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    required
                    value={studentForm.marks}
                    onChange={e => setStudentForm({ ...studentForm, marks: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-sm px-3 py-2 text-sm text-white focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 font-semibold mb-1">Category</label>
                  <select
                    value={studentForm.category}
                    onChange={e => setStudentForm({ ...studentForm, category: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-sm px-3 py-2 text-sm text-white focus:outline-hidden"
                  >
                    <option value="General">General</option>
                    <option value="OBC">OBC</option>
                    <option value="SC">SC</option>
                    <option value="ST">ST</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 font-semibold mb-1">App Date</label>
                  <input
                    type="date"
                    required
                    value={studentForm.applicationDate}
                    onChange={e => setStudentForm({ ...studentForm, applicationDate: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-sm px-3 py-2 text-sm text-white focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Preferences Selection */}
              <div className="border-t border-slate-800 pt-4">
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Priority Course Preferences</h4>
                {courses.length < 3 ? (
                  <p className="text-xs text-red-400">At least 3 courses must be added to register a student.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-500 font-semibold mb-1">Preference 1</label>
                      <select
                        required
                        value={studentForm.pref1}
                        onChange={e => setStudentForm({ ...studentForm, pref1: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-800 rounded-sm p-2 text-xs text-white focus:outline-hidden"
                      >
                        <option value="">Select Course</option>
                        {courses.map(c => <option key={c._id} value={c._id}>{c.courseName}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 font-semibold mb-1">Preference 2</label>
                      <select
                        required
                        value={studentForm.pref2}
                        onChange={e => setStudentForm({ ...studentForm, pref2: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-800 rounded-sm p-2 text-xs text-white focus:outline-hidden"
                      >
                        <option value="">Select Course</option>
                        {courses.map(c => <option key={c._id} value={c._id}>{c.courseName}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500 font-semibold mb-1">Preference 3</label>
                      <select
                        required
                        value={studentForm.pref3}
                        onChange={e => setStudentForm({ ...studentForm, pref3: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-800 rounded-sm p-2 text-xs text-white focus:outline-hidden"
                      >
                        <option value="">Select Course</option>
                        {courses.map(c => <option key={c._id} value={c._id}>{c.courseName}</option>)}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end space-x-2 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddStudent(false)}
                  className="px-4 py-2 text-sm text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={courses.length < 3}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-sm text-white font-semibold rounded-sm disabled:opacity-50"
                >
                  Register
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
