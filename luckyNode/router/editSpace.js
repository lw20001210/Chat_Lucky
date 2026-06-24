const express = require('express');
const router = express.Router();
const {
  likeFormModel,
  commentFormModel,
  replyFormModel,
} = require('../models/editSpace');
const mySpaceModel = require('../models/mySpace');
const { getFriendDynamicList } = require('../services/spaceService');

router.post('/updateLike', async (req, res) => {
  let userInfo = req.body;
  let userRes = await likeFormModel.findOne({
    where: { likeId: userInfo.id, uid: userInfo.uid },
  });
  if (!userRes) {
    const result = await likeFormModel.create({
      likeId: userInfo.id,
      uid: userInfo.uid,
    });
    res.send({
      msg: result ? '点赞成功' : '点赞失败',
      code: result ? 200 : 500,
    });
  } else {
    await likeFormModel.destroy({
      where: { likeId: userInfo.id, uid: userInfo.uid },
    });
    res.send({ msg: '取消点赞', code: 200 });
  }
});

router.get('/getFriendDynamicList', async (req, res) => {
  try {
    let data = await getFriendDynamicList(req.query.id);
    res.send({ msg: '获取数据成功', code: 200, data });
  } catch (error) {
    console.error(error);
    res.status(500).send('获取数据失败');
  }
});

router.post('/comment', async (req, res) => {
  let data = await commentFormModel.create(req.body);
  if (data) {
    return res.send({ code: 200 });
  }
});

router.post('/replyComment', async (req, res) => {
  let data = await replyFormModel.create(req.body);
  return res.send({ code: 200, data: req.body });
});

router.delete('/deleteSpace', async (req, res) => {
  await Promise.all([
    likeFormModel.destroy({ where: { likeId: req.body.id } }),
    commentFormModel.destroy({ where: { spaceId: req.body.id } }),
    mySpaceModel.destroy({ where: { id: req.body.id } }),
  ]);
  res.send({ code: 200, msg: '删除动态成功' });
});

module.exports = router;
