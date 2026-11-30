# UIAPP 首次配置远程控制台

UIAPP 是远程 Web 控制台的 Android 壳工程，不包含控制台页面或业务服务。仓库当前没有预设控制台域名；需要先知道你实际部署的控制台 HTTPS 地址，再生成可连接的 APK。

## 1. 找到控制台地址

使用你已经部署并能在电脑浏览器打开的 Web 控制台地址。应当是完整的 HTTPS URL，例如：

```text
https://console.example.com/
```

上面的 `console.example.com` 只是格式示例，不是 UIAPP 已知或默认的服务地址。不要猜测域名，不要填写 IP、HTTP 地址、账号密码、Cookie 或 Token。

如果你还没有部署控制台，先完成控制台部署并确认 HTTPS 域名可以从手机网络访问；UIAPP 本身不能代替部署 Web 控制台。

## 2. 编辑开发环境配置

在仓库根目录打开 `config/development.json`，填写真实地址和对应主机名：

```json
{
  "environment": "development",
  "startUrl": "https://console.example.com/",
  "allowedHosts": ["console.example.com"]
}
```

请将示例域名替换为你的实际域名：

- `startUrl`：完整 HTTPS 页面地址，可以包含路径。
- `allowedHosts`：允许留在 App 内 WebView 加载的主机名，填写 hostname，不带协议、路径或尾部斜杠。
- 两者的主机名必须一致。若控制台确实会跳转到另一个可信子域，应将该主机名明确加入 `allowedHosts`。
- 不要为了消除白名单错误而加入不相关域名或通配符。

测试环境和正式环境分别填写 `config/testing.json` 与 `config/production.json`。正式构建要求 production 配置完整；空配置会被构建脚本拒绝。

## 3. 同步配置并重新构建

在仓库根目录执行：

```bash
npm install
npm run cap:sync:dev
```

然后用 Android Studio 构建，或在仓库根目录执行：

Windows：

```powershell
cd android
.\gradlew.bat assembleDebug
```

macOS / Linux：

```bash
cd android
./gradlew assembleDebug
```

将新生成的 `android/app/build/outputs/apk/debug/app-debug.apk` 安装到手机。已经安装的旧 APK 不会自动读取电脑上的配置文件，必须重新构建并安装新 APK。

正式 APK 请先配置 `config/production.json`，执行 `npm run cap:sync:prod`，再按 [构建指南](build-guide.md) 签名构建。

## 4. 首次启动提示页说明

development/testing 的 `startUrl` 和 `allowedHosts` 都为空时，配置同步会给出警告并生成空配置，APK 仍可正常构建、安装和启动，但会显示配置说明页，不会尝试加载空地址或虚构域名。

当前 v1.0 不支持在手机提示页直接输入或保存地址。需要在电脑上编辑仓库配置、重新执行环境同步、重新构建并安装 APK。这样可以让远程站点地址和 WebView 白名单随 APK 一起打包，保持既定的安全边界。

## 5. 常见问题

- **仍显示配置提示页**：确认编辑的是当前构建环境对应的 JSON；确认已执行正确的 `cap:sync` 命令；确认安装的是刚生成的新 APK。
- **提示 startUrl hostname 不在 allowedHosts**：将 `startUrl` 的主机名（不含协议和路径）准确加入 `allowedHosts`。
- **提示无法连接控制台**：检查手机网络、DNS、HTTPS 证书和服务端可用性。不要关闭 TLS 证书校验。
- **正式构建被拒绝**：检查 `config/production.json` 是否有真实 HTTPS 地址及匹配的 `allowedHosts`。
