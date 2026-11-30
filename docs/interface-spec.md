# UIAPP 接口与工程规范 v1.0

状态：已冻结（2026-12-01）

## 1. 已确认需求

| 项目 | 决策 |
|---|---|
| 技术 | Capacitor 8 |
| 最低 Android | Android 8.0 / API 26 |
| 控制台地址 | 部署时填写 HTTPS URL 占位符；禁止写入具体 IP |
| 登录 | 不需要，纯自用 |
| 分发 | 自行安装 Release APK，不上架 |
| 文件上传 | 必须支持网页选择图片并上传 |
| 推送 | 不实现 |
| 离线 | 不支持，依赖网络访问远程控制台 |

## 2. 架构边界

Android App 通过 Capacitor Android Runtime 提供 WebView 容器，加载既有远程 Web 控制台。

- Web 控制台负责页面、业务逻辑、HTTP API 和图片上传流程。
- Android 壳负责应用生命周期、WebView、系统返回键、网络错误反馈及文件选择兼容。
- 服务端继续提供控制台、业务 API 和上传接口。

不开发账号体系、推送、离线同步、独立原生业务页面或复杂 JSBridge。

## 3. 技术与版本

- Capacitor 8.x；所有 @capacitor 包使用一致版本并锁定精确版本。
- Node.js 22 或更高版本。
- Android Studio、Android SDK 使用 Capacitor 8 官方支持版本。
- minSdkVersion 固定为 26。
- compileSdkVersion / targetSdkVersion 遵循 Capacitor 8 官方模板，不自行降级。
- 使用 Android 工程自带的 Gradle Wrapper。

## 4. 项目结构

    UIAPP/
    ├── android/                 # Capacitor 生成的原生工程
    ├── config/
    │   ├── development.json
    │   ├── testing.json
    │   └── production.json
    ├── docs/
    │   ├── interface-spec.md
    │   └── build-guide.md
    ├── resources/
    ├── src/
    │   ├── config/app-config.ts
    │   └── types/app-config.d.ts
    ├── www/index.html
    ├── capacitor.config.ts
    ├── package.json
    └── README.md

## 5. 加载地址配置

各环境配置文件提供 startUrl 和 allowedHosts。初始值必须使用域名占位符，不得填写具体 IP：

- startUrl: https://YOUR-CONSOLE-DOMAIN/
- allowedHosts: [YOUR-CONSOLE-DOMAIN]

正式部署时替换为真实 HTTPS 域名。构建通过 UIAPP_ENV 选择环境；未指定时默认 development。Release 构建必须显式选择 production。

Capacitor server.url 加载远程控制台，server.allowNavigation 仅允许配置中的可信主机。生产环境禁止 HTTP、忽略证书错误或放宽到任意域名。

配置只保存非秘密信息，不得保存密码、Token、Cookie 等凭据。

## 6. WebView 与导航

1. App 启动后加载所选环境的 startUrl。
2. 非白名单外部链接交由系统浏览器处理或阻止，不得留在可信 WebView 中。
3. 系统返回键优先返回 Web 历史记录；无历史记录时按 Android App 退出行为处理。
4. 加载失败、超时或无网络时显示错误状态和重试入口，不允许静默白屏。
5. 不实现离线业务；网络恢复后用户可重新加载远程控制台。
6. 不复制或重写现有业务 API 和页面逻辑。

## 7. 图片上传

图片上传由既有 Web 控制台发起，Android 壳负责确保 HTML 文件选择流程在 Android WebView 中可用。

验收要求：
- 网页 input type=file 可以调起系统文件/媒体选择界面。
- 可以选择设备图片并回传网页。
- 取消选择不会导致页面卡死。
- 选择图片后既有网页上传流程能够完成。
- 不申请无关的存储、相机或麦克风权限。
- 如目标设备默认文件选择能力不满足验收，再增加专用文件选择插件或原生 WebChromeClient 适配。

## 8. 安全边界

- 生产控制台及 API 使用 HTTPS。
- 使用明确的可信域名白名单。
- 不允许任意外部页面获得可信 WebView 的原生桥接能力。
- 不关闭 TLS 证书校验。
- 正式构建关闭 WebView 远程调试。
- 不记录敏感请求头、Cookie 或用户文件内容。
- APK 不内置服务端密钥。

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
- [ ] 正式构建仅使用 HTTPS 且关闭调试。
- [ ] Release APK 可签名并自行安装。

## 11. v1.0 范围外

推送通知、离线缓存/同步、账号登录、应用商店发布和独立原生业务页面均不属于 v1.0。新增需求需单独变更规范。
