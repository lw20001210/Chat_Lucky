import io from '@hyoga/uni-socket.io';
import { mainUrl } from '@/utils/config.js';
import { getLocal } from '@/utils/local.js';
import { statusStore } from '@/pinia/userInfo/status.js';

let socketInstance = null;
const handlerMap = new Map();

function bindInitListener() {
  const statusInfo = statusStore();
  const onInit = (msg) => {
    statusInfo.userList = msg;
  };
  socketInstance.on('init', onInit);
  if (!handlerMap.has('init')) {
    handlerMap.set('init', new Set());
  }
  handlerMap.get('init').add(onInit);
}

export function connect(userId) {
  if (!userId) return null;
  const statusInfo = statusStore();
  const uid = String(userId);

  if (
    socketInstance &&
    socketInstance.connected &&
    socketInstance._userId === uid
  ) {
    statusInfo.socket = socketInstance;
    return socketInstance;
  }

  disconnect();

  const token = getLocal('token') || '';
  socketInstance = io(mainUrl, {
    transports: ['websocket', 'polling'],
    timeout: 5000,
    query: { id: uid },
    auth: { token },
  });
  socketInstance._userId = uid;
  statusInfo.socket = socketInstance;
  bindInitListener();
  return socketInstance;
}

export function disconnect() {
  if (!socketInstance) return;
  handlerMap.forEach((handlers, event) => {
    handlers.forEach((handler) => {
      socketInstance.off(event, handler);
    });
  });
  handlerMap.clear();
  socketInstance.disconnect();
  socketInstance = null;
  const statusInfo = statusStore();
  statusInfo.socket = null;
  statusInfo.userList = [];
}

export function getSocket() {
  const statusInfo = statusStore();
  if (socketInstance) {
    statusInfo.socket = socketInstance;
  }
  return socketInstance;
}

export function on(event, handler) {
  const socket = getSocket();
  if (!socket || !handler) return;
  if (!handlerMap.has(event)) {
    handlerMap.set(event, new Set());
  }
  handlerMap.get(event).add(handler);
  socket.on(event, handler);
}

export function off(event, handler) {
  const socket = getSocket();
  if (!socket || !handler) return;
  socket.off(event, handler);
  if (handlerMap.has(event)) {
    handlerMap.get(event).delete(handler);
  }
}

export function once(event, handler) {
  if (!handler) return;
  const wrapper = (...args) => {
    off(event, wrapper);
    handler(...args);
  };
  on(event, wrapper);
}
