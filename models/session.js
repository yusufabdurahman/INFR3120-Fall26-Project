// Mongoose model for a StudyHive study session.
// A schema describes what fields a document in MongoDB can have.
var mongoose = require('mongoose');

var sessionSchema = new mongoose.Schema(
  {
    title:        { type: String, required: true, trim: true },   // e.g. "Midterm review"
    course:       { type: String, required: true, trim: true },   // e.g. "INFR3120"
    topic:        { type: String, trim: true },                   // e.g. "Express routing"
    host:         { type: String, required: true, trim: true },   // name of the student hosting
    location:     { type: String, required: true, trim: true },   // room, library or online link
    date:         { type: Date, required: true },                 // day of the session
    startTime:    { type: String, required: true },               // "14:30"
    maxStudents:  { type: Number, default: 6, min: 2, max: 50 },  // capacity
    description:  { type: String, trim: true },
    status:       { type: String, enum: ['Open', 'Full', 'Completed'], default: 'Open' },
    // The user who created the session. Only this user can edit or delete it.
    owner:        { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    // The users who joined. Each one takes a seat (the host does not).
    attendees:    [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

// How many seats are still free (never below 0)
sessionSchema.methods.spotsLeft = function () {
  return Math.max(0, this.maxStudents - this.attendees.length);
};

// The status to show on the page. An Open session turns Full when every seat is
// taken, and goes back to Open when someone leaves. Full or Completed chosen by
// the host on the edit form always stays.
sessionSchema.methods.displayStatus = function () {
  if (this.status === 'Open' && this.spotsLeft() === 0) return 'Full';
  return this.status;
};

// Has this user joined the session?
sessionSchema.methods.hasJoined = function (userId) {
  return this.attendees.some(function (id) { return id.toString() === userId; });
};

module.exports = mongoose.model('Session', sessionSchema);
