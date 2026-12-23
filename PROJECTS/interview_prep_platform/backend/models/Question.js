const mongoose = require('mongoose');

const QuestionSchema = new mongoose.Schema(
  {
    category: { type: String, enum: ['technical', 'hr', 'coding', 'mcq'], required: true },
    topic: { type: String, required: true },
    role: { type: String, default: 'Software Developer' },
    technology: { type: String, default: 'MERN' },
    experience: { type: String, default: 'Fresher' },
    difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'easy' },
    text: { type: String, required: true },
    options: [{ type: String }],
    correctOptionIndex: { type: Number },
    keywords: [{ type: String }],
    idealAnswerNotes: { type: String, default: '' },
    followUps: [{ type: String }],
    source: { type: String, enum: ['bank', 'ai'], default: 'bank' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Question', QuestionSchema);
