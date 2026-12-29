function notFound(_req, res) {
  res.status(404).render('error', {
    title: 'Page not found',
    message: 'We could not find the page you were looking for.'
  });
}

function errorHandler(error, _req, res, _next) {
  if (res.headersSent) return;
  if (error && error.name === 'ValidationError') {
    return res.status(400).render('error', {
      title: 'Please check your details',
      message: Object.values(error.errors).map((item) => item.message).join(' ')
    });
  }
  if (error && error.code === 11000) {
    return res.status(400).render('error', {
      title: 'That email is already in use',
      message: 'Try signing in or use a different email address.'
    });
  }
  if (error && error.name === 'CastError') {
    return res.status(404).render('error', {
      title: 'Not found',
      message: 'The requested record could not be found.'
    });
  }
  if (process.env.NODE_ENV !== 'test') console.error('Request failed:', error.message);
  return res.status(500).render('error', {
    title: 'Something went wrong',
    message: 'Please try again. Your data has not been exposed.'
  });
}

module.exports = { notFound, errorHandler };
