import type { UserInfo } from '@vben/types';

import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { LOGIN_PATH } from '@vben/constants';
import { preferences } from '@vben/preferences';
import { resetAllStores, useAccessStore, useUserStore } from '@vben/stores';

import { ElNotification } from 'element-plus';
import { defineStore } from 'pinia';

import type { AuthApi } from '#/api/core/auth';
import { getAccessCodesApi, getUserInfoApi, loginApi, logoutApi } from '#/api';
import { $t } from '#/locales';

export const useAuthStore = defineStore('auth', () => {
  const accessStore = useAccessStore();
  const userStore = useUserStore();
  const router = useRouter();

  const loginLoading = ref(false);

  /**
   * 异步处理登录操作
   * Asynchronously handle the login process
   * @param params 登录表单数据，包含 username, password, tenantId
   */
  async function authLogin(
    params: AuthApi.LoginParams,
    onSuccess?: () => Promise<void> | void,
  ) {
    // 异步处理用户登录操作并获取 accessToken
    let userInfo: null | UserInfo = null;
    try {
      loginLoading.value = true;

      // 调用登录接口，后端返回 accessToken 和用户信息
      const loginResult = await loginApi(params);

      // 如果成功获取到 accessToken
      if (loginResult.accessToken) {
        // 将 accessToken 存储到 accessStore 中
        accessStore.setAccessToken(loginResult.accessToken);

        // 从登录结果中获取用户信息
        const backendUser = loginResult.user;

        // 转换为前端需要的 UserInfo 格式
        userInfo = {
          avatar: '',
          desc: '',
          homePath: preferences.app.defaultHomePath,
          realName: backendUser.username,
          roles: [],
          token: loginResult.accessToken,
          userId: backendUser.id,
          username: backendUser.username,
        };

        userStore.setUserInfo(userInfo);

        // 获取用户完整信息（包含角色等）
        try {
          const fullUserInfo = await getUserInfoApi();
          userStore.setUserInfo({
            ...userInfo,
            ...fullUserInfo,
            avatar: fullUserInfo.avatar ?? userInfo.avatar,
            desc: fullUserInfo.desc ?? userInfo.desc,
            homePath: fullUserInfo.homePath ?? userInfo.homePath,
            realName: fullUserInfo.realName ?? userInfo.realName,
            token: fullUserInfo.token ?? userInfo.token,
          });
          userInfo = userStore.userInfo as UserInfo;
        } catch {
          // 如果获取完整信息失败，使用登录返回的基本信息
        }

        // 获取用户权限码
        try {
          const accessCodes = await getAccessCodesApi();
          accessStore.setAccessCodes(accessCodes);
        } catch {
          // 获取权限码失败，使用空数组
          accessStore.setAccessCodes([]);
        }

        if (accessStore.loginExpired) {
          accessStore.setLoginExpired(false);
        } else {
          onSuccess
            ? await onSuccess?.()
            : await router.push(
                userInfo?.homePath || preferences.app.defaultHomePath,
              );
        }

        if (userInfo?.realName) {
          ElNotification({
            message: `${$t('authentication.loginSuccessDesc')}:${userInfo?.realName}`,
            title: $t('authentication.loginSuccess'),
            type: 'success',
          });
        }
      }
    } finally {
      loginLoading.value = false;
    }

    return {
      userInfo,
    };
  }

  async function logout(redirect: boolean = true) {
    try {
      await logoutApi();
    } catch {
      // 不做任何处理
    }
    resetAllStores();
    accessStore.setLoginExpired(false);

    // 回登录页带上当前路由地址
    await router.replace({
      path: LOGIN_PATH,
      query: redirect
        ? {
            redirect: encodeURIComponent(router.currentRoute.value.fullPath),
          }
        : {},
    });
  }

  async function fetchUserInfo() {
    const userInfo = await getUserInfoApi();
    userStore.setUserInfo({
      ...userInfo,
      avatar: userInfo.avatar ?? '',
      desc: userInfo.desc ?? '',
      homePath: userInfo.homePath ?? preferences.app.defaultHomePath,
      realName: userInfo.realName ?? userInfo.username,
      token: userInfo.token ?? '',
    });
    return userInfo;
  }

  function $reset() {
    loginLoading.value = false;
  }

  return {
    $reset,
    authLogin,
    fetchUserInfo,
    loginLoading,
    logout,
  };
});
