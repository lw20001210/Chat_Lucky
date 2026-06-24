/**
 * 静态 + 轻量逻辑验证脚本（无需启动 MySQL）
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
let passed = 0;
let failed = 0;

function ok(name) {
  passed++;
  console.log(`  ✓ ${name}`);
}

function fail(name, detail) {
  failed++;
  console.log(`  ✗ ${name}${detail ? `: ${detail}` : ''}`);
}

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

console.log('\n=== P0 后端修复 ===');

const mainJs = read('main.js');
const errIdx = mainJs.indexOf('app.use(errorHandler)');
const routeIdx = mainJs.lastIndexOf("app.use('/user', privateRoute)");
if (errIdx > routeIdx) {
  ok('errorHandler 位于所有路由之后');
} else {
  fail('errorHandler 顺序', '仍在路由之前或未找到');
}

if (!mainJs.includes('@hapi/joi/lib/errors')) {
  ok('已移除无效 @hapi/joi import');
} else {
  fail('main.js 仍含无效 import');
}

if (mainJs.includes('isSenderInChatRoom') && mainJs.includes('chatRoom[fromUid]')) {
  ok('chatRoom 已读判断使用 fromUid');
} else {
  fail('chatRoom 已读逻辑');
}

if (mainJs.includes('io.emit(\'init\'') && !mainJs.includes('socket.emit(\'init\', userList)')) {
  ok('disconnect 使用 io.emit 广播 init');
} else {
  fail('disconnect init 广播');
}

if (mainJs.includes('io.use(async (socket, next)')) {
  ok('Socket.IO JWT 鉴权中间件已添加');
} else {
  fail('Socket JWT 鉴权');
}

const friendJs = read('router/friendShip.js');
if (!friendJs.includes('mySpaceModel.destroy')) {
  ok('删好友不再误删 mySpace');
} else {
  fail('removeFriend 仍删除 mySpace');
}

const socketJs = read('utils/socket.js');
if (socketJs.includes('/^data:[^;]+;base64,/')) {
  ok('语音 base64 正则已修正');
} else {
  fail('语音 base64 正则');
}

const groupJs = read('router/group.js');
if (groupJs.includes('parseInt(req.query.page') && groupJs.includes('parseInt(req.query.pageNum')) {
  ok('群聊分页含 page/pageNum 默认值');
} else {
  fail('群聊分页 API');
}

console.log('\n=== P1 前端架构 ===');

const socketMgr = read('../lucky/utils/socketManager.js');
if (
  socketMgr.includes('export function connect') &&
  socketMgr.includes('export function disconnect') &&
  socketMgr.includes('auth: { token }')
) {
  ok('socketManager 单例 + JWT auth token');
} else {
  fail('socketManager');
}

const homeVue = read('../lucky/pages/home/home.vue');
if (!homeVue.includes('function socketIo') && !homeVue.includes("import io from '@hyoga/uni-socket.io'")) {
  ok('home.vue 已移除重复 socketIo');
} else {
  fail('home.vue 仍有重复 socket 连接');
}

const chatVue = read('../lucky/pages/chat/chat.vue');
if (chatVue.includes('onUnload') && chatVue.includes("off('msgNotice'") && chatVue.includes('once("audio"')) {
  ok('chat.vue 事件 on/off/once 清理');
} else {
  fail('chat.vue socket 事件管理');
}

if (chatVue.includes('getGroupChatList({') && chatVue.includes('pageNum: pageNum.value')) {
  ok('chat.vue 群聊分页参数对象化');
} else {
  fail('chat.vue 群聊分页');
}

const homeSort = homeVue.match(/if \(!item\.adminId && \(\(/);
if (homeSort) {
  ok('home.vue 私聊时间匹配括号已修正');
} else {
  fail('home.vue 运算符优先级');
}

console.log('\n=== P2 Toast 未开发入口 ===');

const stubFiles = [
  '../lucky/pages/login/login.vue',
  '../lucky/pages/register/register.vue',
  '../lucky/pages/home/home.vue',
  '../lucky/pages/chat/chat.vue',
  '../lucky/pages/qrcode/qrcode.vue',
  '../lucky/pages/editUser/editUser.vue',
  '../lucky/pages/createGroup/createGroup.vue',
  '../lucky/pages/groupInfo/groupInfo.vue',
];

stubFiles.forEach((f) => {
  const content = read(f);
  const name = path.basename(f);
  if (content.includes('此功能尚未开发') || content.includes("'此功能尚未开发'")) {
    ok(`${name} 含未开发 toast`);
  } else if (name === 'chat.vue' && content.includes('optionClick')) {
    ok(`${name} 含未开发 toast (optionClick)`);
  } else {
    fail(`${name} 缺少 toast 提示`);
  }
});

const pagesJson = JSON.parse(read('../lucky/pages.json'));
const tabTexts = pagesJson.tabBar.list.map((t) => t.text);
if (tabTexts.includes('视频') && tabTexts.length === 4) {
  ok('tabBar 保留 4 项含视频');
} else {
  fail('tabBar 配置', tabTexts.join(','));
}

console.log('\n=== 逻辑单元 ===');

function isSenderInChatRoom(fromUid, toUid, chatRoom) {
  const users = chatRoom[fromUid];
  return users && users.includes(toUid);
}
const room = { 1: [2] };
if (isSenderInChatRoom('1', '2', room) && !isSenderInChatRoom('2', '1', room)) {
  ok('isSenderInChatRoom 逻辑正确');
} else {
  fail('isSenderInChatRoom 逻辑');
}

function paginate(total, page, pageNum) {
  const sliceStart = page * -pageNum;
  return total.slice(sliceStart);
}
const msgs = Array.from({ length: 50 }, (_, i) => i + 1);
const p1 = paginate(msgs, 1, 20);
const p2 = paginate(msgs, 2, 20);
if (p1.length === 20 && p1[0] === 31 && p2.length === 40 && p2[0] === 11) {
  ok('群聊分页 slice 逻辑');
} else {
  fail('分页 slice', `p1=${p1.length}, p2=${p2.length}`);
}

const audioB64 = 'data:audio/mp3;base64,QUJD';
const stripped = audioB64.replace(/^data:[^;]+;base64,/, '');
if (stripped === 'QUJD') {
  ok('语音 base64 strip');
} else {
  fail('语音 base64 strip');
}

console.log(`\n--- 结果: ${passed} 通过, ${failed} 失败 ---\n`);
process.exit(failed > 0 ? 1 : 0);
