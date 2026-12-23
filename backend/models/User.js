const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    targetRole: { type: String, default: 'Software Developer' },
    targetTechnology: { type: String, default: 'MERN' },
    experienceLevel: { type: String, default: 'Fresher' },
    // Practice progress
    currentStreak: { type: Number, default: 0 },
    longestStreak: { type: Number, default: 0 },
    lastPracticeDay: { type: String, default: '' },
    todayAnswers: { type: Number, default: 0 },
    totalAnswers: { type: Number, default: 0 },
    dailyGoal: { type: Number, default: 5 }
  },
  { timestamps: true }
);

UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

UserSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

UserSchema.methods.toSafeObject = function () {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    targetRole: this.targetRole,
    targetTechnology: this.targetTechnology,
    experienceLevel: this.experienceLevel
  };
};

module.exports = mongoose.model('User', UserSchema);
