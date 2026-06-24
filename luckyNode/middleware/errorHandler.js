const { CODE, fail } = require('../constants');

function errorHandler(err, req, res, next) {
  if (err) {
    if (err.name === 'UnauthorizedError') {
      return res.send(fail(CODE.UNAUTHORIZED, 'token已失效'));
    }
    if (err.isJoi) {
      return res.send(fail(CODE.BAD_REQUEST, err.details?.[0]?.message || '参数校验失败'));
    }
    console.error('服务器错误:', err);
    res.send(fail(CODE.ERROR, '服务器发生错误'));
  }
}

module.exports = errorHandler;