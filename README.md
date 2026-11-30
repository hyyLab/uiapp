# UIAPP

UIAPP 是一个自用 Android WebView 壳，用于打开既有远程 Web 控制台。业务页面和 API 仍由远程控制台提供，APK 不内置业务服务。

## v1.0 范围

- Capacitor 8 管理 Android 工程和 Gradle 构建
- 原生 Android WebView 加载远程 HTTPS 控制台
- 最低 Android 8.0（API 26）
- 按 development / testing / production 配置入口 URL 和精确 host 白名单
- 网页图片上传通过 Android 系统文件选择器完成
- 无登录、无推送、无离线模式
- Release APK 自行安装分发，不上架应用商店

## 克隆、配置、构建、安装

### 1. 准备环境

安装 Node.js 22+、npm、Android Studio、Android SDK（API 26+）及 Android Studio 配套 JDK。构建使用项目生成的 Gradle Wrapper。

### 2. 克隆并安装依赖

```bash
git clone https://github.com/hyyLab/UIAPP.git
cd UIAPP
npm install
```

### 3. 配置远程控制台域名

编辑 `config/development.json`、`config/testing.json`、`config/production.json`，将 `YOUR-CONSOLE-DOMAIN` 替换为已部署控制台的真实 HTTPS 主机名，并确保 `allowedHosts` 包含该主机。不要填写 IP、HTTP 地址或任何密钥。

### 4. 首次生成 Android 工程并应用原生模板

```bash
npm run cap:add:android
npm run native:apply
```

模板脚本会安装自定义 MainActivity、AndroidManifest 权限/Activity 声明和禁止明文流量的网络安全配置。首次生成后的 `android/` 工程应纳入版本控制；之后克隆该仓库即可直接使用，不必再次执行 `cap:add:android`。若主动重新生成 Android 工程，再执行一次 `npm run native:apply`。

### 5. 同步环境配置

开发：`npm run cap:sync:dev`

测试：`npm run cap:sync:test`

正式：`npm run cap:sync:prod`

正式 APK 必须使用 production 配置。

### 6. 打开工程、构建并安装

```bash
npm run cap:open:android
```

在 Android Studio 等待 Gradle Sync，选择 API 26+ 模拟器或真机后运行。也可在 Windows 使用 `cd android && .\\gradlew.bat assembleDebug` 构建 Debug APK，产物位于 `android/app/build/outputs/apk/debug/app-debug.apk`；然后执行 `adb install -r android/app/build/outputs/apk/debug/app-debug.apk` 安装。

签名 Release APK 请按 [构建指南](docs/build-guide.md) 的签名章节操作。

## 文档

- [接口与工程规范 v1.0](docs/interface-spec.md)
- [Android APK 构建指南](docs/build-guide.md)

## 重要说明

本仓库源码和模板不等于已验证的 APK。若当前开发机未安装 Android SDK / Android Studio，仍可完成代码与配置审查，但必须在具备 Android 构建环境的机器上执行 Gradle 构建，并在 Android 8.0+ 真机验证图片选择、上传、导航和网络错误处理。
