# Easy Input Chrome 插件

一个 Chrome 浏览器插件，用于在可编辑元素下方显示浮动输入框，支持二次确认和内容优化。

## 功能特性

- 🎯 **智能检测**：自动检测 input、textarea 和 contenteditable 元素
- 📝 **浮动输入框**：在可编辑元素下方显示浮动输入框，自动带入原内容
- ⌨️ **快捷键支持**：
  - `Ctrl/Cmd + Enter`：确认输入
  - `Escape`：取消并关闭
- 🎨 **现代化 UI**：美观的界面设计，支持暗色模式
- 🔄 **自动定位**：跟随页面滚动和窗口大小变化自动调整位置
- ⚙️ **配置管理**：支持禁用特定域名或页面
- 🚫 **灵活控制**：可以全局禁用或针对特定网站禁用

## 安装方法

1. 打开 Chrome 浏览器，进入 `chrome://extensions/`
2. 开启右上角的"开发者模式"
3. 点击"加载已解压的扩展程序"
4. 选择本项目文件夹

## 使用方法

### 基本使用

1. 在任意网页上点击 input、textarea 或可编辑元素
2. 浮动输入框会自动出现在元素下方，并自动带入原内容
3. 在浮动输入框中输入或编辑内容
4. 点击"确认"按钮或按 `Ctrl/Cmd + Enter` 将内容写入原元素
5. 点击"取消"按钮或按 `Escape` 关闭浮动输入框

### 配置管理

#### 方式一：通过设置页面
1. 右键点击插件图标，选择"选项"
2. 或点击插件图标，选择"打开设置"
3. 在设置页面中可以：
   - 启用/禁用插件
   - 添加禁止的域名（该域名下所有页面禁用）
   - 添加禁止的 URL（包含该 URL 的页面禁用）
   - 快速添加当前页面或当前域名到禁止列表

#### 方式二：通过弹出菜单
1. 点击浏览器工具栏中的插件图标
2. 可以快速：
   - 启用/禁用插件
   - 禁用当前页面
   - 禁用当前域名
   - 打开完整设置页面

## 项目结构

```
easy-input/
├── manifest.json              # Chrome 插件配置文件
├── package.json               # Node.js 依赖配置
├── tsconfig.json              # TypeScript 配置
├── webpack.config.js          # Webpack 构建配置
├── src/                       # 源代码目录
│   ├── types.ts              # TypeScript 类型定义
│   ├── global.d.ts           # 全局类型声明
│   ├── config.ts             # 配置管理模块
│   ├── content.ts            # 内容脚本，实现主要功能
│   ├── components/           # React 组件目录
│   │   ├── Options.tsx       # 设置页面组件
│   │   ├── Options.css       # 设置页面样式
│   │   ├── Popup.tsx         # 弹出菜单组件
│   │   ├── Popup.css         # 弹出菜单样式
│   │   ├── DomainManager.tsx # 域名管理组件
│   │   └── DomainManager.css # 域名管理样式
│   ├── page/                 # 页面入口文件目录
│   │   ├── options/          # 设置页面
│   │   │   ├── options.html
│   │   │   └── options.tsx   # React 入口文件
│   │   ├── domain-manager/   # 域名管理页面
│   │   │   ├── domain-manager.html
│   │   │   └── domain-manager.tsx  # React 入口文件
│   │   └── popup/            # 弹出菜单页面
│   │       ├── popup.html
│   │       └── popup.tsx    # React 入口文件
│   └── style/                # 样式文件目录
│       ├── index.css         # 主样式文件
│       ├── floating-input.css # 浮动输入框样式
│       ├── animations.css    # 动画样式
│       └── dark-mode.css    # 暗色模式样式
├── dist/                     # 构建输出目录（运行 npm run build 后生成）
└── README.md                 # 说明文档
```

## 开发

### 安装依赖

```bash
npm install
```

### 构建项目

```bash
npm run build
```

这将：
1. 使用 Webpack 编译所有 TypeScript/React 文件为 JavaScript
2. 将编译后的文件输出到 `dist` 目录
3. 复制样式文件和图标到 `dist` 目录

### 开发模式（监听文件变化）

```bash
npm run dev
```

### 清理构建文件

```bash
npm run clean
```

## 技术栈

- **React 18** - UI 框架
- **TypeScript** - 类型安全
- **Webpack** - 构建工具
- **CSS Modules** - 样式管理

## 开发计划

- [x] 基础点击检测和浮动输入框
- [x] 自动带入原输入框内容
- [x] 配置管理和域名/URL 禁用功能
- [ ] 翻译功能
- [ ] 内容优化功能
- [ ] 输入验证功能

## 许可证

MIT

