const { Op } = require('sequelize');
const mySpaceModel = require('../models/mySpace');
const {
  likeFormModel,
  commentFormModel,
  replyFormModel,
} = require('../models/editSpace');
const {
  getUserListAndRemarkMap,
  getNicknameById,
} = require('../utils/bizHelper');

async function getMySpaceInfo(uid) {
  const { userList, remarkMap } = await getUserListAndRemarkMap(uid);

  let spaceList = await mySpaceModel.findAll({
    where: { uid },
    order: [['createTime', 'DESC']],
  });

  if (!spaceList || spaceList.length === 0) {
    return [];
  }

  const [likes, comments, replys] = await Promise.all([
    likeFormModel.findAll(),
    commentFormModel.findAll(),
    replyFormModel.findAll(),
  ]);

  for (const ele of spaceList) {
    attachLikes(ele, likes, uid, remarkMap, userList);
    attachComments(ele, comments, replys, uid, remarkMap, userList);
  }

  return spaceList;
}

async function getFriendDynamicList(uid) {
  const { userList, remarkMap, friendShips } =
    await getUserListAndRemarkMap(uid);

  const friendIds = new Set();
  friendShips.forEach((fs) => {
    const fsv = fs.dataValues || fs;
    if (Number(fsv.myId) === Number(uid)) friendIds.add(Number(fsv.friendId));
    if (Number(fsv.friendId) === Number(uid)) friendIds.add(Number(fsv.myId));
  });

  const spaces = await mySpaceModel.findAll({
    where: { uid: { [Op.ne]: uid } },
    order: [['createTime', 'DESC']],
  });

  const spaceList = spaces.filter((s) => friendIds.has(Number(s.uid)));

  for (const ele of spaceList) {
    const uidNum = Number(ele.uid);
    if (remarkMap.has(uidNum)) {
      ele.dataValues.remarked = remarkMap.get(uidNum);
    }
    const user = userList.find((u) => Number(u.id) === uidNum);
    if (user) {
      ele.dataValues.avatar = user.avatar;
    }
  }

  const [likes, comments, replys] = await Promise.all([
    likeFormModel.findAll(),
    commentFormModel.findAll(),
    replyFormModel.findAll(),
  ]);

  for (const ele of spaceList) {
    attachLikes(ele, likes, uid, remarkMap, userList);
    attachComments(ele, comments, replys, uid, remarkMap, userList);
  }

  return spaceList;
}

function attachLikes(ele, likes, uid, remarkMap, userList) {
  ele.dataValues.likes = [];
  for (const item of likes) {
    if (Number(ele.dataValues.id) === Number(item.dataValues.likeId)) {
      const likeUid = Number(item.dataValues.uid);
      item.dataValues.remarked = '';
      if (likeUid === Number(uid)) {
        item.dataValues.remarked = getNicknameById(likeUid, userList);
      } else if (remarkMap.has(likeUid)) {
        item.dataValues.remarked = remarkMap.get(likeUid);
      }
      ele.dataValues.likes.push(item);
    }
  }
}

function attachComments(ele, comments, replys, uid, remarkMap, userList) {
  ele.dataValues.comments = [];
  for (const item of comments) {
    if (Number(ele.dataValues.id) !== Number(item.dataValues.spaceId)) continue;

    item.dataValues.replyList = [];
    const commentUid = Number(item.dataValues.commentId);

    if (commentUid === Number(uid)) {
      item.dataValues.remarked = getNicknameById(commentUid, userList);
    } else if (remarkMap.has(commentUid)) {
      item.dataValues.remarked = remarkMap.get(commentUid);
    } else {
      continue;
    }

    attachReplies(item, replys, uid, remarkMap, userList);
    ele.dataValues.comments.push(item);
  }
}

function attachReplies(item, replys, uid, remarkMap, userList) {
  for (const val of replys) {
    if (
      Number(item.dataValues.spaceId) !== Number(val.dataValues.spaceId) ||
      Number(item.dataValues.id) !== Number(val.dataValues.commentId)
    ) {
      continue;
    }

    val.dataValues.replyName = '';
    val.dataValues.remarked = '';
    const replyUid = Number(val.dataValues.replyId);

    if (replyUid === Number(uid)) {
      val.dataValues.replyName = getNicknameById(replyUid, userList);
    } else if (remarkMap.has(replyUid)) {
      val.dataValues.remarked = remarkMap.get(replyUid);
    }

    item.dataValues.replyList.push({ ...val.dataValues });
  }
}

module.exports = { getMySpaceInfo, getFriendDynamicList };
