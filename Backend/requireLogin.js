const tokenMaker = require('jsonwebtoken');

function requireLogin(req, res, next) {
  const header = req.headers.authorization;

  if (!header) {
    return res.status(401).json({ error: 'Please log in first.' });
  }

  const token = header.split(' ')[1];

  try {
    const info = tokenMaker.verify(token, process.env.SECRET_WORD);
    req.user = { id: info.id, role: info.role };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Login expired. Please log in again.' });
  }
}

module.exports = requireLogin;