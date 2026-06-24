const CODE = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY: 429,
  ERROR: 500,
};

const MSG = {
  OK: '操作成功',
  NOT_FOUND: '数据不存在',
  BAD_REQUEST: '请求参数错误',
  ERROR: '服务器内部错误',
};

function success(data, msg) {
  return { code: CODE.OK, data, msg: msg || MSG.OK };
}

function fail(code, msg) {
  return { code: code || CODE.ERROR, msg: msg || MSG.ERROR };
}

module.exports = { CODE, MSG, success, fail };
