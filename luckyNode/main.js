const express = require('express');
const app = express();
const bodyParser = require('body-parser');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const config = require('./config');
const expressJWT = require('express-jwt');
const jwt = require('jsonwebtoken');
const pathGlobal = require('path');

const http = require('http').createServer(app);
const io = require('socket.io')(http);

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { code: 429, msg: '请求过于频繁，请稍后再试' },
});

app.use(limiter);

app.use(
  cors({
    origin: config.corsOrigins,
    credentials: true,
  }),
);

// 解析post请求（表单、json数据）
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// 静态资源,方便我们前端以往网络图片形式访问
app.use(
  '/static/avatar',
  express.static(pathGlobal.join(__dirname, './static/avatar')),
);
app.use(
  '/static/mySpace',
  express.static(pathGlobal.join(__dirname, './static/mySpace')),
);
app.use(
  '/static/chat',
  express.static(pathGlobal.join(__dirname, './static/chat')),
);
app.use(
  '/static/audio',
  express.static(pathGlobal.join(__dirname, './static/audio')),
);
app.use(
  '/static/groupAvatar',
  express.static(pathGlobal.join(__dirname, './static/groupAvatar')),
);
app.use(
  '/static/groupImg',
  express.static(pathGlobal.join(__dirname, './static/groupImg')),
);
app.use(
  '/static/groupAudio',
  express.static(pathGlobal.join(__dirname, './static/groupAudio')),
);

const errorHandler = require('./middleware/errorHandler');

// 定义 token 的解析中间件，并排除 user/register和user/login 相关路由
app.use(
  expressJWT({ secret: config.Keys }).unless({
    path: [/^\/user\/register/, /^\/user\/login/],
  }),
);
// 解决地图显示不出来问题
app.use((req, res, next) => {
  res.set('SameSite', 'Lax');
  next();
});

// 视频通话
// require('./utils/videoCall.js')

// 导入 Sequelize连接数据库 和模型定义
const sequelize = require('./mysql/sequlize');
const UserModel = require('./models/usersModel.js');
const mySpace = require('./models/mySpace');
const {
  likeFormModel,
  commentFormModel,
  replyFormModel,
} = require('./models/editSpace');
const { applyListModel, friendShipModel } = require('./models/friendShip.js');
const privateChatModel = require('./models/privateChat.js');
const {
  groupSchemaModel,
  groupUserSchemaModel,
  groupMsgSchemaModel,
} = require('./models/groups.js');

// 引入路由
const userRoute = require('./router/users');
const mySpaceRoute = require('./router/mySpace');
const editSpaceRoute = require('./router/editSpace');
const friendRoute = require('./router/friendShip');
const groupRoute = require('./router/group.js');
const privateRoute = require('./router/privateMessage');
// 挂载路由
app.use('/user', userRoute);
app.use('/user', mySpaceRoute);
app.use('/user', editSpaceRoute);
app.use('/user', friendRoute);
app.use('/user', groupRoute);
app.use('/user', privateRoute);

// 错误中间件须放在所有路由之后
app.use(errorHandler);

// 引入封装好的socket方法
const {
  createTextMsg,
  createImgMsg,
  createAudio,
  getMsgList,
} = require('./utils/socket.js');
// socket.io连接
let userList = [];
let group = {};
let chatRoom = {};

function isSenderInChatRoom(fromUid, toUid) {
  const users = chatRoom[fromUid];
  return users && users.includes(toUid);
}

function cleanupUserFromAll(uid) {
  Object.keys(group).forEach((groupId) => {
    if (group[groupId]) {
      group[groupId] = group[groupId].filter((id) => id !== uid);
      if (group[groupId].length === 0) delete group[groupId];
    }
  });
  Object.keys(chatRoom).forEach((key) => {
    if (chatRoom[key]) {
      chatRoom[key] = chatRoom[key].filter((id) => id !== uid);
      if (chatRoom[key].length === 0) delete chatRoom[key];
    }
  });
}

setInterval(
  () => {
    const activeSocketIds = new Set();
    io.sockets.sockets.forEach((s) => activeSocketIds.add(s.id));
    userList = userList.filter((u) => activeSocketIds.has(u.socketId));
  },
  30 * 60 * 1000,
);

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Unauthorized'));
    }
    const bearer = token.replace(/^Bearer\s+/i, '');
    const decoded = jwt.verify(bearer, config.Keys);
    const user = await UserModel.findOne({
      where: { username: decoded.username },
    });
    if (!user) {
      return next(new Error('Unauthorized'));
    }
    const userId = String(user.id);
    const queryId = socket.handshake.query.id;
    if (queryId && String(queryId) !== userId) {
      return next(new Error('Unauthorized'));
    }
    socket.userId = userId;
    next();
  } catch (err) {
    next(new Error('Unauthorized'));
  }
});

io.on('connection', (socket) => {
  const uid = socket.userId;
  if (!uid) return;
  const userInfo = userList.find((user) => user.uid === uid);
  if (userInfo) {
    userInfo.socketId = socket.id;
  } else {
    userList.push({
      socketId: socket.id,
      uid,
    });
  }
  socket.emit('init', userList);
  socket.on('disconnect', (reason) => {
    const disconnectedUid = socket.userId;
    userList = userList.filter((item) => {
      return item.uid !== disconnectedUid;
    });
    cleanupUserFromAll(disconnectedUid);
    io.emit('init', userList);
  });

  /**
   * 私聊功能
   */
  // 用户进入私聊房间
  socket.on('joinChatRoom', ({ id, friendId }) => {
    if (!chatRoom[id]) {
      chatRoom[id] = [];
      chatRoom[id].push(friendId);
    } else {
      if (!chatRoom[id].includes(friendId)) {
        chatRoom[id].push(friendId);
      }
    }
  });

  // 用户离开私聊房间
  socket.on('leaveChatRoom', ({ id }) => {
    if (chatRoom.hasOwnProperty(id)) {
      delete chatRoom[id];
    }
  });
  // 获取私人聊天列表数据
  socket.on('getMsgList', (obj) => {
    getMsgList(obj).then((data) => {
      socket.emit('msgList', data);
    });
  });
  //发送文字消息
  socket.on('chat', (data) => {
    if (isSenderInChatRoom(data.fromUid, data.toUid)) {
      data.status = 1;
    }
    createTextMsg(data);

    const userInfo = userList.find((user) => user.uid === data.toUid);
    if (typeof userInfo != 'undefined') {
      //判断好友是否在线
      // socket.emit('msgNotice', data);//一定要to,不然那边无法实时接收
      socket.to(userInfo.socketId).emit('msgNotice', data); //推送给好友那边
    }
  });
  // 处理发送图片
  socket.on('getChatImg', async (data) => {
    if (isSenderInChatRoom(data.fromUid, data.toUid)) {
      data.status = 1;
    }
    let newData = await createImgMsg(data);
    data = newData;
    /**
     * 
     await socket.emit('chatImg', data)
     const userInfo = userList.find(user => user.uid === data.toUid);
     socket.to(userInfo.socketId).emit('msgNotice', data);//推送给好友那边
     */

    const userInfo = userList.find((user) => user.uid === data.toUid);
    if (typeof userInfo != 'undefined') {
      //判断好友是否在线
      socket.to(userInfo.socketId).emit('msgNotice', data); //推送给好友那边
    }
  });
  // 处理语音消息
  socket.on('getChatVoice', async (data) => {
    if (isSenderInChatRoom(data.fromUid, data.toUid)) {
      data.status = 1;
    }
    let newData = await createAudio(data);
    data = newData;
    socket.emit('audio', data);
    // const userInfo = userList.find(user => user.uid === data.toUid);
    // socket.to(userInfo.socketId).emit('msgNotice', data);//推送给好友那边
    const userInfo = userList.find((user) => user.uid === data.toUid);
    // 如果不在线，那么就只存数据库，不直接推送
    if (typeof userInfo != 'undefined') {
      socket.to(userInfo.socketId).emit('msgNotice', data); //推送给好友那边
    }
  });
  // 处理位置消息
  socket.on('getLocal', (data) => {
    if (isSenderInChatRoom(data.fromUid, data.toUid)) {
      data.status = 1;
    }
    createTextMsg(data);
    const userInfo = userList.find((user) => user.uid === data.toUid);
    if (typeof userInfo != 'undefined') {
      socket.to(userInfo.socketId).emit('msgNotice', data); //推送给好友那边
    }
  });

  /**
   * 群聊功能
   */
  /*
   * 用户进入群聊
   * */
  socket.on('join', (data) => {
    socket.join(data.groupId);
    //群内无成员
    if (!group[data.groupId]) {
      group[data.groupId] = [];
      group[data.groupId].push(data.id);
    } else {
      if (!group[data.groupId].includes(data.id)) {
        group[data.groupId].push(data.id);
      }
    }
  });
  socket.on('groupMsg', async (data) => {
    if (data.type == 0) {
      createTextMsg(data, true);
    } else if (data.type == 1) {
      let newData = await createImgMsg(data, true);
      data = newData;
    } else if (data.type == 2) {
      let newData = await createAudio(data, true);
      data = newData;
      socket.emit('audio', data);
    } else {
      createTextMsg(data, true);
    }

    io.in(data.groupId).emit('listToGroupMsg', data);
  });

  /*
   * 离开群聊
   * */
  socket.on('leave', function (data) {
    socket.leave(data.groupId);
    let groupUsers = group[data.groupId];
    if (groupUsers && groupUsers.length > 0) {
      if (groupUsers.includes(data.id)) {
        let index = groupUsers.indexOf(data.id);
        groupUsers.splice(index, 1);
      }
    }
  });
});

// 连接数据库并同步数据表
if (process.env.NODE_ENV === 'production') {
  if (!process.env.JWT_SECRET) {
    console.warn('警告: 生产环境未设置 JWT_SECRET，正在使用默认密钥');
  }
  if (!process.env.DB_PASSWORD) {
    console.warn('警告: 生产环境未设置 DB_PASSWORD，正在使用默认密码');
  }
}

sequelize
  .authenticate()
  .then(() => {
    console.log('数据库连接成功.');
    if (config.dbSync) {
      return sequelize.sync();
    }
    console.log('跳过数据表同步 (DB_SYNC=false).');
    return Promise.resolve();
  })
  .then(() => {
    console.log('数据表同步成功.');
    http.listen(3000, () => {
      console.log(`应用程序已启动,访问地址: ${config.mainUrl}`);
    });
  })
  .catch((error) => {
    console.error('数据库连接失败：', error);
  });
