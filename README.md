# WebRTC Beauty Demo

Production-grade minimal WebRTC 视频通话 Demo with GPU 美颜效果。

## 安装依赖

```bash
npm install
```

## 启动方式

```bash
npm start
```

浏览器会自动打开 http://localhost:3000

## 功能说明

- ✅ 自动请求摄像头权限
- ✅ 加入 Agora 频道
- ✅ 发布本地视频（原始视频）
- ✅ 订阅远端视频
- ✅ 本地画面通过 WebGL canvas 渲染 + GPU 美颜
- ✅ 美颜效果：高斯模糊（3x3 kernel）+ 整体提亮

## 技术栈

- React 18 + TypeScript
- Agora Web SDK NG
- WebGL (手写 shader)
- 函数组件 + Hooks

## 文件结构

```
src/
├── App.tsx              # 主组件
├── useAgora.ts          # Agora SDK 封装
├── useWebGLBeauty.ts    # WebGL 美颜 Hook
└── index.tsx            # 入口文件
```

## 注意事项

- 本地视频推送的是原始视频，不是美颜后的 canvas
- 美颜仅应用于本地显示的 canvas
- 使用 fake Agora credentials，实际连接会失败
- 要实际测试，需要替换真实的 APP_ID 和 TOKEN
# webRtc
