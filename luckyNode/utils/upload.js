const fs = require('fs');
const path = require('path');
const { mainUrl } = require('../config');

const UPLOAD_DIRS = {
  avatar: '../static/avatar',
  mySpace: '../static/mySpace',
  groupAvatar: '../static/groupAvatar',
  chat: '../static/chat',
  audio: '../static/audio',
  groupImg: '../static/groupImg',
  groupAudio: '../static/groupAudio',
};

function saveFile(file, subDir) {
  const dir = UPLOAD_DIRS[subDir];
  if (!dir) throw new Error(`未知的上传目录: ${subDir}`);
  const times = Date.now();
  const extension = path.extname(file.originalFilename || '.png');
  const newFileName = `${times}${extension}`;
  const uploadPath = path.join(__dirname, dir, newFileName);
  const fileContent = fs.readFileSync(file.path);
  fs.writeFileSync(uploadPath, fileContent);
  return `${mainUrl}/static/${subDir}/${newFileName}`;
}

function saveFiles(files, subDir) {
  const keys = Object.keys(files);
  return keys.map((key) => saveFile(files[key], subDir));
}

module.exports = { saveFile, saveFiles, UPLOAD_DIRS };