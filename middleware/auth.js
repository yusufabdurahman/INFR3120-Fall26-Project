// Middleware = a function that runs BEFORE a route handler.
// requireLogin protects a route: if nobody is logged in we send the visitor to /login.
// We put it in front of every create / edit / delete route.
function requireLogin(req, res, next) {
  if (req.session && req.session.userId) {
    return next(); // logged in, carry on to the real route
  }
  res.redirect('/login');
}

module.exports = { requireLogin: requireLogin };
