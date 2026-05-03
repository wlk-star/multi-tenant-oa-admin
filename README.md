<div align="center">
  <a href="https://github.com/wlk-star/multi-tenant-oa-admin">
    <img alt="VbenAdmin Logo" width="215" src="https://unpkg.com/@vbenjs/static-source@0.1.7/source/logo-v1.webp">
  </a>
  <br>
  <br>

[![license](https://img.shields.io/github/license/wlk-star/multi-tenant-oa-admin.svg)](LICENSE)

  <h1>MultiTenant OA Admin</h1>
</div>

[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=wlk-star_multi-tenant-oa-admin&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=wlk-star_multi-tenant-oa-admin) [![codeql](https://github.com/wlk-star/multi-tenant-oa-admin/actions/workflows/codeql.yml/badge.svg)](https://github.com/wlk-star/multi-tenant-oa-admin/actions/workflows/codeql.yml) [![build](https://github.com/wlk-star/multi-tenant-oa-admin/actions/workflows/build.yml/badge.svg)](https://github.com/wlk-star/multi-tenant-oa-admin/actions/workflows/build.yml) [![ci](https://github.com/wlk-star/multi-tenant-oa-admin/actions/workflows/ci.yml/badge.svg)](https://github.com/wlk-star/multi-tenant-oa-admin/actions/workflows/ci.yml) [![deploy](https://github.com/wlk-star/multi-tenant-oa-admin/actions/workflows/deploy.yml/badge.svg)](https://github.com/wlk-star/multi-tenant-oa-admin/actions/workflows/deploy.yml)

**English** | [中文](./README.zh-CN.md) | [日本語](./README.ja-JP.md)

## Introduction

MultiTenant OA Admin is a multi-tenant OA admin platform built with `Vue 3`, `TypeScript`, and `Vben Admin`.

It provides multiple enterprise tenants with a shared platform and isolated spaces, so each tenant can manage its own users, roles, departments, menus, permissions, and business data independently while the platform keeps unified authentication, authorization, and administration capabilities.

## Upgrade Notice

This is the latest version, 5.0, and it is not compatible with previous versions. If you are starting a new project, it is recommended to use the latest version. If you wish to view the old version, please use the [v2 branch](https://github.com/wlk-star/multi-tenant-oa-admin/tree/v2).

## Features

- **Modern Stack**: Built with Vue 3, Vite, and TypeScript
- **Multi-Tenant Isolation**: Separate tenant-level users, organizations, roles, menus, and data
- **Unified Platform Control**: Centralized authentication, authorization, and system administration
- **Configurable UI**: Theme, layout, and internationalization support out of the box

## Preview

- [Vben Admin](https://vben.pro/) - Full version Chinese site

Test Account: vben/123456

<div align="center">
  <img alt="VbenAdmin Logo" width="100%" src="https://anncwb.github.io/anncwb/images/preview1.png">
  <img alt="VbenAdmin Logo" width="100%" src="https://anncwb.github.io/anncwb/images/preview2.png">
  <img alt="VbenAdmin Logo" width="100%" src="https://anncwb.github.io/anncwb/images/preview3.png">
</div>

### Use Gitpod

Open the project in Gitpod (free online dev environment for GitHub) and start coding immediately.

[![Open in Gitpod](https://gitpod.io/button/open-in-gitpod.svg)](https://gitpod.io/#https://github.com/wlk-star/multi-tenant-oa-admin)

## Documentation

[Document](https://doc.vben.pro/)

## Install and Use

1. Get the project code

```bash
git clone https://github.com/wlk-star/multi-tenant-oa-admin.git
```

2. Install dependencies

```bash
cd multi-tenant-oa-admin
npm i -g corepack
pnpm install
```

3. Run

```bash
pnpm dev
```

4. Build

```bash
pnpm build
```

## Change Log

[CHANGELOG](https://github.com/wlk-star/multi-tenant-oa-admin/releases)

## How to Contribute

You are very welcome to join! [Raise an issue](https://github.com/wlk-star/multi-tenant-oa-admin/issues/new/choose) or submit a Pull Request.

**Pull Request Process:**

1. Fork the code
2. Create your branch: `git checkout -b feat/xxxx`
3. Submit your changes: `git commit -am 'feat(function): add xxxxx'`
4. Push your branch: `git push origin feat/xxxx`
5. Submit `pull request`

## Git Contribution Submission Specification

Reference [vue](https://github.com/vuejs/vue/blob/dev/.github/COMMIT_CONVENTION.md) specification ([Angular](https://github.com/conventional-changelog/conventional-changelog/tree/master/packages/conventional-changelog-angular))

- `feat` Add new features
- `fix` Fix the problem/BUG
- `style` The code style is related and does not affect the running result
- `perf` Optimization/performance improvement
- `refactor` Refactor
- `revert` Undo edit
- `test` Test related
- `docs` Documentation/notes
- `chore` Dependency update/scaffolding configuration modification etc.
- `ci` Continuous integration
- `types` Type definition file changes

## Browser Support

The `Chrome 80+` browser is recommended for local development

Support modern browsers, not IE

| [<img src="https://raw.githubusercontent.com/alrra/browser-logos/master/src/edge/edge_48x48.png" alt="Edge" width="24px" height="24px" />](http://godban.github.io/browsers-support-badges/)</br>Edge | [<img src="https://raw.githubusercontent.com/alrra/browser-logos/master/src/firefox/firefox_48x48.png" alt="Firefox" width="24px" height="24px" />](http://godban.github.io/browsers-support-badges/)</br>Firefox | [<img src="https://raw.githubusercontent.com/alrra/browser-logos/master/src/chrome/chrome_48x48.png" alt="Chrome" width="24px" height="24px" />](http://godban.github.io/browsers-support-badges/)</br>Chrome | [<img src="https://raw.githubusercontent.com/alrra/browser-logos/master/src/safari/safari_48x48.png" alt="Safari" width="24px" height="24px" />](http://godban.github.io/browsers-support-badges/)</br>Safari |
| :-: | :-: | :-: | :-: |
| last 2 versions | last 2 versions | last 2 versions | last 2 versions |

## Maintainer

[@wlk-star](https://github.com/wlk-star)

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=wlk-star/multi-tenant-oa-admin&type=Date)](https://star-history.com/#wlk-star/multi-tenant-oa-admin&Date)

## Donate

If you think this project is helpful to you, you can help the author buy a cup of coffee to show your support!

![donate](https://unpkg.com/@vbenjs/static-source@0.1.7/source/sponsor.png)

<a style="display: block;width: 100px;height: 50px;line-height: 50px; color: #fff;text-align: center; background: #408aee;border-radius: 4px;" href="https://www.paypal.com/paypalme/cvvben">Paypal Me</a>

## Contributors

<a href="https://openomy.app/github/wlk-star/multi-tenant-oa-admin" target="_blank" style="display: block; width: 100%;" align="center">
  <img src="https://openomy.app/svg?repo=wlk-star/multi-tenant-oa-admin&chart=bubble&latestMonth=3" target="_blank" alt="Contribution Leaderboard" style="display: block; width: 100%;" />
 </a>

<a href="https://github.com/wlk-star/multi-tenant-oa-admin/graphs/contributors">
  <img alt="Contributors" src="https://contrib.rocks/image?repo=wlk-star/multi-tenant-oa-admin" />
</a>

## Discord

- [Github Discussions](https://github.com/wlk-star/multi-tenant-oa-admin/discussions)

## License

[MIT © wlk-star](./LICENSE)
