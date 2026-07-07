import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema({
  courseName: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  totalSeats: {
    type: Number,
    required: true
  },
  reservedSeats: {
    General: { type: Number, required: true, default: 0 },
    OBC: { type: Number, required: true, default: 0 },
    SC: { type: Number, required: true, default: 0 },
    ST: { type: Number, required: true, default: 0 }
  },
  allocatedSeats: {
    General: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
    OBC: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
    SC: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }],
    ST: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Student' }]
  }
}, {
  timestamps: true
});

// A virtual to easily get total allocated count
courseSchema.virtual('totalAllocatedCount').get(function() {
  return (this.allocatedSeats.General?.length || 0) +
         (this.allocatedSeats.OBC?.length || 0) +
         (this.allocatedSeats.SC?.length || 0) +
         (this.allocatedSeats.ST?.length || 0);
});

courseSchema.set('toJSON', { virtuals: true });
courseSchema.set('toObject', { virtuals: true });

const Course = mongoose.model('Course', courseSchema);
export default Course;
