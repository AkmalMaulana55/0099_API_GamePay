exports.ok = (res, data = null, message = 'OK', code = 200) =>
  res.status(code).json({ success: true, message, data });
exports.fail = (res, code, message) =>
  res.status(code).json({ success: false, message });