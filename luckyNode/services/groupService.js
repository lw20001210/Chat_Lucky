const { Op } = require('sequelize');
const UsersModel = require('../models/usersModel');
const { friendShipModel } = require('../models/friendShip');
const {
  groupSchemaModel,
  groupUserSchemaModel,
  groupMsgSchemaModel,
} = require('../models/groups');
const { buildRemarkMap } = require('../utils/bizHelper');
const { saveFile } = require('../utils/upload');

async function createGroup({ nickname, adminId, intro, groupUserIds }) {
  const group = await groupSchemaModel.create({ nickname, adminId, intro });
  const allMemberIds = [...new Set([...groupUserIds, adminId])];

  await Promise.all(
    allMemberIds.map((uid) =>
      groupUserSchemaModel.create({ uid, groupId: group.id }),
    ),
  );

  await groupMsgSchemaModel.create({
    fromUid: adminId,
    groupId: group.id,
    message: intro,
    type: 0,
  });

  return group;
}

async function inviteFriends(groupId, userIds) {
  await Promise.all(
    userIds.map((uid) => groupUserSchemaModel.create({ uid, groupId })),
  );
}

async function removeGroupUsers(groupId, userIds) {
  await Promise.all(
    userIds.map((uid) =>
      groupUserSchemaModel.destroy({ where: { uid, groupId } }),
    ),
  );
}

async function getGroupUserList(groupId, myId) {
  const members = await groupUserSchemaModel.findAll({ where: { groupId } });
  if (!members || members.length === 0) return [];

  const [allUsers, friendShips] = await Promise.all([
    UsersModel.findAll(),
    friendShipModel.findAll({
      where: { [Op.or]: [{ myId }, { friendId: myId }] },
    }),
  ]);

  const remarkMap = buildRemarkMap(myId, friendShips);

  return allUsers
    .filter((user) => members.some((m) => Number(m.uid) === Number(user.id)))
    .map((user) => {
      const uidNum = Number(user.id);
      user.dataValues.remarked = remarkMap.has(uidNum)
        ? remarkMap.get(uidNum)
        : '';
      return user;
    });
}

async function updateGroupAvatar(groupId, avatarFile) {
  if (!avatarFile) return '';
  const url = saveFile(avatarFile, 'groupAvatar');
  await groupSchemaModel.update({ avatar: url }, { where: { id: groupId } });
  return url;
}

module.exports = {
  createGroup,
  inviteFriends,
  removeGroupUsers,
  getGroupUserList,
  updateGroupAvatar,
};
