# UIAPP Android APK 构建指南

本文档对应 UIAPP v1.0。按顺序执行即可从仓库源码生成可自行安装的 Android APK。

## 1. 环境准备

安装以下工具：

1. Node.js 22 或更高版本及 npm。
2. Android Studio（满足 Capacitor 8 官方环境要求）。
3. Android SDK Platform、Android SDK Build-Tools、Platform-Tools。
4. Android Studio 配套 JDK。优先使用 Android Studio / Gradle Wrapper 指定的 JDK。

检查 Node/npm：

```bash
node --version
npm --version
```

Capacitor 官方环境要求：https://capacitorjs.com/docs/getting-started/environment-setup

## 2. 克隆仓库并安装依赖

```bash
git clone https://github.com/hyyLab/UIAPP.git
cd UIAPP
npm install
```

## 3. 配置远程控制台入口

UIAPP 壳工程不托管 Web 控制台，也没有预设控制台域名。先确认你已部署的控制台地址，再分别编辑：

- `config/development.json`
- `config/testing.json`
- `config/production.json`

将 `startUrl` 设置为完整 HTTPS URL，并将该 URL 的主机名填写到 `allowedHosts`。development 也支持 Tailscale IPv4（100.64.0.0/10）上的 HTTP；当前 Android 网络策略仅为 `100.119.83.7` 开放明文 HTTP。初始配置为空；development/testing 空配置允许构建并在 App 启动时显示配置指引，production 空配置会被拒绝。

完整示例、字段解释和首次启动提示页说明见 [首次配置远程控制台](first-run-config.md)。

约束：

- HTTPS 可使用域名或 IP；HTTP 仅允许 Tailscale IPv4（100.64.0.0/10），且 Android 网络安全配置必须为目标 IP 单独放行。当前放行 `100.119.83.7`，更换服务器 IP 时同步修改 `native-template/res/xml/network_security_config.xml`。
- `allowedHosts` 是精确 hostname 白名单，不含协议、路径或通配符；需要跨子域导航时逐个列出。
- 不要将密码、Cookie、Token 或其他秘密写入配置。
- 正式发布必须使用 production 配置。

## 4. 首次生成 Android 工程并应用模板

首次克隆后执行：

```bash
npm run android:bootstrap
```

`android:bootstrap` 先由 Capacitor 8 生成完整的 `android/` Gradle 工程，再从 `native-template/` 安装以下文件：

| 模板 | 安装目标 | 用途 |
|---|---|---|
| `MainActivity.java` | `android/app/src/main/java/com/hyylab/uiapp/MainActivity.java` | WebView、白名单导航、系统图片选择器、返回键和错误重试 |
| `AndroidManifest.xml` | `android/app/src/main/AndroidManifest.xml` | INTERNET 权限、Launcher Activity、禁止明文流量 |
| `res/xml/network_security_config.xml` | `android/app/src/main/res/xml/network_security_config.xml` | 仅信任系统 CA；默认禁止 cleartext，仅对当前 Tailscale IP 开放 HTTP |
| `minSdkVersion` | `android/variables.gradle` | 自动设置为 26（Android 8.0） |

模板的 Manifest 使用独立的 Android 平台主题，不依赖 Capacitor 默认模板中的主题资源。模板脚本同时将 `android/variables.gradle` 的 `minSdkVersion` 强制设为 26。应用 ID / namespace 必须保持为 `com.hyylab.uiapp`。

**重要：** `native:apply` 会完整替换生成工程的 AndroidManifest.xml。若你自行增加了其他原生组件或权限，应先将变更合并进 `native-template/AndroidManifest.xml`，再运行模板脚本。

当前仓库不提交 Capacitor 生成的 `android/` 目录。每个新克隆工作区都必须先执行一次 `npm run android:bootstrap`；该命令不需要 Android SDK，只负责生成 Gradle 工程骨架并安装模板。之后执行环境同步，再使用 Android Studio / Gradle Wrapper 构建。若主动删除并重建了 `android/`，重新执行 `npm run android:bootstrap`。

## 5. 生成环境配置并同步 Capacitor

开发环境：

```bash
npm run cap:sync:dev
```

测试环境：

```bash
npm run cap:sync:test
```

正式环境：

```bash
npm run cap:sync:prod
```

这些命令先运行 `scripts/prepare-config.mjs`，将选定环境的非秘密配置写入 `www/remote-config.json`，再运行 `cap sync android`。Capacitor 会将文件复制到 `android/app/src/main/assets/public/remote-config.json`，供原生 Activity 读取。

development/testing 未配置时会生成空配置并显示警告；APK 启动后展示配置指引页，不会加载占位 URL。production 必须先填写完整 URL 和白名单，否则同步会失败。HTTP 只接受 Tailscale IPv4 地址段（100.64.0.0/10），普通公网或局域网 HTTP 会被拒绝。

生产环境不使用 Capacitor `server.url` / `server.allowNavigation` 承载远程页面；生产 WebView 由自定义 MainActivity 加载配置的 HTTPS URL。

## 6. AndroidManifest、网络和权限说明

模板 Manifest 声明：

- `android.permission.INTERNET`：加载远程控制台及调用其 HTTPS API 的必要权限。
- `android:usesCleartextTraffic="false"`：默认禁止明文 HTTP；`network_security_config.xml` 仅对指定 Tailscale IP 做精确例外。
- `android:networkSecurityConfig`：应用网络安全策略，仅信任系统 CA，默认禁止 cleartext，仅允许指定 Tailscale IP 的 HTTP。
- Launcher Activity：`com.hyylab.uiapp.MainActivity`，`exported=true`，符合 Android 12+ 对带 intent-filter Activity 的要求。

没有申请存储读写权限、媒体库权限或相机权限。网页图片上传通过 WebView 的 `onShowFileChooser` 启动系统 `ACTION_GET_CONTENT` 图片选择器，系统将选中的 content URI 回传给网页。该方式不需要广泛存储权限。

当前范围是单张图片选择，不包括相机拍摄、多图选择或目录浏览。既有 Web 控制台仍需通过 HTML `input type="file"` 发起选择，并使用原有上传 API 完成上传。请在真机上验证从选择到服务端收到图片的完整流程。

## 7. 在 Android Studio 中运行

```bash
npm run cap:open:android
```

在 Android Studio 中：

1. 等待 Gradle Sync 完成。
2. 选择 API 26 或更高的模拟器，或连接 Android 8.0+ 真机。
3. 点击 Run。
4. 验证控制台加载、网页图片选择与上传、返回键、断网提示和重试。

Android 设备应保持 Android System WebView / Chrome 组件更新。

## 8. 构建 Debug APK

先同步目标环境，例如：

```bash
npm run cap:sync:dev
```

Windows：

```bat
cd android
gradlew.bat assembleDebug
```

macOS/Linux：

```bash
cd android
./gradlew assembleDebug
```

产物通常位于：

`android/app/build/outputs/apk/debug/app-debug.apk`

通过 USB 安装（在仓库根目录执行）：

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

## 9. 构建签名 Release APK

正式构建前先同步 production：

```bash
npm run cap:sync:prod
```

推荐使用 Android Studio：

1. 打开 Android 工程。
2. 选择 **Build > Generate Signed Bundle / APK**。
3. 选择 APK。
4. 创建或选择专用 keystore。
5. 选择 release 构建类型并完成签名。

已正确配置签名参数时，也可使用 Gradle：

```bash
cd android
./gradlew assembleRelease
```

Release APK 通常位于 `android/app/build/outputs/apk/release/app-release.apk`。

签名密钥和密码必须安全备份，不能提交仓库或写入源码。丢失签名密钥可能导致后续版本无法作为同一应用覆盖升级。

## 10. 安装与自用分发

将签名后的 Release APK 通过自有渠道传输到 Android 设备安装。设备可能需要允许对应来源安装未知应用。本项目 v1.0 不发布 Google Play。

## 11. 发布前检查

- [ ] 使用 production 配置，URL / host 白名单匹配；若使用 HTTP，确认只用于已明确放行的 Tailscale IP。
- [ ] `allowedHosts` 仅包含可信主机。
- [ ] 最低 Android 版本为 API 26。
- [ ] Manifest 包含 INTERNET 权限；网络安全策略默认禁止明文流量，仅允许指定 Tailscale IP。
- [ ] 图片选择、取消选择和实际上传通过真机测试。
- [ ] 返回键、断网提示和重试通过测试。
- [ ] 非白名单链接不会在可信 WebView 内加载。
- [ ] TLS 证书错误会取消加载。
- [ ] Release APK 使用正式 keystore 签名。
- [ ] versionCode 已递增。
- [ ] keystore、密码和本地签名配置未进入 Git。

## 12. 常见问题

### 页面白屏

检查配置文件、URL、DNS、TLS 证书、服务器可用性和设备 WebView 版本。不要通过关闭证书校验解决。

### 图片选择器无法打开或上传失败

确认已运行 `npm run native:apply`，网页使用 `input type="file"`，并在 Android 真机测试。当前仅支持单张图片选择。服务端仍需允许对应图片上传请求。

### Gradle 无法同步

确认 Android Studio、Android SDK、JDK 与 Capacitor 8 模板要求兼容，并优先使用仓库中的 Gradle Wrapper。

## 13. 官方参考

- Capacitor 8 环境准备：https://capacitorjs.com/docs/getting-started/environment-setup
- Capacitor Android：https://capacitorjs.com/docs/android
- Capacitor 配置：https://capacitorjs.com/docs/config
- Capacitor 8 更新说明：https://capacitorjs.com/docs/updating/8-0
