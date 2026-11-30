# UIAPP 构建指南

本文档对应 UIAPP v1.0，用于从源码构建可自行安装的 Android APK。

## 1. 环境准备

安装：

1. Node.js 22 或更高版本，建议当前 LTS。
2. npm。
3. Android Studio（满足 Capacitor 8 官方最低版本要求）。
4. Android SDK Platform、Build-Tools、Platform-Tools。
5. Android Studio 配套的 JDK。优先使用 Android Studio / Gradle Wrapper 指定的 JDK。

检查版本：

    node --version
    npm --version

官方环境要求：
https://capacitorjs.com/docs/getting-started/environment-setup

## 2. 获取源码与安装依赖

    git clone https://github.com/hyyLab/UIAPP.git
    cd UIAPP
    npm install

首次创建 Android 原生工程时（仓库还没有 android/ 目录）：

    npx cap add android

生成后将完整 android/ 工程纳入 Git 版本控制。后续开发者无需重复执行 cap add android。

## 3. 配置远程控制台地址

编辑对应环境文件：

- config/development.json
- config/testing.json
- config/production.json

将 startUrl 的 https://YOUR-CONSOLE-DOMAIN/ 替换为已部署的 HTTPS 控制台入口，并将 allowedHosts 中的占位主机替换为实际主机名。

注意：
- 不要填写具体 IP。
- 不要使用 HTTP。
- allowedHosts 只填写需要在应用内加载的可信主机。
- 不要把密码、Cookie、Token 等秘密写入配置文件。
- 正式构建必须选择 production 环境。

## 4. 同步 Capacitor

开发环境（macOS/Linux）：

    UIAPP_ENV=development npx cap sync android

Windows PowerShell：

    $env:UIAPP_ENV="development"
    npx cap sync android

正式环境（macOS/Linux）：

    UIAPP_ENV=production npx cap sync android

Windows PowerShell：

    $env:UIAPP_ENV="production"
    npx cap sync android

同步会将 Capacitor 配置及 Web 资源同步到 Android 工程。本项目使用远程控制台，业务页面由服务器提供；www/index.html 仅为 Capacitor 工程所需的本地占位资源，不代表离线业务能力。

## 5. 设置最低 Android 版本

确认生成的 Android 工程中 minSdkVersion 为 26，且应用模块 minSdk 不低于 26。

compileSdkVersion 和 targetSdkVersion 保持 Capacitor 8 模板及官方兼容要求，不要为了兼容旧设备而降低。

## 6. 在 Android Studio 中运行

    npx cap open android

在 Android Studio 中：

1. 等待 Gradle Sync 完成。
2. 选择 API 26 或更高的模拟器，或连接真机。
3. 点击 Run。
4. 检查远程控制台是否加载。
5. 检查图片上传、返回键和网络错误处理。

Android 8/9 设备的 WebView 通常由 Chrome 提供；Android 10 及以上通常使用 Android System WebView。测试设备应保持 WebView 组件更新。

## 7. 构建 Debug APK

macOS/Linux：

    cd android
    ./gradlew assembleDebug

Windows：

    cd android
    .\gradlew.bat assembleDebug

产物通常位于：

    android/app/build/outputs/apk/debug/app-debug.apk

USB 安装：

    adb install -r app/build/outputs/apk/debug/app-debug.apk

## 8. 构建签名 Release APK

推荐使用 Android Studio：

1. 先执行 production 配置的 Capacitor sync。
2. 打开 Android 工程。
3. 选择 Build > Generate Signed Bundle / APK。
4. 选择 APK。
5. 创建或选择专用 keystore。
6. 选择 release 构建类型。
7. 完成签名并构建。

在已正确配置签名参数时，也可以使用 Gradle：

    cd android
    ./gradlew assembleRelease

Release APK 通常位于：

    android/app/build/outputs/apk/release/app-release.apk

签名密钥和密码必须安全备份，不能提交到仓库、写入源码或发送到聊天记录。丢失签名密钥可能导致后续版本无法作为同一应用覆盖升级。

## 9. 安装与分发

将签名后的 Release APK 通过自有渠道传输到 Android 设备并安装。设备可能需要允许对应来源安装未知应用。

v1.0 不发布 Google Play，不构建推送或离线功能。

## 10. 发布前检查

- [ ] 使用 production.json。
- [ ] 正式 URL 为 HTTPS，且没有具体 IP 写死在源码中。
- [ ] allowedHosts 仅包含可信主机。
- [ ] Android 最低版本为 API 26。
- [ ] 图片选择及上传通过真机测试。
- [ ] 返回键、断网和重试通过测试。
- [ ] Release 构建关闭 WebView 调试。
- [ ] APK 使用正式 keystore 签名。
- [ ] versionCode 已递增。
- [ ] keystore、密码和本地签名配置未进入 Git。

## 11. 常见问题

### 页面白屏

检查 URL、DNS、TLS 证书、服务器可用性和设备 WebView 版本。不要通过关闭证书校验解决问题。

### 图片选择器无法打开

先在目标设备验证网页 input type=file 行为及 Capacitor Android WebView 版本。如果默认文件选择能力不足，再按 v1.0 规范引入受控文件选择插件或原生适配。

### Gradle 无法同步

确认 Android Studio、Android SDK、JDK 与 Capacitor 8 模板要求兼容，并优先使用项目 Gradle Wrapper。

## 12. 官方参考

- Capacitor 8 环境准备：https://capacitorjs.com/docs/getting-started/environment-setup
- Capacitor Android：https://capacitorjs.com/docs/android
- Capacitor 安装与同步：https://capacitorjs.com/docs/getting-started
- Capacitor 8 更新说明：https://capacitorjs.com/docs/updating/8-0
