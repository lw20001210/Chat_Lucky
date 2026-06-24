const { applyListModel, friendShipModel } = require('../models/friendShip');
const UsersModel = require('../models/usersModel');
const { getUserListAndRemarkMap } = require('../utils/bizHelper');

async function sendApply(body) {
  const { acceptId, sendId } = body;
  const existing = await applyListModel.findOne({
    where: { acceptId, sendId },
  });
  if (existing) {
    await applyListModel.update(
      {
        createTime: Date.now(),
        content: body.content,
        nickname: body.nickname,
        status: 0,
      },
      { where: { acceptId, sendId } },
    );
  } else {
    await applyListModel.create(body);
  }
}

async function getApplyList(userId) {
  const applyList = await applyListModel.findAll({
    where: { acceptId: userId },
  });
  if (!applyList || applyList.length === 0) return [];

  const allUsers = await UsersModel.findAll();
  const updateOps = [];

  for (const item of applyList) {
    const sender = allUsers.find((u) => Number(u.id) === Number(item.sendId));
    if (sender && sender.avatar !== item.avatar) {
      updateOps.push(
        applyListModel.update(
          { avatar: sender.avatar },
          { where: { acceptId: item.acceptId, sendId: item.sendId } },
        ),
      );
    }
  }

  await Promise.all(updateOps);

  return applyListModel.findAll({ where: { acceptId: userId } });
}

async function getFriendList(uid) {
  const { userList, remarkMap } = await getUserListAndRemarkMap(uid);
  const friendList = [];

  for (const user of userList) {
    const uidNum = Number(user.id);
    if (uidNum === Number(uid)) {
      friendList.unshift(user);
    } else if (remarkMap.has(uidNum)) {
      user.dataValues.remarked = remarkMap.get(uidNum);
      friendList.push(user);
    }
  }

  return friendList;
}

async function getFriendInfo(myId, friendId) {
  const userInfo = await UsersModel.findOne({ where: { id: friendId } });
  if (!userInfo) return null;
  const friend = await friendShipModel.findOne({ where: { myId, friendId } });
  if (friend) {
    userInfo.dataValues.remarked = friend.friendName;
  } else {
    const reFriend = await friendShipModel.findOne({
      where: { myId: friendId, friendId: myId },
    });
    if (reFriend) {
      userInfo.dataValues.remarked = reFriend.nameD;
    }
  }
  return userInfo;
}

module.exports = { sendApply, getApplyList, getFriendList, getFriendInfo };
