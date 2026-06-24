const express = require('express');
const rateLimit = require('express-rate-limit');
const { Op } = require('sequelize');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const QRCode = require('qrcode');
var multipart = require('connect-multiparty');
const UsersModel = require('../models/usersModel');
const { friendShipModel, applyListModel } = require('../models/friendShip');
const mySpaceModel = require('../models/mySpace');
const {
  likeFormModel,
  commentFormModel,
  replyFormModel,
} = require('../models/editSpace');
const privateChatModel = require('../models/privateChat');
const {
  groupSchemaModel,
  groupUserSchemaModel,
  groupMsgSchemaModel,
} = require('../models/groups');
const { saveFile } = require('../utils/upload');
const config = require('../config');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { code: 429, msg: '登录尝试过于频繁，请15分钟后再试' },
});

router.post('/register', multipart(), async (req, res) => {
  let { username, password, nickname } = req.body;
  if (!req.files?.avatar?.path) {
    return res.send({ code: 500, msg: '未上传成功头像' });
  }
  let [userRes, nickRes] = await Promise.all([
    UsersModel.findOne({ where: { username } }),
    UsersModel.findOne({ where: { nickname } }),
  ]);
  if (userRes) return res.send({ msg: '用户已存在', code: 304 });
  if (nickRes) return res.send({ msg: '昵称已占用', code: 304 });

  let img = saveFile(req.files.avatar, 'avatar');
  let newObj = {
    ...req.body,
    password: await bcrypt.hash(password, 10),
    avatar: img,
    createTime: Date.now(),
  };
  let result = await UsersModel.create(newObj);
  res.send({ msg: result ? '注册成功' : '注册失败', code: result ? 200 : 500 });
});

router.post('/login', loginLimiter, async (req, res) => {
  const userinfo = req.body;
  let userRes = await UsersModel.findOne({
    where: { username: userinfo.username },
  });
  if (!userRes) return res.send({ code: 500, msg: '该账号未被注册' });

  const compareResult = await bcrypt.compare(
    userinfo.password,
    userRes.password,
  );
  if (!compareResult) return res.send({ code: 500, msg: '密码错误' });

  const tokenStr = jwt.sign({ username: userinfo.username }, config.Keys, {
    expiresIn: config.times,
  });
  res.send({
    code: 200,
    data: userinfo.username,
    msg: '登录成功！',
    token: 'Bearer ' + tokenStr,
  });
});

router.get('/userInfo', async (req, res) => {
  let userRes = await UsersModel.findOne({
    where: { username: req.query.username },
  });
  if (!userRes) return res.send({ code: 500, msg: '该账号未被注册' });
  res.send({ msg: '获取用户信息成功', code: 200, data: userRes.dataValues });
});

router.delete('/delete', async (req, res) => {
  let { id } = req.body;
  await Promise.all([
    applyListModel.destroy({
      where: { [Op.or]: [{ sendId: id }, { acceptId: id }] },
    }),
    commentFormModel.destroy({ where: { commentId: id } }),
    friendShipModel.destroy({
      where: { [Op.or]: [{ myId: id }, { friendId: id }] },
    }),
    groupSchemaModel.destroy({ where: { adminId: id } }),
    groupUserSchemaModel.destroy({ where: { uid: id } }),
    groupMsgSchemaModel.destroy({ where: { fromUid: id } }),
    likeFormModel.destroy({ where: { likeId: id } }),
    mySpaceModel.destroy({ where: { uid: id } }),
    privateChatModel.destroy({
      where: { [Op.or]: [{ fromUid: id }, { toUid: id }] },
    }),
    replyFormModel.destroy({ where: { replyId: id } }),
    UsersModel.destroy({ where: { id } }),
  ]);
  res.send({ code: 200, msg: '账号注销成功' });
});

router.post('/update', multipart(), async (req, res) => {
  let userRes = await UsersModel.findOne({
    where: { username: req.body.username },
  });
  if (!userRes) return res.send('数据库无该用户');

  let newObj = { ...userRes.dataValues, ...req.body };
  if (req.files?.avatar?.path) {
    newObj.avatar = saveFile(req.files.avatar, 'avatar');
  }

  await UsersModel.update(newObj, { where: { username: req.body.username } });
  let updated = await UsersModel.findOne({
    where: { username: req.body.username },
  });
  res.send({ code: 200, msg: '更新成功', data: updated.dataValues });
});

router.post('/createQrcode', async (req, res) => {
  let { username } = req.body;
  if (!username) return res.send({ msg: '获取失败', code: 304 });
  let url = await QRCode.toDataURL(username.toString());
  res.send({
    msg: url ? '获取成功' : '获取失败',
    data: url,
    code: url ? 200 : 304,
  });
});

router.get('/searchAllUser', async (req, res) => {
  const keyword = (req.query.keyword || '').trim();
  const limit = Math.min(parseInt(req.query.limit, 10) || 20, 50);
  const offset = parseInt(req.query.offset, 10) || 0;
  const where = keyword
    ? {
        [Op.or]: [
          { username: { [Op.like]: `%${keyword}%` } },
          { nickname: { [Op.like]: `%${keyword}%` } },
        ],
      }
    : {};
  const { count, rows } = await UsersModel.findAndCountAll({
    where,
    limit,
    offset,
    attributes: { exclude: ['password'] },
  });
  return res.send({ code: 200, data: rows, total: count });
});

module.exports = router;
