# Number Headings（标题编号）

在 Morz 文档中自动为标题编号或重新编号，生成大纲式编号（例如 `1.1.2`），可选插入目录，并可按需保持自动编号。

本插件由 liuke101 移植为 Morz 原生 SDK 版本，重写自 Kevin Albrecht 的 Obsidian 插件 **Number Headings**。

已在 `app.morz.app` 0.3.21 上测试通过（需要 Morz 0.3.21+，以使用 `ctx.vault.process`）。

## 安装

插件是一个包含两个文件的文件夹：

```text
number-headings/
├── manifest.json
└── main.js
```

在 Morz 桌面端或 Morz 网页版（`https://app.morz.app`）安装：

1. 打开 **设置 → 插件 / 第三方插件**。
2. 使用「从本地文件夹安装」，选择 `number-headings` 文件夹（桌面端也可以直接复制到 Morz 插件目录）。
3. 启用 **标题编号**（Number Headings）。

无需构建步骤、样式文件或网络访问。

## 命令

打开命令面板，搜索 "Number Headings" 或「标题编号」：

| 命令 | 说明 |
| --- | --- |
| 为文档全部标题编号（并显示选项） | 为全部标题编号、更新目录，然后居中显示可编辑设置的对话框。 |
| 为文档全部标题编号 | 为全部标题编号并更新目录，不显示对话框。 |
| 移除文档中所有标题的编号 | 移除所有标题的编号前缀；不会修改已有的目录。 |
| 将设置保存到 front matter | 把当前文档解析后的设置以 `number headings` 键写入 front matter。 |

带选项的命令会弹出居中的对话框，其中的设置项可以直接编辑。对话框中的修改只会写入当前文档：保存时会写入本文档的 front matter，不会更改插件的全局设置。对话框提供三个按钮：否、是，保存设置到文档、是，保存设置到文档并自动编号。若未修改设置，点击「否」仅关闭对话框，不重新编号也不写入 front matter；若修改了设置，点击「否」会按修改后的设置重新编号本文档，并把设置保存到本文档的 front matter。两个「是」按钮都会按对话框中修改后的设置重新编号文档，并把设置写入本文档的 front matter（「是，保存设置到文档并自动编号」同时开启自动编号）。输入无效时会弹出警告并保持对话框打开，文档保持不变。

如果文档关闭了编号（front matter 中含 `off`），编号命令不会执行；带选项的命令会显示警告。只读文档会显示错误提示。未修改设置时点击「否」仅关闭对话框，不需要文档已保存；修改设置后点击「否」或点击「是」保存到 front matter 时，需要文档已保存/有文件名（未命名文档会提示「请先保存或命名文档。」）。

## 设置

在 **设置 → 插件 → 标题编号** 中配置。这些全局设置适用于没有定义 `number headings` front matter 键的文档。

| 设置项 | 默认值 | 说明 |
| --- | --- | --- |
| 跳过最高标题级别 | 关 | 不为一级标题编号，编号从二级标题开始。 |
| 起始标题级别 | 1 | 开始编号的标题级别（1–6）。 |
| 最大标题级别 | 6 | 编号到的最大标题级别（1–6）；更深的标题保持不变。 |
| 起始编号值 | 空 | 第一个编号级别的起始值（例如 `2`、`C`、`IV` 或 `三`）。 |
| 一级标题样式 | `1` | `1` 为数字，`A` 为大写字母，`I` 为罗马数字，`一` 为中文数字（`一`、`二`、`三`……）。 |
| 一级以下标题样式 | `1` | 取值同上；二级及以下标题会整段按此样式编号，例如 `## 1.1`。 |
| 一级标题分隔符样式 | 无 | 一级标题编号与标题文字之间的符号：无、`:`、` :`、`.`、` .`、`-`、` -`、`—`、` —`、`、`、`)` 或 ` )`。 |
| 一级以下标题分隔符样式 | 无 | 用于更深层级的编号分隔符，取值同上。 |
| 自动编号 | 关 | 打开、切换或编辑文档时自动为其标题编号。 |
| 目录锚点 | 空 | 标记目录插入位置的标题后缀，例如 `^toc`。 |
| 跳过标题锚点 | 空 | 带此后缀的标题不会被编号，例如 `^skipped`。 |

## Front matter

文档级设置写在 YAML front matter 的 `number headings` 键下。只要存在这个键，该文档就会忽略上面的全局设置。

```yaml
---
alias:
- Example Alias
tags:
- example-tag
number headings: first-level 1, start-at 2, max 6, 1.1, auto, contents ^toc, skip ^skipped
---
```

各部分用逗号分隔，顺序不限：

| 部分 | 含义 |
| --- | --- |
| `off` | 关闭本文档的编号。 |
| `auto` | 为本文档开启自动编号。 |
| `first-level N` | 从第 `N` 级标题开始编号（1–6）。 |
| `max N` | 最多编号到第 `N` 级标题（1–6）。 |
| `start-at X` | 第一个编号级别从 `X` 开始（数字、单个大写字母、罗马数字或中文数字）。 |
| `contents ^toc` | 在原始标题以 `^toc` 结尾的标题下方插入/更新目录。 |
| `skip ^skipped` | 原始标题以 `^skipped` 结尾的标题不编号。 |
| `separator-level-1 S` | 第一个编号级别的分隔符，两个分隔符不同时使用。 |
| `separator-level-other S` | 一级以下编号级别的分隔符，两个分隔符不同时使用。 |
| 格式部分 | 用 `.` 连接的样式描述，可选 `_.` 前缀，最后可带分隔符。 |

### 格式部分

格式部分用来描述编号样式和分隔符，例如 `1.1`、`A.1`、`_.A.1`、`1.1:`、`A.1-`、`I.A —`、`一.1、`、`_.A.1:`。

- 第一个样式描述用于第一个编号级别，第二个用于更深的级别，并且更深的标题会整段用第二个样式显示，例如 `一.1` 会把一级标题编号为 `一`，把二级标题编号为 `1.1`。可选样式为 `1`（数字）、`A`（大写字母）、`I`（罗马数字）、`一`（中文数字）。
- 开头的 `_.` 表示跳过最高标题级别（`skipTopLevel`），第一个样式从二级标题开始生效。例如 `_.A.1` 会保持 `# 一级标题` 不变，`## 二级标题` 编号为 `A`，`### 三级标题` 编号为 `1.1`。
- 末尾可选分隔符：`:`、`.`、`-`、`—`、`)`、`、`，或前面加空格的 ` :`、` .`、` -`、` —`、` )`。不加表示没有分隔符。写在格式部分末尾的分隔符会同时用于一级和一级以下标题；需要两级使用不同分隔符时，在格式部分后面加 `separator-level-1` 和 `separator-level-other` 部分。例如 `number headings: 一.1, separator-level-1 、, separator-level-other :` 会生成 `# 一、 标题` 和 `## 1.1: 小标题`（插件始终在分隔符后放一个空格）。

插件写回 front matter 时，会按固定顺序生成逗号分隔的规范值；当 YAML 需要时会用单引号包裹（例如值以 `:` 结尾时）。

### 旧版 front matter 键

当没有 `number headings` 键时，仍会读取以下旧键。每个键都会覆盖对应的全局设置；`header-numbering-*` 是 `number-headings-*` 的备用名。

| 键 | 类型 |
| --- | --- |
| `number-headings-skip-top-level` / `header-numbering-skip-top-level` | 布尔值 |
| `number-headings-max-level` / `header-numbering-max-level` | 数字 1–6 |
| `number-headings-style-level-1` / `header-numbering-style-level-1` | `1`、`A`、`I` 或 `一` |
| `number-headings-style-level-other` / `header-numbering-style-level-other` | `1`、`A`、`I` 或 `一` |
| `number-headings-separator-level-1` / `header-numbering-separator-level-1` | 分隔符字符串 |
| `number-headings-separator-level-other` / `header-numbering-separator-level-other` | 分隔符字符串 |
| `number-headings-auto` / `header-numbering-auto` | 布尔值 |

## 目录行为

当 `contents` 是非空块 ID（以 `^` 开头且长度大于 2）时，插件会找到最后一个原始标题以该锚点结尾的标题，并在其下方插入目录。

- 目录项是按标题级别缩进的 Markdown 列表：

  ```markdown
  - [[#1 标题|1 标题]]
  	- [[#1.1 小节|1.1 小节]]
  		- [[#1.1.1 子小节|1.1.1 子小节]]
  ```

- 链接目标和显示文字使用编号后的标题文字（不包含末尾的块 ID 锚点）。被跳过的标题和超过 `maxLevel` 的标题保持原文字不变。
- 目录标题后已有的列表块会被替换；扫描遇到第一个非列表行或下一个标题即停止。没有旧列表时，目录会插入到目录标题下一行的行首。
- 编号和目录修改会合并为一次事务（一步撤销）。对已编号的文档再次执行命令不会产生变化。

## 自动编号

当当前文档解析后的设置开启 `auto`（全局设置或 front matter 中的 `auto`）且没有 `off` 时，插件会在后台自动编号。

- 触发时机：启用插件后约 300 ms、切换文档后约 200 ms、编辑后约 900 ms 防抖、插件设置变更后约 900 ms 防抖。来源为 `api` 或 `remote` 的编辑会被忽略，避免循环触发。
- 只有编号或目录确实不同时才会写入；只读文档和后台错误会静默跳过（错误只写入控制台日志，不弹通知）。
- 可在 front matter 中使用 `off` 为单个文档关闭自动编号。

## 迁移说明

本插件已重写为 **Morz 原生 SDK 插件**，不依赖 Obsidian 兼容层：

- `main.js` 是单个 CommonJS 文件，导出 `activate(ctx)` 与 `deactivate()`；只使用 `ctx.*` API，没有 import/require。
- 命令使用 `ctx.ui.command`；设置使用 `ctx.settings.defineSchema`（含中英双语标签/帮助/选项）与 `ctx.settings.onChange`；结果对话框使用 `ctx.ui.floating`，小卡片使用主题 CSS 变量与 `.button` / `.button-primary`。
- 编辑器修改由基于 `ctx.active.text()` / `headings()` 的纯规划层计算，再通过一次 `ctx.active.applyChanges(...)` 事务写入；定时器使用 `ctx.timers`；front matter 通过 `ctx.vault.process` 和纯文本 YAML 写入函数修改，保留其余内容字节不变，并保持编辑器缓冲区与磁盘同步。
- 所有用户可见文字通过 `ctx.i18n.t` 提供中英双语。
- Obsidian 专属实现（Modal、SettingTab、`processFrontMatter`、编辑器事务、定时轮询）已替换为 Morz 原生能力，不依赖 Obsidian 兼容层。

## 致谢与许可

Morz 原生移植：**liuke101**。

原 Obsidian 插件：**Number Headings**，作者 **Kevin Albrecht**（<https://github.com/onlyafly/number-headings-obsidian>），灵感来自 <https://github.com/hipstersmoothie/obsidian-plugin-toc>。

许可：MIT（Copyright (c) 2021 Kevin Albrecht）。本 Morz 原生移植版保持相同许可，并保留原作者版权声明。