# UIAPP 接口与工程规范 v1.0

- 状态：**已冻结**
- 冻结日期：2026-12-01
- 项目：hyyLab/UIAPP
- 形态：Capacitor 8 Android 工程 + 自定义原生 WebView Activity，加载既有远程 Web 控制台

## 1. 已确认需求

| 项目 | 决策 |
|---|---|
| 技术 | Capacitor 8 工程体系；生产页面由原生 Android WebView 加载 |
| 最低 Android | Android 8.0 / API 26 |
| 控制台地址 | 部署后填写真实 HTTPS URL；开发环境可使用明确放行的 Tailscale IPv4 HTTP 地址 |
| 登录 | 不需要，纯自用 |
| 分发 | 自行安装 Release APK，不上架 |
| 文件上传 | 必须支持网页选择图片并上传 |
| 推送 | 不实现 |
| 离线 | 不支持，依赖网络访问远程控制台 |

## 2. 架构与职责

Capacitor 8 用于管理 Android 平台工程、依赖同步和构建；生产环境由自定义 Android Activity 创建 WebView，直接加载环境配置指定的远程控制台。

采用自定义 WebView 的原因：Capacitor 官方将 server.url 和 server.allowNavigation 定义为开发/Live Reload 用途，不建议用于生产。因此生产 APK 不使用这两个配置承载远程站点。

- Web 控制台：页面、业务逻辑、HTTP API、图片上传界面与服务端交互。
- Android 壳：启动 WebView、可信域名导航控制、系统返回键、网络错误反馈、图片文件选择。
- Capacitor：Android 原生工程生成/同步及 Gradle 构建体系。
- 服务端：继续提供控制台、业务 API 和上传接口。

不开发账号体系、推送、离线同步、独立原生业务页面或复杂 JSBridge。

## 3. 技术与版本

- Capacitor：8.x；所有 @capacitor 包使用一致版本并锁定精确版本。
- Node.js：22 或更高版本。
- Android Studio、Android SDK 使用 Capacitor 8 官方支持版本。
- minSdkVersion 固定为 26。
- compileSdkVersion / targetSdkVersion 遵循 Capacitor 8 官方模板，不自行降级。
- 使用 Android 工程自带的 Gradle Wrapper。
- 生产 WebView 入口实现模板位于 native-template/MainActivity.java。

## 4. 项目结构

    UIAPP/
    ├── android/                 # npx cap add android 生成的原生工程
    ├── config/
    │   ├── development.json
    │   ├── testing.json
    │   └── production.json
    ├── docs/
    │   ├── interface-spec.md
    │   ├── first-run-config.md
    │   └── build-guide.md
    ├── native-template/
    │   └── MainActivity.java    # 复制到生成工程，替换默认 Activity
    ├── resources/
    ├── scripts/
    │   └── prepare-config.mjs   # 生成 Android assets 使用的环境配置
    ├── www/
    │   └── index.html           # Capacitor 同步所需本地占位入口
    ├── capacitor.config.ts
    └── package.json

## 5. 加载地址配置

各环境配置文件提供 startUrl 和 allowedHosts。仓库初始值为空：

- startUrl: ""
- allowedHosts: []

部署并确认控制台地址后，填写对应环境的真实 URL 和精确 hostname 白名单。HTTPS 可用域名或 IP；HTTP 仅允许 Tailscale IPv4（100.64.0.0/10），且 Android 网络安全配置必须为目标 IP 单独放行。

development/testing 未配置时，配置同步允许生成空的 remote-config.json，APK 启动后显示配置指引页，不尝试加载空地址。当前 v1.0 不支持在手机内输入或保存地址；需在电脑上编辑 config 文件、重新执行对应的 Capacitor sync、重新构建并安装 APK。

production 配置必须包含有效 startUrl，且 startUrl 的 hostname 必须包含在 allowedHosts 中；未配置或校验失败时，正式环境同步必须终止。普通 HTTP 地址会被拒绝。

构建通过 UIAPP_ENV 选择环境；未指定时默认 development。Release 构建必须显式选择 production。

scripts/prepare-config.mjs 在 Capacitor sync 前将选定环境的非秘密配置写入 www/remote-config.json。同步后，原生 Activity 从 Android assets/public/remote-config.json 读取配置并加载 startUrl。

生产环境不使用 Capacitor server.url 或 server.allowNavigation；不允许普通 HTTP，不忽略证书错误，也不放宽到任意域名。

配置只保存非秘密信息，不得保存密码、Token、Cookie 等凭据。

## 6. WebView 与导航规则

1. App 启动后读取本地打包的 remote-config.json，并加载 startUrl。
2. WebView 内仅允许 HTTPS，或 Tailscale IPv4 上的 HTTP，且 host 必须精确匹配 allowedHosts 的页面继续加载。
3. 非白名单链接交由系统浏览器处理；不允许任意外部页面留在可信 WebView 中。
4. 系统返回键优先返回 Web 历史记录；无历史记录时按 Android App 退出行为处理。
5. 主页面加载失败时显示错误反馈和重试入口，不允许静默白屏。
6. 不实现离线业务；网络恢复后用户可重新加载远程控制台。
7. 不复制或重写现有业务 API 和页面逻辑。

## 7. 图片上传

图片上传由既有 Web 控制台发起，Android 壳负责处理 HTML 文件选择流程。

验收要求：
- 网页 input type=file 可调起系统文件选择器。
- 可选择设备图片并将 URI 回传网页。
- 取消选择不会导致页面卡死。
- 既有网页上传流程能够完成上传。
- 使用 Android 系统文件选择器，不为普通图片选择申请无关存储权限。
- 第一阶段限制为图片选择，不承诺相机拍摄或多选。

## 8. 安全边界

- 生产控制台及 API 使用 HTTPS；开发环境允许通过 Tailscale 隧道访问明确配置的 HTTP 服务。
- 使用明确的可信域名白名单。
- 外部链接交由系统浏览器处理。
- 不关闭 TLS 证书校验；证书错误必须取消加载。
- 禁止混合内容。
- 不记录敏感请求头、Cookie 或用户文件内容。
- APK 不内置服务端密钥。
- WebView 仅开启网页正常运行所需的 JavaScript 和 DOM Storage；文件系统访问保持关闭。

## 9. 构建与发布

- Debug APK 仅用于开发测试。
- Release APK 使用专用签名密钥签名，自行安装分发。
- 签名密钥、密码和签名配置不得提交 Git。
- 每次发布递增 versionCode 并维护 versionName。
- Web 控制台更新不要求重建 APK；壳工程、原生配置或版本信息变化时才需重新发布。

## 10. 验收标准

- [ ] Android 8.0 / API 26 及以上设备可安装启动。
- [ ] 正确加载 production URL。
- [ ] 页面及既有控制台功能正常。
- [ ] 网页图片选择器可打开、选择和取消。
- [ ] 图片可通过既有网页流程上传成功。
- [ ] 返回键符合规范。
- [ ] 无网络/服务端不可用时有错误反馈和重试入口。
- [ ] 非白名单域名不会在可信 WebView 内加载。
- [ ] HTTPS 证书错误会取消加载。
- [ ] Release APK 可签名并自行安装。

## 11. v1.0 范围外

推送通知、离线缓存/同步、账号登录、应用商店发布、相机拍摄、多图选择和独立原生业务页面均不属于 v1.0。新增需求需单独变更规范。
