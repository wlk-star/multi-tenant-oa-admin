<div align="center">
  <a href="https://github.com/wlk-star/multi-tenant-oa-admin">
    <img alt="VbenAdmin Logo" width="215" src="https://unpkg.com/@vbenjs/static-source@0.1.7/source/logo-v1.webp">
  </a>
  <br>
  <br>

[![license](https://img.shields.io/github/license/wlk-star/multi-tenant-oa-admin.svg)](LICENSE)

  <h1>MultiTenant OA Admin</h1>
</div>

[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=wlk-star_multi-tenant-oa-admin&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=wlk-star_multi-tenant-oa-admin) ![codeql](https://github.com/wlk-star/multi-tenant-oa-admin/actions/workflows/codeql.yml/badge.svg) ![build](https://github.com/wlk-star/multi-tenant-oa-admin/actions/workflows/build.yml/badge.svg) ![ci](https://github.com/wlk-star/multi-tenant-oa-admin/actions/workflows/ci.yml/badge.svg) ![deploy](https://github.com/wlk-star/multi-tenant-oa-admin/actions/workflows/deploy.yml/badge.svg)

**中文** | [English](./README.md) | [日本語](./README.ja-JP.md)

## 简介

MultiTenant OA Admin 是一个基于 `Vue 3`、`TypeScript` 和 `Vben Admin` 构建的多租户 OA 后台系统。

它为不同企业租户提供统一平台下的独立使用空间，每个租户都可以维护各自的用户、角色、部门、菜单、权限和业务数据，同时由平台统一提供登录认证、权限控制、系统配置与后台管理能力。

## 升级提示

该版本为最新版本 `5.0`，与其他版本不兼容，如果你是新项目，建议使用最新版本。如果你想查看旧版本，请使用 [v2 分支](https://github.com/wlk-star/multi-tenant-oa-admin/tree/v2)

## 特性

- **现代技术栈**：基于 Vue 3、Vite 和 TypeScript 构建
- **多租户隔离**：支持租户级用户、组织、角色、菜单与数据隔离
- **统一平台治理**：集中提供认证、授权与后台管理能力
- **可配置界面**：内置主题、布局与国际化支持

## 预览

- [Vben Admin](https://vben.pro/) - 完整版中文站点

测试账号：vben/123456

<div align="center">
  <img alt="VbenAdmin Logo" width="100%" src="https://anncwb.github.io/anncwb/images/preview1.png">
  <img alt="VbenAdmin Logo" width="100%" src="https://anncwb.github.io/anncwb/images/preview2.png">
  <img alt="VbenAdmin Logo" width="100%" src="https://anncwb.github.io/anncwb/images/preview3.png">
</div>

### 使用 Gitpod

在 Gitpod（适用于 GitHub 的免费在线开发环境）中打开项目，并立即开始编码。

[![Open in Gitpod](https://gitpod.io/button/open-in-gitpod.svg)](https://gitpod.io/#https://github.com/wlk-star/multi-tenant-oa-admin)

## 文档

[文档地址](https://doc.vben.pro/)

## 安装使用

1. 获取项目代码

```bash
git clone https://github.com/wlk-star/multi-tenant-oa-admin.git
```

2. 安装依赖

```bash
cd multi-tenant-oa-admin
npm i -g corepack
pnpm install
```

3. 运行

```bash
pnpm dev
```

4. 打包

```bash
pnpm build
```

## 更新日志

[CHANGELOG](https://github.com/wlk-star/multi-tenant-oa-admin/releases)

## 如何贡献

非常欢迎你的加入！[提一个 Issue](https://github.com/wlk-star/multi-tenant-oa-admin/issues/new/choose) 或者提交一个 Pull Request。

**Pull Request 流程：**

1. Fork 代码
2. 创建自己的分支：`git checkout -b feature/xxxx`
3. 提交你的修改：`git commit -am 'feat(function): add xxxxx'`
4. 推送您的分支：`git push origin feature/xxxx`
5. 提交 `pull request`

## Git 贡献提交规范

参考 [vue](https://github.com/vuejs/vue/blob/dev/.github/COMMIT_CONVENTION.md) 规范 ([Angular](https://github.com/conventional-changelog/conventional-changelog/tree/master/packages/conventional-changelog-angular))

- `feat` 增加新功能
- `fix` 修复问题/BUG
- `style` 代码风格相关无影响运行结果的
- `perf` 优化/性能提升
- `refactor` 重构
- `revert` 撤销修改
- `test` 测试相关
- `docs` 文档/注释
- `chore` 依赖更新/脚手架配置修改等
- `ci` 持续集成
- `types` 类型定义文件更改

## 浏览器支持

本地开发推荐使用 `Chrome 80+` 浏览器

支持现代浏览器，不支持 IE

| [<img src="https://raw.githubusercontent.com/alrra/browser-logos/master/src/edge/edge_48x48.png" alt="Edge" width="24px" height="24px" />](http://godban.github.io/browsers-support-badges/)</br>Edge | [<img src="https://raw.githubusercontent.com/alrra/browser-logos/master/src/firefox/firefox_48x48.png" alt="Firefox" width="24px" height="24px" />](http://godban.github.io/browsers-support-badges/)</br>Firefox | [<img src="https://raw.githubusercontent.com/alrra/browser-logos/master/src/chrome/chrome_48x48.png" alt="Chrome" width="24px" height="24px" />](http://godban.github.io/browsers-support-badges/)</br>Chrome | [<img src="https://raw.githubusercontent.com/alrra/browser-logos/master/src/safari/safari_48x48.png" alt="Safari" width="24px" height="24px" />](http://godban.github.io/browsers-support-badges/)</br>Safari |
| :-: | :-: | :-: | :-: |
| last 2 versions | last 2 versions | last 2 versions | last 2 versions |

## 维护者

[@wlk-star](https://github.com/wlk-star)

## Star 历史

[![Star History Chart](https://api.star-history.com/svg?repos=wlk-star/multi-tenant-oa-admin&type=Date)](https://star-history.com/#wlk-star/multi-tenant-oa-admin&Date)

## 捐赠

如果你觉得这个项目对你有帮助，你可以帮作者买一杯咖啡表示支持！

![donate](https://unpkg.com/@vbenjs/static-source@0.1.7/source/sponsor.png)

<a style="display: block;width: 100px;height: 50px;line-height: 50px; color: #fff;text-align: center; background: #408aed;border-radius: 4px;" href="https://www.paypal.com/paypalme/cvvben">Paypal Me</a>

## 贡献者

<a href="https://openomy.app/github/wlk-star/multi-tenant-oa-admin" target="_blank" style="display: block; width: 100%;" align="center">
  <img src="https://openomy.app/svg?repo=wlk-star/multi-tenant-oa-admin&chart=bubble&latestMonth=3" target="_blank" alt="Contribution Leaderboard" style="display: block; width: 100%;" />
 </a>

<a href="https://github.com/wlk-star/multi-tenant-oa-admin/graphs/contributors">
  <img alt="Contributors" src="https://contrib.rocks/image?repo=wlk-star/multi-tenant-oa-admin" />
</a>

## Discord

- [Github Discussions](https://github.com/wlk-star/multi-tenant-oa-admin/discussions)

## 许可证

[MIT © wlk-star](./LICENSE)
