import mongoose from 'mongoose';

export const QUESTION_TYPES = [
  'short_text',
  'long_text',
  'multiple_choice',
  'checkbox',
  'dropdown',
  'rating'
];

const questionSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true
    },
    type: {
      type: String,
      required: true,
      enum: QUESTION_TYPES
    },
    label: {
      type: String,
      required: [true, 'Question label is required'],
      trim: true
    },
    required: {
      type: Boolean,
      default: false
    },
    options: {
      type: [String],
      default: []
    }
  },
  { _id: false }
);

const formSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    title: {
      type: String,
      required: [true, 'Form title is required'],
      trim: true,
      default: 'Untitled Form'
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    questions: {
      type: [questionSchema],
      default: []
    },
    themeColor: {
      type: String,
      default: '#4f46e5'
    },
    submitText: {
      type: String,
      trim: true,
      default: 'Submit'
    },
    confirmationMessage: {
      type: String,
      trim: true,
      default: 'Thank you! Your response has been recorded.'
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'draft'
    },
    publicId: {
      type: String,
      required: true,
      unique: true,
      index: true
    }
  },
  { timestamps: true }
);

export default mongoose.model('Form', formSchema);
