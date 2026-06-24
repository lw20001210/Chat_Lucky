const express = require('express');
const {
  groupSchemaModel,
  groupUserSchemaModel,
  groupMsgSchemaModel,
} = require('../models/groups');
const {
  createGroup,
  inviteFriends,
  removeGroupUsers,
  getGroupUserList,
  updateGroupAvatar,
} = require('../services/groupService');
var multipart = require('connect-multiparty');

const router = express.Router();

router.post('/createGroup', async (req, res) => {
  let { nickname, adminId, intro, groupUserIds } = req.body;
  let data = await createGroup({ nickname, adminId, intro, groupUserIds });
  return res.send({ code: 200 });
});

router.get('/getGroupList', async (req, res) => {
  let allGroup = await groupSchemaModel.findAll();
  let userGroups = await groupUserSchemaModel.findAll({
    where: { uid: req.query.uid },
  });
  let msgs = await groupMsgSchemaModel.findAll();
  let uniqueObjects = Array.from(
    msgs.reduce((map, obj) => map.set(obj.groupId, obj), new Map()).values(),
  );
  let userGroupIds = new Set(userGroups.map((g) => Number(g.groupId)));
  let result = allGroup.filter((g) => userGroupIds.has(Number(g.id)));

  return res.send({ code: 200, data: result, endMsgs: uniqueObjects });
});

router.get('/getGroupUsers', async (req, res) => {
  let data = await groupUserSchemaModel.findAll({
    where: { groupId: req.query.groupId },
  });
  return res.send({ code: 200, data });
});

router.get('/groupUserList', async (req, res) => {
  let data = await getGroupUserList(req.query.groupId, req.query.myId);
  return res.send({ code: 200, data });
});

router.post('/inviteFriend', async (req, res) => {
  let { groupId, data } = req.body;
  await inviteFriends(groupId, data);
  return res.send({ code: 200, data: req.body });
});

router.delete('/removeGroupUser', async (req, res) => {
  let { groupId, result } = req.body;
  await removeGroupUsers(groupId, result);
  return res.send({ code: 200, data: req.body });
});

router.get('/getGroupInfo', async (req, res) => {
  let { groupId } = req.query;
  let result = await groupSchemaModel.findOne({ where: { id: groupId } });
  return res.send({ code: 200, data: result });
});

router.put('/updateGroup', async (req, res) => {
  let { groupId, typed, message } = req.body;
  let updateData = typed == 1 ? { nickname: message } : { intro: message };
  await groupSchemaModel.update(updateData, { where: { id: groupId } });
  return res.send({ code: 200 });
});

router.post('/updateAvatar', multipart(), async (req, res) => {
  if (!req.files?.avatar?.path) return res.send({ code: 404 });
  let url = await updateGroupAvatar(req.body.groupId, req.files.avatar);
  return res.send({ code: 200, msg: '更新成功' });
});

router.delete('/exitGroup', async (req, res) => {
  let { uid, groupId } = req.body;
  let data = await groupUserSchemaModel.destroy({ where: { groupId, uid } });
  return res.send({ code: 200 });
});

router.delete('/removeGroup', async (req, res) => {
  let { groupId } = req.body;
  await Promise.all([
    groupSchemaModel.destroy({ where: { id: groupId } }),
    groupUserSchemaModel.destroy({ where: { groupId } }),
  ]);
  return res.send({ code: 200 });
});

router.get('/getGroupChats', async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const pageNum = parseInt(req.query.pageNum, 10) || 20;
  let data = await groupMsgSchemaModel.findAll({
    where: { groupId: req.query.groupId },
    order: [['createTime', 'ASC']],
  });
  const total = data.length;
  const sliceStart = page * -pageNum;
  const newDate = data.slice(sliceStart);
  return res.send({ code: 200, data: newDate, total });
});

module.exports = router;
