# BitAria Plugins Registry

BitAria 官方与社区插件索引仓库。所有通过 PR 审核的主题令牌包与渲染插槽插件都会自动聚合为静态索引 `registry.json`，并通过 jsDelivr CDN 分发给 BitAria 桌面客户端的「插件与商店」页面。

## 远程索引地址

- jsDelivr CDN：`https://cdn.jsdelivr.net/gh/TnoxouL/bitaria-plugins-registry@main/registry.json`
- GitHub Raw：`https://raw.githubusercontent.com/TnoxouL/bitaria-plugins-registry/main/registry.json`

## 仓库结构

- `plugins/<plugin-id>/manifest.json`：单个插件的声明清单（每个插件独立目录，避免合并冲突）。
- `scripts/build-registry.mjs`：清单格式校验与 `registry.json` 聚合脚本。
- `.github/workflows/validate-and-build.yml`：PR 自动校验与 `main` 自动更新索引工作流。
- `registry.json`：自动生成的商店索引文件，请勿手动编辑。

## 投稿插件

请阅读 [CONTRIBUTING.md](./CONTRIBUTING.md)，并参考插件开发模板仓库 [bitaria-plugin-template](https://github.com/TnoxouL/bitaria-plugin-template)。
