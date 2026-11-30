# UIAPP 首次配置远程控制台

UIAPP 是远程 Web 控制台的 Android 壳工程，不包含控制台页面或业务服务。远程控制台可使用 HTTPS 地址；若只在 Tailscale 私有网络内访问，也可使用 Tailscale IPv4 地址（100.64.0.0/10）上的 HTTP 服务。

## 1. 配置开发环境地址

在仓库根目录打开 `config/development.json`，填写真实地址和对应主机名。例如，当前 Tailscale 控制台配置为：

```json
{
  "environment": "development",
  "startUrl": "http://100.119.83.7:17788",
  "allowedHosts": ["100.119.83.7"]
}
```

规则：

- `startUrl`：完整控制台 URL，可以包含端口和路径。
- `allowedHosts`：允许留在 App 内 WebView 加载的精确主机名，填写 hostname 或 IP，不带协议、端口、路径或尾部斜杠。
- 两者的主机名必须一致；白名单仍然是精确匹配，不支持通配符。
- HTTPS 可用于正常域名或 IP。development/testing 的 HTTP 仅允许 Tailscale IPv4 地址段 `100.64.0.0/10`，其他 HTTP 地址会被配置脚本拒绝；production 始终要求 HTTPS。
- 当前 Android 网络安全配置仅对 `100.119.83.7` 开放明文 HTTP；其他主机仍禁止明文流量。若更换 Tailscale 服务器 IP，需同步更新 `native-template/res/xml/network_security_config.xml` 中的精确 IP。
- HTTP 流量在 Tailscale 隧道内传输，但应用层本身没有 TLS；请确保服务仅通过 Tailscale 网络暴露，不要将该 HTTP 端口开放到公网。

测试环境和正式环境分别填写 `config/testing.json` 与 `config/production.json`。正式构建要求 production 配置完整；空配置会被构建脚本拒绝。

## 2. 同步配置并重新构建

在仓库根目录执行：

```bash
npm install
npm run cap:sync:dev
```

然后用 Android Studio 构建，或在仓库根目录执行：

Windows：

```powershell
cd android
.\\gradlew.bat assembleDebug
```

macOS / Linux：

```bash
cd android
./gradlew assembleDebug
```

将新生成的 `android/app/build/outputs/apk/debug/app-debug.apk` 安装到手机。已经安装的旧 APK 不会自动读取电脑上的配置文件，必须重新构建并安装新 APK。

正式 APK 请先配置 `config/production.json`，执行 `npm run cap:sync:prod`，再按 [构建指南](build-guide.md) 签名构建。

## 3. Tailscale 连接要求

- 手机和运行控制台的设备都必须安装并登录 Tailscale，且处于可互通的 tailnet。
- 手机访问控制台前，确认能通过 Tailscale IP 和端口连通。
- Android 只允许对当前配置的 `100.119.83.7` 使用明文 HTTP；其他主机的明文请求仍被 Android 网络安全策略阻止。
- WebView 内部导航仍受 `allowedHosts` 精确白名单限制；跳转到未列入白名单的主机将交由系统外部浏览器打开。
- HTTPS 的 TLS 证书错误仍会被拒绝，不会忽略证书错误。

## 4. 首次启动提示页说明

development/testing 的 `startUrl` 和 `allowedHosts` 都为空时，配置同步会给出警告并生成空配置，APK 仍可正常构建、安装和启动，但会显示配置说明页，不会尝试加载空地址或虚构域名。

当前 v1.0 不支持在手机提示页直接输入或保存地址。需要在电脑上编辑仓库配置、重新执行环境同步、重新构建并安装 APK。

## 5. 常见问题

- **仍显示配置提示页**：确认编辑的是当前构建环境对应的 JSON；确认已执行正确的 `cap:sync` 命令；确认安装的是刚生成的新 APK。
- **提示 startUrl hostname 不在 allowedHosts**：将 `startUrl` 的主机名准确加入 `allowedHosts`。
- **HTTP Tailscale 地址无法连接**：确认 URL 位于 `100.64.0.0/10`，并确认 Android 网络安全配置中的精确 IP 与目标 IP 一致。
- **提示无法连接控制台**：检查手机与服务器的 Tailscale 状态、服务监听地址、端口和防火墙规则。
- **正式构建被拒绝**：检查 `config/production.json` 是否有完整地址及匹配的 `allowedHosts`。
