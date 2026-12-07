// Register, Login and Logout routes.
var express = require('express');
var bcrypt = require('bcryptjs');
var router = express.Router();
var User = require('../models/user');

/* GET /register - empty registration form */
router.get('/register', function (req, res) {
  if (req.session.userId) return res.redirect('/'); // already logged in
  res.render('register', { title: 'Register', error: null, form: {} });
});

/* POST /register - validate, hash the password, save the user */
router.post('/register', async function (req, res) {
  var name = (req.body.name || '').trim();
  var email = (req.body.email || '').trim().toLowerCase();
  var password = req.body.password || '';
  var confirm = req.body.confirm || '';

  // Simple server-side checks (the browser also checks, but never trust only the browser)
  var error = null;
  if (!name || !email || !password) error = 'Please fill in every field.';
  else if (password.length < 8) error = 'Password must be at least 8 characters.';
  else if (password !== confirm) error = 'Passwords do not match.';

  if (error) {
    return res.status(400).render('register', { title: 'Register', error: error, form: { name: name, email: email } });
  }

  try {
    // bcrypt turns "mypassword" into a long scrambled hash. 10 = how much work (salt rounds).
    var passwordHash = await bcrypt.hash(password, 10);
    var user = await User.create({ name: name, email: email, passwordHash: passwordHash });

    // Log the new user in straight away by remembering their id in the session
    req.session.regenerate(function (err) {
      if (err) return res.redirect('/login');
      req.session.userId = user._id.toString();
      req.session.userName = user.name;
      req.session.save(function () { res.redirect('/'); });
    });
  } catch (err) {
    // Error code 11000 = duplicate key, meaning the email is already registered
    var message = err.code === 11000 ? 'That email is already registered. Try logging in.' : err.message;
    res.status(400).render('register', { title: 'Register', error: message, form: { name: name, email: email } });
  }
});

/* GET /login - login form */
router.get('/login', function (req, res) {
  if (req.session.userId) return res.redirect('/');
  res.render('login', { title: 'Login', error: null, form: {} });
});

/* POST /login - check email + password */
router.post('/login', async function (req, res) {
  var email = (req.body.email || '').trim().toLowerCase();
  var password = req.body.password || '';

  try {
    var user = await User.findOne({ email: email });
    // bcrypt.compare hashes the typed password and compares it with the stored hash
    var ok = user && (await bcrypt.compare(password, user.passwordHash));

    if (!ok) {
      // Same message for "no such user" and "wrong password" so attackers learn nothing
      return res.status(401).render('login', { title: 'Login', error: 'Invalid email or password.', form: { email: email } });
    }

    // regenerate() makes a fresh session id on login (protects against session fixation)
    req.session.regenerate(function (err) {
      if (err) return res.redirect('/login');
      req.session.userId = user._id.toString();
      req.session.userName = user.name;
      req.session.save(function () { res.redirect('/'); });
    });
  } catch (err) {
    res.status(500).render('login', { title: 'Login', error: 'Something went wrong. Please try again.', form: { email: email } });
  }
});

/* POST /logout - destroy the session */
router.post('/logout', function (req, res) {
  req.session.destroy(function () {
    res.clearCookie('connect.sid'); // remove the session cookie from the browser
    res.redirect('/login');
  });
});

module.exports = router;
