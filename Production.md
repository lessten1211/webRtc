你是一个资深前端音视频工程师 + WebGL 工程师。

请创建一个最小可运行（production-grade minimal）的 WebRTC 视频通话 Demo，并为本地视频添加基础 GPU 美颜效果。

🎯 技术栈（必须严格遵守）

React 18+

TypeScript

函数组件 + Hooks

Agora Web SDK NG (agora-rtc-sdk-ng)

WebGL（不要使用 Three.js / Babylon 等封装库）

⚠️ 禁止使用任何重量级美颜库。必须手写 shader。

🎯 最终效果

运行后：

自动请求摄像头权限

加入 Agora 频道

发布本地视频

订阅远端视频

本地画面通过 WebGL canvas 渲染 + 美颜

UI 极简，仅两个区域：

[ 本地 canvas ]
[ 远端视频 div ]


不要任何 UI 框架。

🎯 Agora 配置

直接使用 fake 值：

const APP_ID = "fake-app-id"
const CHANNEL = "test-channel"
const TOKEN = null


无需实现 token server。

🎯 WebGL 美颜要求（重点）

必须实现：

✔ 高斯模糊（3x3 kernel）

kernel 示例：

1 2 1
2 4 2
1 2 1


最后除以 16。

✔ 整体提亮
color.rgb += 0.2;


并 clamp 到 0~1。

🎯 Shader要求

顶点 + 片元 shader 必须内联字符串

不允许外部 shader 文件

使用 texImage2D 每帧上传 video texture

使用 requestAnimationFrame 渲染循环

🎯 视频管线（非常重要）

实现如下流程：

Camera → MediaStreamTrack
        → HTMLVideoElement (hidden)
        → WebGL texture
        → Canvas (美颜)


⚠️ 注意：

video 必须 muted + playsInline + autoplay

等待 video.onloadedmetadata 再开始渲染

🎯 Agora 行为
本地：

createCameraVideoTrack

publish

⚠️ 推送原始视频，不要推送美颜后的 canvas。

远端：

当收到：

client.on("user-published")


必须：

subscribe

调用 track.play(remoteDiv)

🎯 React结构（必须生成）

至少包含：

src/
 ├── App.tsx
 ├── useAgora.ts
 ├── useWebGLBeauty.ts

useAgora.ts

封装：

client 初始化

join

publish

subscribe

cleanup

必须：

防止重复 join

组件卸载时 leave()

useWebGLBeauty.ts

负责：

创建 WebGL context

编译 shader

创建 texture

渲染循环

处理 canvas resize

不要写成 class。

必须是 hook。

🎯 稳定性要求（非常关键）

避免这些常见错误：

✔ React 严格模式双执行

确保：

不重复 join

不重复 publish

可用：

const joinedRef = useRef(false)

✔ cleanup

组件卸载时：

cancelAnimationFrame

stop tracks

close client

✔ 错误处理

至少 catch：

摄像头拒绝

join 失败

打印清晰 console.error。

🎯 代码质量要求

生成的代码必须：

✅ 能直接在 create-react-app --template typescript 中运行
✅ 不需要修改即可启动
✅ 不允许伪代码
✅ 不允许 “此处省略实现”
✅ 不允许 TODO

🎯 输出格式（重要）

按顺序输出：

1️⃣ 安装依赖命令
2️⃣ 文件结构
3️⃣ 每个文件的完整代码
4️⃣ 启动方式

不要解释原理。

只输出可运行代码。

⭐️ 可选加分（如果模型能力强）

如果实现简单：

可额外加入：

devicePixelRatio 适配（避免 canvas 模糊）

使用 OES_texture_float 或线性采样优化

简单 FPS 控制（30fps）

但不要增加复杂度。

🔥 最终目标

让一个中级前端复制代码 → npm start → 立即看到带美颜的视频通话。