const express = require('express');
const router = express.Router();
var multipart = require('connect-multiparty');
const mySpaceModel = require('../models/mySpace');
const { saveFile, saveFiles } = require('../utils/upload');
const { getMySpaceInfo } = require('../services/spaceService');
const UsersModel = require('../models/usersModel');

router.post('/sedSpace', multipart(), async (req, res) => {
  let newImg = [];
  if (req.files) {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    const file = req.files.file;
    if (file && allowedTypes.includes(file.type)) {
      newImg = saveFiles(req.files, 'mySpace');
    }
  }

  let newObj = {
    ...req.body,
    content: {
      title: req.body.content,
      imgArr: newImg,
    },
    createTime: Date.now(),
  };
  let result = await mySpaceModel.create({ ...newObj });
  if (result) {
    res.send({ msg: '发布成功', code: 200, data: newObj });
  }
});

router.get('/getMySpaceInfo', async (req, res) => {
  let data = await getMySpaceInfo(req.query.id);
  res.send({ msg: '获取数据成功', code: 200, data });
});

router.get('/getNewSpace', async (req, res) => {
  let userInfos = await UsersModel.findOne({ where: { id: req.query.id } });
  if (!userInfos) return res.send({ code: 404, msg: '用户不存在' });

  userInfos.dataValues.result = [];
  let data = await mySpaceModel.findAll({
    where: { uid: req.query.id },
    order: [['createTime', 'DESC']],
    limit: 1,
  });
  if (data.length > 0) {
    userInfos.dataValues.result.push(data[0]);
  }

  const { friendShipModel } = require('../models/friendShip');
  let friend = await friendShipModel.findOne({ where: { myId: req.query.id } });
  if (friend) {
    userInfos.dataValues.remarked = friend.nameD;
  } else {
    let reFriend = await friendShipModel.findOne({
      where: { friendId: req.query.id },
    });
    if (reFriend) {
      userInfos.dataValues.remarked = reFriend.friendName;
    }
  }

  return res.send({ code: 200, data: userInfos });
});

module.exports = router;
