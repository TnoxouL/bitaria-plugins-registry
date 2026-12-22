# BitAria 插件投稿指南

欢迎向 BitAria 社区提交主题包或渲染插槽插件。

## 提交流程

1. Fork 本仓库。
2. 在 `plugins/` 下新建以插件唯一 `id` 命名的目录（仅允许小写字母、数字、点、短横线，例如 `plugins/yourname-ocean-glass/`）。
3. 在目录内放入 `manifest.json`，满足 BitAria Plugin API v1 规范（可参考 [bitaria-plugin-template](https://github.com/TnoxouL/bitaria-plugin-template)）。
4. 本地运行 `node scripts/build-registry.mjs --check` 确认校验通过。
5. 提交 Pull Request；GitHub Actions 会自动检查清单结构、唯一 ID 与安全性规则，合并后自动更新 `registry.json`。

## 安全规范

- 主题包（`kind: "theme"`）只能包含样式令牌（`tokens`）与纯视觉 CSS（`customCss`），禁止 `@import` 外部资源或脚本注入。
- 所有插件必须声明真实作者名、版本号、简介与开源仓库链接。
