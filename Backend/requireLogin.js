//When a user tries to access a protected feature this file checks whether the user has a valid login token

const tokenMaker = require('jsonwebtoken');
//req contains the request sent by frontend,next allows the request to move to the next function if verification succeeds
function requireLogin(req, res, next) {
  const header = req.headers.authorization;  //header contains the token
  if (!header) {    //check if token exist
    return res.status(401).json({ error: 'Please log in first.' });
  }
  const token = header.split(' ')[1];
  try {
    const info = tokenMaker.verify(token, process.env.SECRET_WORD);
    req.user = { id: info.id, role: info.role };     //now other backend functions can access req.user to know who is making the request
    next();   //Now the request can move to the next function
  } 
  catch (err) {
    return res.status(401).json({ error: 'Login expired. Please log in again.' });
  }
}

module.exports = requireLogin;