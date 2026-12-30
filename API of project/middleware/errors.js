export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Request body must be valid JSON.' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ message: 'Request body is too large.' });
  }
  if (error.name === 'ValidationError') {
    const message = Object.values(error.errors).map((item) => item.message).join(', ');
    return res.status(400).json({ message });
  }
  if (error.name === 'CastError') {
    return res.status(400).json({ message: 'The requested identifier is invalid.' });
  }
  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern ?? {})[0] ?? 'value';
    return res.status(409).json({ message: `A record with this ${field} already exists.` });
  }

  const statusCode = error.statusCode ?? error.status;
  const isClientError = statusCode >= 400 && statusCode < 500;
  if (!isClientError) console.error(error);
  res.status(isClientError ? statusCode : 500).json({
    message: isClientError
      ? error.message
      : 'An unexpected server error occurred.'
  });
}
