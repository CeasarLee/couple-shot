# 情侣拍 - 实时相机共享拍照小程序

让女友实时看到男友的相机镜头画面，指导拍照角度和构图，并可远程触发拍照。

## 功能特性

- **实时画面共享**：拍摄方的摄像头画面通过 TRTC 实时传输给指导方，延迟约 200ms
- **远程拍照**：指导方看到满意的构图后，可一键远程触发拍照
- **拍照反馈**：双向反馈机制，拍照成功/失败都会通知到指导方
- **摄像头控制**：支持前后摄像头切换、闪光灯开关
- **简易配对**：通过 6 位房间号快速配对，无需添加好友

## 前置准备

### 1. 注册微信小程序

前往 [微信公众平台](https://mp.weixin.qq.com/) 注册一个小程序账号，获取 AppID。

### 2. 选择小程序类目

小程序需要选择支持 `<live-pusher>` 和 `<live-player>` 组件的类目。可选类目包括：
- 社交 > 直播
- 教育 > 在线视频课程
- 医疗 > 互联网医院（远程诊疗）
- 工具 > 视频客服

具体可参考 [微信文档 - live-pusher 使用限制](https://developers.weixin.qq.com/miniprogram/dev/component/live-pusher.html)。

### 3. 开通腾讯云 TRTC

1. 前往 [腾讯云 TRTC 控制台](https://console.cloud.tencent.com/trtc)
2. 创建应用，获取 **SDKAppID** 和 **密钥（SecretKey）**
3. TRTC 每月提供 10,000 分钟免费时长

### 4. 开通微信云开发

在微信开发者工具中：
1. 点击「云开发」按钮开通云开发环境
2. 在云开发控制台创建以下数据库集合：
   - `rooms` - 房间管理
   - `signals` - 拍照信令通信

## 配置

### 配置 TRTC 凭证

编辑 `cloudfunctions/genUserSig/index.js`，填入你的 TRTC 凭证：

```javascript
const SDKAPPID = 1400xxxxxx  // 替换为你的 SDKAppID
const SECRETKEY = 'xxxxxxxxx' // 替换为你的 SecretKey
```

### 配置小程序 AppID

编辑 `project.config.json`，替换 `appid` 为你的小程序 AppID：

```json
{
  "appid": "wx________________"
}
```

## 部署步骤

### 1. 安装开发工具

下载并安装 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)。

在开发者工具中勾选「Live SDK」扩展（详情 > 本地设置 > 扩展 SDK）。

### 2. 导入项目

用微信开发者工具打开本项目根目录。

### 3. 安装 npm 依赖

```bash
cd miniprogram
npm install
```

然后在微信开发者工具中点击「工具 > 构建 npm」。

### 4. 部署云函数

在微信开发者工具中，右键点击 `cloudfunctions` 目录下的每个云函数文件夹，选择：
1. 「在终端中打开」→ 执行 `npm install`
2. 「上传并部署：云端安装依赖」

需要部署的云函数：
- `createRoom`
- `joinRoom`
- `genUserSig`

### 5. 创建数据库集合

在云开发控制台的「数据库」中，创建以下集合：
- `rooms`（权限设置为"所有用户可读，仅创建者可写"）
- `signals`（权限设置为"所有用户可读写"）

## 项目结构

```
情侣拍/
├── miniprogram/                   # 小程序前端
│   ├── app.js                     # 应用入口（云开发初始化）
│   ├── app.json                   # 全局配置
│   ├── app.wxss                   # 全局样式（主题变量）
│   ├── package.json               # npm 依赖（trtc-wx）
│   ├── pages/
│   │   ├── index/                 # 首页（创建/加入房间）
│   │   ├── photographer/          # 拍摄方页面（推流 + 拍照）
│   │   └── director/              # 指导方页面（拉流 + 远程拍照）
│   └── utils/
│       ├── trtc-helper.js         # TRTC SDK 封装
│       └── signal.js              # 云数据库信令通信
├── cloudfunctions/                # 微信云函数
│   ├── createRoom/                # 创建房间
│   ├── joinRoom/                  # 加入房间
│   └── genUserSig/                # 生成 TRTC 鉴权签名
├── project.config.json            # 项目配置
└── README.md
```

## 使用流程

1. **拍摄方**（男友）：打开小程序 → 点击「我是拍摄方」→ 自动创建房间并显示 6 位房间号
2. **指导方**（女友）：打开小程序 → 点击「我是指导方」→ 输入房间号加入
3. 连接成功后，指导方可以实时看到拍摄方的摄像头画面
4. 指导方点击拍照按钮，拍摄方手机自动拍照并保存到相册

## 技术栈

- **前端**：微信小程序原生开发（WXML + WXSS + JS）
- **实时音视频**：腾讯云 TRTC（trtc-wx SDK）
- **后端**：微信云开发（云函数 + 云数据库）
- **信令通信**：云数据库 watch() 实时监听
