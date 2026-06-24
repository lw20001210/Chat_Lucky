const { Op } = require('sequelize');
const { friendShipModel } = require('../models/friendShip');
const UsersModel = require('../models/usersModel');

function buildRemarkMap(uid, friendShips) {
  const map = new Map();
  friendShips.forEach((fs) => {
    const fsv = fs.dataValues || fs;
    if (Number(fsv.myId) === Number(uid)) {
      map.set(Number(fsv.friendId), fsv.friendName || '');
    }
    if (Number(fsv.friendId) === Number(uid)) {
      map.set(Number(fsv.myId), fsv.nameD || '');
    }
  });
  return map;
}

async function getUserListAndRemarkMap(uid) {
  const [userList, friendShips] = await Promise.all([
    UsersModel.findAll(),
    friendShipModel.findAll({
      where: {
        [Op.or]: [{ myId: uid }, { friendId: uid }],
      },
    }),
  ]);
  const remarkMap = buildRemarkMap(uid, friendShips);
  return { userList, friendShips, remarkMap };
}

function getUserRemark(uid, remarkMap, userList) {
  if (remarkMap.has(Number(uid))) return remarkMap.get(Number(uid));
  const user = userList.find((u) => Number(u.id) === Number(uid));
  return user ? user.nickname : '';
}

function getNicknameById(uid, userList) {
  const user = userList.find((u) => Number(u.id) === Number(uid));
  return user ? user.nickname : '';
}

module.exports = { buildRemarkMap, getUserListAndRemarkMap, getUserRemark, getNicknameById };