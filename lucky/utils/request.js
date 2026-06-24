import { mainUrl } from '@/utils/config.js';
import { getLocal, removeLocal } from '@/utils/local.js';
import { showMsg } from '@/utils/Toast.js';
import { disconnect } from '@/utils/socketManager.js';
const request = (url, method, data = null) => {
  return new Promise((resolve, reject) => {
    uni.request({
      url: mainUrl + url,
      method,
      data,
      timeout: 10000,
      header: {
        authorization: getLocal('token') ? getLocal('token') : '',
      },
      success: (res) => {
        if (res.data && res.data.code === 401) {
          disconnect();
          removeLocal('token');
          removeLocal('username');
          removeLocal('id');
          uni.reLaunch({
            url: '/pages/login/login',
          });
          showMsg('登录已过期，请重新登录');
          return;
        }
        resolve(res);
      },
      fail: (err) => {
        showMsg('请求失败');
        reject(err);
      },
      complete: () => {},
    });
  });
};
export default request;
