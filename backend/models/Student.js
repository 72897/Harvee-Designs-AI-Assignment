import mongoose from 'mongoose';

const studentSchema = new mongoose.Schema({
  studentId: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  marks: {
    type: Number,
    required: true
  },
  category: {
    type: String,
    required: true,
    enum: ['General', 'OBC', 'SC', 'ST']
  },
  applicationDate: {
    type: Date,
    required: true,
    default: Date.now
  },
  preferences: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  }],
  allocationStatus: {
    type: String,
    required: true,
    enum: ['Pending', 'Allocated', 'Unallocated'],
    default: 'Pending'
  },
  allocatedCourse: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    default: null
  },
  allocatedCategory: {
    type: String,
    enum: ['General', 'OBC', 'SC', 'ST', null],
    default: null
  }
}, {
  timestamps: true
});

const Student = mongoose.model('Student', studentSchema);
export default Student;
