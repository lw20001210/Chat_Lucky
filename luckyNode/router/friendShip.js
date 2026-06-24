const express = require('express');
const { Op } = require('sequelize');
const { applyListModel, friendShipModel } = require('../models/friendShip');
const UsersModel = require('../models/usersModel');
const privateChatModel = require('../models/privateChat');
const {
  sendApply,
  getApplyList,
  getFriendList,
  getFriendInfo,
} = require('../services/friendService');

const router = express.Router();

router.post('/sendApply', async (req, res) => {
  await sendApply(req.body);
  return res.send({ code: 200, msg: '发送成功' });
});

router.get('/getApplyList', async (req, res) => {
  let data = await getApplyList(req.query.userId);
  return res.send({ code: 200, data });
});

router.get('/getFriendNum', async (req, res) => {
  let data = await applyListModel.findAll({
    where: { acceptId: req.query.id, status: 0 },
  });
  return res.send({ code: 200, data });
});

router.post('/createShip', async (req, res) => {
  let data = await applyListModel.findOne({
    where: { sendId: req.body.friendId, acceptId: req.body.myId },
  });
  req.body.nameD = data?.dataValues?.nickname || '';
  await Promise.all([
    friendShipModel.create(req.body),
    applyListModel.update(
      { status: 1 },
      { where: { acceptId: req.body.myId, sendId: req.body.friendId } },
    ),
  ]);
  return res.send({ code: 200 });
});

router.put('/rejectApply', async (req, res) => {
  await applyListModel.update(
    { status: -1 },
    { where: { acceptId: req.body.myId, sendId: req.body.friendId } },
  );
  return res.send({ code: 200 });
});

router.delete('/deleteApplyRecord', async (req, res) => {
  let result = await applyListModel.destroy({
    where: { sendId: req.body.sendId, acceptId: req.body.acceptId },
  });
  return res.send({ code: 200, data: result });
});

router.get('/getFriendList', async (req, res) => {
  let friendList = await getFriendList(req.query.id);
  return res.send({ code: 200, data: friendList });
});

router.get('/getFriendStatus', async (req, res) => {
  let [datas, total] = await Promise.all([
    privateChatModel.findAll({
      where: { [Op.or]: [{ fromUid: req.query.id }, { toUid: req.query.id }] },
    }),
    privateChatModel.findAll({
      where: { toUid: req.query.id, status: 0 },
    }),
  ]);
  return res.send({ code: 200, data: { datas, total } });
});

router.get('/getFriendInfo', async (req, res) => {
  let userInfo = await getFriendInfo(req.query.myId, req.query.friendId);
  return res.send({ code: 200, data: userInfo });
});

router.put('/updateFriendName', async (req, res) => {
  let friend = await friendShipModel.findOne({
    where: { myId: req.body.myId, friendId: req.body.friendId },
  });
  if (friend) {
    await friendShipModel.update(
      { friendName: req.body.remark },
      { where: { id: friend.id } },
    );
  } else {
    let reFriend = await friendShipModel.findOne({
      where: { myId: req.body.friendId, friendId: req.body.myId },
    });
    if (reFriend) {
      await friendShipModel.update(
        { nameD: req.body.remark },
        { where: { id: reFriend.id } },
      );
    }
  }
  return res.send({ code: 200, msg: '更新成功' });
});

router.delete('/removeFriend', async (req, res) => {
  await Promise.all([
    friendShipModel.destroy({
      where: {
        [Op.or]: [
          { myId: req.body.myId, friendId: req.body.friendId },
          { myId: req.body.friendId, friendId: req.body.myId },
        ],
      },
    }),
    privateChatModel.destroy({
      where: {
        [Op.or]: [
          { fromUid: req.body.myId, toUid: req.body.friendId },
          { fromUid: req.body.friendId, toUid: req.body.myId },
        ],
      },
    }),
  ]);
  return res.send({ code: 200, msg: '删除好友成功' });
});

module.exports = router;
