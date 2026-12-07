// Load variables from the .env file (MONGODB_URI, SESSION_SECRET) BEFORE anything else.
// The .env file is in .gitignore so passwords never reach GitHub.
require('dotenv').config();

var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
var mongoose = require('mongoose');
var session = require('express-session');
var MongoStore = require('connect-mongo');

var indexRouter = require('./routes/index');
var sessionsRouter = require('./routes/sessions');
var authRouter = require('./routes/auth');

var app = express();

// Render (and most clouds) put a proxy in front of our app. This lets Express
// know the original request was https so session cookies work correctly.
app.set('trust proxy', 1);

// ---- Database connection (MongoDB Atlas via Mongoose) ----
if (!process.env.MONGODB_URI) {
  console.warn('MONGODB_URI is not set. Add your Atlas connection string to the .env file.');
} else {
  mongoose
    .connect(process.env.MONGODB_URI)
    .then(function () { console.log('Connected to MongoDB'); })
    .catch(function (err) { console.error('MongoDB connection error:', err.message); });
}

// ---- View engine setup (EJS) ----
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

// ---- Middleware (from the express-generator template) ----
app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false })); // lets us read <form> POST data
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// ---- Login sessions ----
// A session remembers who is logged in between page loads. The browser keeps a
// cookie with a random id, and the session data itself is stored in MongoDB
// (connect-mongo) so users stay logged in even if the server restarts.
if (!process.env.SESSION_SECRET) {
  console.warn('SESSION_SECRET is not set. Add a long random text to .env and to Render.');
}
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-only-secret-change-me', // signs the cookie
  resave: false,              // do not re-save sessions that did not change
  saveUninitialized: false,   // do not create a session until someone logs in
  store: process.env.MONGODB_URI
    ? MongoStore.create({ mongoUrl: process.env.MONGODB_URI, collectionName: 'sessions_login' })
    : undefined,              // falls back to memory if there is no database
  cookie: {
    httpOnly: true,           // JavaScript in the browser cannot read the cookie
    sameSite: 'lax',          // basic protection against cross-site requests
    secure: 'auto',           // use https-only cookies when the site is on https
    maxAge: 1000 * 60 * 60 * 8 // stay logged in for 8 hours
  }
}));

// Make the logged-in user available to EVERY EJS view as "currentUser".
// The nav bar uses this to decide whether to show Login or Logout.
app.use(function (req, res, next) {
  res.locals.currentUser = req.session.userId
    ? { id: req.session.userId, name: req.session.userName }
    : null;
  next();
});

// ---- Routes ----
app.use('/', indexRouter);
app.use('/', authRouter);              // /register, /login, /logout
app.use('/sessions', sessionsRouter);  // create, edit, delete (login required)

// Anything not matched above becomes a 404
app.use(function (req, res, next) {
  next(createError(404));
});

// Error handler: shows views/error.ejs
app.use(function (err, req, res, next) {
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};
  res.status(err.status || 500);
  res.render('error', { title: 'Error' });
});

module.exports = app;
