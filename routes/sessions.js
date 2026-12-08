// Routes for creating, editing, deleting, joining and leaving study sessions.
// EVERY route here uses requireLogin, so you must be logged in to use them.
var express = require('express');
var router = express.Router();
var Session = require('../models/session');
var requireLogin = require('../middleware/auth').requireLogin;

// Only the user who created a session may change it
function isOwner(studySession, req) {
  return studySession.owner && studySession.owner.toString() === req.session.userId;
}

// Turn the form fields into an object for Mongoose (used by create and edit)
function fieldsFromForm(body) {
  return {
    title: body.title,
    course: body.course,
    topic: body.topic,
    host: body.host,
    location: body.location,
    date: body.date,
    startTime: body.startTime,
    maxStudents: body.maxStudents || 6, // 6 seats if the box is left empty
    description: body.description,
    status: body.status || 'Open'
  };
}

/* ---------- CREATE ---------- */

/* GET /sessions/new - empty form (host name is prefilled with the logged-in user) */
router.get('/new', requireLogin, function (req, res) {
  res.render('session-form', {
    title: 'Create a Session',
    heading: 'Create a Study Session',
    formAction: '/sessions',
    submitLabel: 'Create Session',
    showStatus: false,
    error: null,
    form: { host: req.session.userName }
  });
});

/* POST /sessions - save a new session, remembering who owns it */
router.post('/', requireLogin, async function (req, res) {
  try {
    var data = fieldsFromForm(req.body);
    data.owner = req.session.userId;
    await Session.create(data);
    res.redirect('/');
  } catch (err) {
    res.status(400).render('session-form', {
      title: 'Create a Session',
      heading: 'Create a Study Session',
      formAction: '/sessions',
      submitLabel: 'Create Session',
      showStatus: false,
      error: err.message,
      form: req.body
    });
  }
});

/* ---------- UPDATE ---------- */

/* GET /sessions/:id/edit - form filled in with the current values */
router.get('/:id/edit', requireLogin, async function (req, res, next) {
  try {
    var s = await Session.findById(req.params.id);
    if (!s) return next(); // not found -> 404 page
    if (!isOwner(s, req)) return res.status(403).render('error', { title: 'Not allowed', message: 'You can only edit your own sessions.', error: {} });

    res.render('session-form', {
      title: 'Edit Session',
      heading: 'Edit Study Session',
      formAction: '/sessions/' + s._id + '/edit',
      submitLabel: 'Save Changes',
      showStatus: true,
      error: null,
      form: {
        title: s.title, course: s.course, topic: s.topic, host: s.host,
        location: s.location, date: s.date.toISOString().slice(0, 10),
        startTime: s.startTime, maxStudents: s.maxStudents,
        description: s.description, status: s.status
      }
    });
  } catch (err) {
    next(); // a bad id (CastError) also becomes a 404
  }
});

/* POST /sessions/:id/edit - save the changes */
router.post('/:id/edit', requireLogin, async function (req, res, next) {
  try {
    var s = await Session.findById(req.params.id);
    if (!s) return next();
    if (!isOwner(s, req)) return res.status(403).render('error', { title: 'Not allowed', message: 'You can only edit your own sessions.', error: {} });

    // The host cannot remove seats that students have already taken
    var fields = fieldsFromForm(req.body);
    if (Number(fields.maxStudents) < s.attendees.length) {
      throw new Error(s.attendees.length + ' students have already joined, so max students cannot be lower than that.');
    }

    s.set(fields);                   // copy the new values onto the document
    await s.save();                  // save() also runs the schema validation
    res.redirect('/');
  } catch (err) {
    res.status(400).render('session-form', {
      title: 'Edit Session',
      heading: 'Edit Study Session',
      formAction: '/sessions/' + req.params.id + '/edit',
      submitLabel: 'Save Changes',
      showStatus: true,
      error: err.message,
      form: req.body
    });
  }
});

/* ---------- DELETE ---------- */

/* POST /sessions/:id/delete - remove the session (forms can only POST, so we use POST) */
router.post('/:id/delete', requireLogin, async function (req, res, next) {
  try {
    var s = await Session.findById(req.params.id);
    if (!s) return next();
    if (!isOwner(s, req)) return res.status(403).render('error', { title: 'Not allowed', message: 'You can only delete your own sessions.', error: {} });

    await s.deleteOne();
    res.redirect('/');
  } catch (err) {
    next();
  }
});

/* ---------- JOIN and LEAVE ---------- */

/* POST /sessions/:id/join - take a seat */
router.post('/:id/join', requireLogin, async function (req, res, next) {
  try {
    var userId = req.session.userId;

    // Check for a free seat and take it in ONE database step. If two students
    // click Join at the same moment, only one of them can get the last seat.
    var result = await Session.updateOne(
      {
        _id: req.params.id,
        status: 'Open',
        owner: { $ne: userId },     // the host does not need a seat
        attendees: { $ne: userId }, // not joined already
        // number of students joined < max students
        $expr: { $lt: [{ $size: { $ifNull: ['$attendees', []] } }, '$maxStudents'] }
      },
      { $addToSet: { attendees: userId } }
    );
    if (result.modifiedCount === 1) return res.redirect('/');

    // Nothing changed, so find out why
    var s = await Session.findById(req.params.id);
    if (!s) return next(); // not found -> 404 page
    if (s.hasJoined(userId)) return res.redirect('/'); // for example a double click
    var message = isOwner(s, req) ? 'You are hosting this session.' : 'Sorry, this session is full or closed.';
    res.status(409).render('error', { title: 'Cannot join', message: message, error: {} });
  } catch (err) {
    next(); // a bad id (CastError) also becomes a 404
  }
});

/* POST /sessions/:id/leave - give the seat back */
router.post('/:id/leave', requireLogin, async function (req, res, next) {
  try {
    // $pull removes this user from the attendees list
    await Session.updateOne({ _id: req.params.id }, { $pull: { attendees: req.session.userId } });
    res.redirect('/');
  } catch (err) {
    next();
  }
});

module.exports = router;
