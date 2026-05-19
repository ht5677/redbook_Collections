## 1. 架构设计

```mermaid
flowchart LR
    subgraph "Frontend"
        A["App 主组件"]
        B["路由管理"]
        C["页面组件"]
        D["状态管理"]
        
        A --&gt; B
        B --&gt; C
        A --&gt; D
        D --&gt; C
    end
    
    subgraph "Pages"
        E["个人主页"]
        F["侧边栏组件"]
        G["设置页面"]
        H["新建专辑页面"]
    end
    
    C --&gt; E
    C --&gt; F
    C --&gt; G
    C --&gt; H
```

## 2. 技术描述

* **Frontend**: React\@18 + TypeScript + Vite

* **样式**: Tailwind CSS

* **图标**: 使用SVG内嵌图标

* **状态管理**: React useState

* **路由**: HashRouter (模拟移动端单页面应用)

* **初始化工具**: Vite + React + TypeScript

## 3. 路由定义

| Route      | Purpose   |
| ---------- | --------- |
| /          | 个人主页-收藏页面 |
| /settings  | 设置页面      |
| /new-album | 新建专辑页面    |

## 4. 页面组件结构

```
src/
├── main.tsx
├── App.tsx
├── pages/
│   ├── ProfilePage.tsx      // 个人主页
│   ├── SettingsPage.tsx     // 设置页面
│   └── NewAlbumPage.tsx     // 新建专辑页面
├── components/
│   ├── Sidebar.tsx          // 侧边栏组件
│   └── BottomNav.tsx        // 底部导航组件
└── index.css
```

## 5. 核心功能实现方案

### 5.1 侧边栏交互

* 使用 CSS 过渡动画实现滑入滑出效果

* 使用 useState 管理侧边栏显示/隐藏状态

* 点击遮罩层关闭侧边栏

### 5.2 页面切换

* 使用 HashRouter 管理路由

* 点击设置按钮跳转到 /settings

* 点击创建新专辑跳转到 /new-album

* 点击返回按钮回到上一页

### 5.3 移动端适配

* 容器最大宽度 480px

* 使用 flex 和 grid 布局

* 触摸友好的按钮尺寸

* 响应式字体大小

## 6. 样式系统

### 6.1 颜色变量

```css
--bg-primary: #121212;
--bg-secondary: #1e1e1e;
--text-primary: #ffffff;
--text-secondary: #b3b3b3;
--accent: #FF2442;
```

### 6.2 组件样式

* 卡片圆角: 12px

* 按钮圆角: 24px

* 阴影: 柔和的 elevation 效果

