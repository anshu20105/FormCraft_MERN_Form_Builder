import mongoose from 'mongoose';

const answerSchema = new mongoose.Schema(
  {
    questionId: {
      type: String,
      required: true
    },
    value: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    }
  },
  { _id: false }
);

const responseSchema = new mongoose.Schema({
  form: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Form',
    required: true,
    index: true
  },
  answers: {
    type: [answerSchema],
    default: []
  },
  submittedAt: {
    type: Date,
    default: Date.now
  }
});

// Speeds up response listings and timeline analytics for a form
responseSchema.index({ form: 1, submittedAt: -1 });

export default mongoose.model('Response', responseSchema);
