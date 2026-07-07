import mongoose from 'mongoose';

const queryHistorySchema = new mongoose.Schema({
  datasetName: {
    type: String,
    required: true,
    trim: true
  },
  tableName: {
    type: String,
    required: true,
    trim: true
  },
  question: {
    type: String,
    required: true,
    trim: true
  },
  sqlQuery: {
    type: String,
    required: true
  },
  success: {
    type: Boolean,
    required: true
  },
  errorMessage: {
    type: String,
    default: null
  },
  resultCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

const QueryHistory = mongoose.model('QueryHistory', queryHistorySchema);
export default QueryHistory;
