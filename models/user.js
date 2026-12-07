// Mongoose model for a registered user (saved in MongoDB Atlas).
// We NEVER store the real password, only a bcrypt hash of it.
var mongoose = require('mongoose');

var userSchema = new mongoose.Schema(
  {
    name:         { type: String, required: true, trim: true },
    // unique: true makes MongoDB refuse two accounts with the same email
    email:        { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
