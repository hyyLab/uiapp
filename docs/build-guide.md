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

首次创建 Android 原生工程：

    npx cap add android

生成后必须将完整 android/ 工程纳入 Git 版本控制。后续开发者无需重复执行 cap add android。

## 3. 安装生产 WebView Activity

本项目不将 Capacitor server.url / allowNavigation 用作生产远程站点加载配置，因为 Capacitor 官方将其定义为 Live Reload / 开发用途。

首次生成 Android 工程后：

1. 将 native-template/MainActivity.java 复制到 android/app/src/main/java/com/hyylab/uiapp/MainActivity.java。
2. 删除 Capacitor 模板生成的同路径默认 MainActivity.java，再放入本项目模板。
3. 确认 AndroidManifest.xml 中 launcher Activity 仍指向 .MainActivity，并保留 INTERNET 权限。
4. 确认 app/build.gradle 的 namespace / applicationId 为 com.hyylab.uiapp。
5. 在 android/variables.gradle 中将 minSdkVersion 设置为 26。
6. 将上述生成工程及 MainActivity 一并提交 Git。

MainActivity 负责：
- 从 assets/public/remote-config.json 读取 URL 与白名单。
- 创建原生 WebView 并加载远程 HTTPS 控制台。
- 仅在白名单 HTTPS host 内部导航。
- 将外部链接交给系统浏览器。
- 处理 Android 返回键。
- 通过系统文件选择器选择图片并回传网页。
- 证书错误时取消连接，主页面加载失败时提供重试。

## 4. 配置远程控制台地址

编辑对应环境文件：

- config/development.json
- config/testing.json
- config/production.json

将 startUrl 的 https://YOUR-CONSOLE-DOMAIN/ 替换为已部署的 HTTPS 控制台入口，并将 allowedHosts 中的占位主机替换为实际主机名。

注意：
- 不要填写具体 IP。
- 不要使用 HTTP。
- allowedHosts 只填写确实需要在应用内加载的可信主机。
- 不要把密码、Cookie、Token 等秘密写入配置文件。
- 正式构建必须选择 production 环境。

## 5. 生成环境配置并同步 Capacitor

开发环境：

    npm run cap:sync:dev

测试环境：

    npm run cap:sync:test

正式环境：

    npm run cap:sync:prod

这些命令会先执行 scripts/prepare-config.mjs，将所选环境配置写入 www/remote-config.json，再执行 Capacitor sync。Capacitor 会将该文件复制到 Android assets/public/remote-config.json，供原生 Activity 读取。

正式构建前必须确认 production.json 已配置真实 HTTPS 域名。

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

先同步目标环境，例如：

    npm run cap:sync:dev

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

先执行正式环境同步：

    npm run cap:sync:prod

推荐使用 Android Studio：

1. 打开 Android 工程。
2. 选择 Build > Generate Signed Bundle / APK。
3. 选择 APK。
4. 创建或选择专用 keystore。
5. 选择 release 构建类型。
6. 完成签名并构建。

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
- [ ] TLS 证书错误会取消加载。
- [ ] APK 使用正式 keystore 签名。
- [ ] versionCode 已递增。
- [ ] keystore、密码和本地签名配置未进入 Git。

## 11. 常见问题

### 页面白屏

检查 URL、DNS、TLS 证书、服务器可用性和设备 WebView 版本。不要通过关闭证书校验解决问题。

### 图片选择器无法打开

确认已使用项目提供的 MainActivity.java，并在真机上验证网页 input type=file 行为。当前 v1.0 支持系统文件选择器的单图选择。

### Gradle 无法同步

确认 Android Studio、Android SDK、JDK 与 Capacitor 8 模板要求兼容，并优先使用项目 Gradle Wrapper。

## 12. 官方参考

- Capacitor 8 环境准备：https://capacitorjs.com/docs/getting-started/environment-setup
- Capacitor Android：https://capacitorjs.com/docs/android
- Capacitor 配置：https://capacitorjs.com/docs/config
- Capacitor 8 更新说明：https://capacitorjs.com/docs/updating/8-0
