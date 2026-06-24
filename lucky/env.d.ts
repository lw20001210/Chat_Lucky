declare module 'crypto-js' {
  export function MD5(message: string): { toString(): string };
}

declare function onLoad(callback: (options?: any) => void): void;
declare function onShow(callback: () => void): void;
declare function onHide(callback: () => void): void;
declare function onUnload(callback: () => void): void;

interface UniApp {
  request: (options: any) => any;
  uploadFile: (options: any) => any;
  navigateTo: (options: any) => void;
  redirectTo: (options: any) => void;
  reLaunch: (options: any) => void;
  switchTab: (options: any) => void;
  showToast: (options: any) => void;
  showLoading: (options: any) => void;
  hideLoading: () => void;
  showActionSheet: (options: any) => void;
  showModal: (options: any) => void;
  setStorage: (options: any) => void;
  setStorageSync: (key: string, data: any) => void;
  getStorage: (options: any) => void;
  getStorageSync: (key: string) => any;
  removeStorage: (options: any) => void;
  removeStorageSync: (key: string) => void;
  chooseLocation: (options: any) => void;
  getLocation: (options: any) => void;
  getSystemInfoSync: () => any;
  getRecorderManager: () => any;
  createInnerAudioContext: () => any;
  onKeyboardHeightChange: (callback: (res: any) => void) => void;
  nextTick: (callback: () => void) => void;
  createSelectorQuery: () => any;
  startPullDownRefresh: (options?: any) => void;
  stopPullDownRefresh: () => void;
  onPullDownRefresh: (callback: () => void) => void;
  chooseImage: (options: any) => void;
  previewImage: (options: any) => void;
  saveImageToPhotosAlbum: (options: any) => void;
  downloadFile: (options: any) => void;
  canvasGetImageData: (options: any) => void;
  scanCode: (options: any) => void;
  makePhoneCall: (options: any) => void;
  setClipboardData: (options: any) => void;
  getClipboardData: (options: any) => void;
  onWindowResize: (callback: (res: any) => void) => void;
  onNetworkStatusChange: (callback: (res: any) => void) => void;
  getNetworkType: (options: any) => void;
  onUserCaptureScreen: (callback: () => void) => void;
  createVideoContext: (id: string) => any;
  createMapContext: (id: string) => any;
  onSocketMessage: (callback: (res: any) => void) => void;
  connectSocket: (options: any) => void;
  onSocketOpen: (callback: (res: any) => void) => void;
  onSocketError: (callback: (res: any) => void) => void;
  sendSocketMessage: (options: any) => void;
  closeSocket: (options?: any) => void;
  getImageInfo: (options: any) => void;
  base64ToPath: (base64: string) => Promise<string>;
  pathToBase64: (path: string) => Promise<string>;
  compressImage: (options: any) => void;
}

declare const uni: UniApp;

export interface Ref<T = any> {
  value: T;
}

declare module 'vue' {
  export function ref<T>(value: T): Ref<T>;
  export function reactive<T extends object>(obj: T): T;
  export function computed<T>(fn: () => T): Ref<T>;
  export function watch<T>(source: any, callback: any, options?: any): void;
  export function onMounted(fn: () => void): void;
  export function onUnmounted(fn: () => void): void;
  export function defineComponent(options: any): any;
  export function nextTick(fn?: () => void): Promise<void>;
  export type Component = any;

  interface ComponentCustomProperties {
    uni: UniApp;
  }
}

export {};
