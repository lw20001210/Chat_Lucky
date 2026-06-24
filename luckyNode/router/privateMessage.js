const express = require('express');
const { Op } = require('sequelize');
const privateChatModel = require('../models/privateChat');

const router = express.Router();

router.post('/sendMessage', async (req, res) => {
  await privateChatModel.create({
    message: req.body.message,
    fromUid: req.body.fromUid,
    toUid: req.body.toUid,
    createTime: Date.now(),
  });
  res.send({ code: 200 });
});

router.get('/getMessageList', async (req, res) => {
  let { fromUid, toUid } = req.query;
  let [getMsgList, total] = await Promise.all([
    privateChatModel.findAll({
      where: {
        [Op.or]: [
          { fromUid, toUid },
          { fromUid: toUid, toUid: fromUid },
        ],
      },
      order: [['createTime', 'ASC']],
    }),
    privateChatModel.count({ where: { toUid: fromUid, status: 0 } }),
  ]);
  res.send({ code: 200, data: getMsgList, total });
});

router.put('/readMessage', async (req, res) => {
  await privateChatModel.update(
    { status: 1 },
    {
      where: {
        fromUid: req.body.toUid,
        toUid: req.body.fromUid,
        status: 0,
      },
    },
  );
  res.send({ code: 200 });
});

router.get('/getLastMessageTime', async (req, res) => {
  let { fromUid, toUid } = req.query;
  let data = await privateChatModel.findOne({
    where: {
      [Op.or]: [
        { fromUid, toUid },
        { fromUid: toUid, toUid: fromUid },
      ],
    },
    order: [['createTime', 'DESC']],
  });
  res.send({ code: 200, data });
});

module.exports = router;