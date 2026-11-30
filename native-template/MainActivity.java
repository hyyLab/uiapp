package com.hyylab.uiapp;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Log;
import android.view.Gravity;
import android.webkit.SslErrorHandler;
import android.net.http.SslError;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

public class MainActivity extends Activity {
    private static final String TAG = "UIAPP";
    private static final int FILE_PICKER_REQUEST = 4102;

    private WebView webView;
    private ValueCallback<Uri[]> fileChooserCallback;
    private String startUrl;
    private boolean allowTailscaleHttp;
    private final Set<String> allowedHosts = new HashSet<>();

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        if (!readRemoteConfig()) {
            showConfigurationError();
            return;
        }

        webView = new WebView(this);
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportMultipleWindows(false);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String scheme = uri.getScheme() == null ? "" : uri.getScheme();
                String host = uri.getHost();

                if (host != null && allowedHosts.contains(host.toLowerCase(Locale.ROOT))
                        && ("https".equalsIgnoreCase(scheme)
                        || (allowTailscaleHttp && "http".equalsIgnoreCase(scheme)
                        && isTailscaleIPv4(host)))) {
                    return false;
                }

                openExternal(uri);
                return true;
            }

            @Override
            public void onReceivedSslError(WebView view, SslErrorHandler handler, SslError error) {
                handler.cancel();
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request,
                                        android.webkit.WebResourceError error) {
                if (request.isForMainFrame()) {
                    showLoadError();
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (fileChooserCallback != null) {
                    fileChooserCallback.onReceiveValue(null);
                }
                fileChooserCallback = callback;

                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("image/*");

                try {
                    startActivityForResult(Intent.createChooser(intent, "选择图片"),
                            FILE_PICKER_REQUEST);
                } catch (ActivityNotFoundException exception) {
                    fileChooserCallback = null;
                    callback.onReceiveValue(null);
                    return false;
                }
                return true;
            }
        });

        webView.loadUrl(startUrl);
    }

    private static boolean isTailscaleIPv4(String hostname) {
        String[] octets = hostname.split("\\.", -1);
        if (octets.length != 4) {
            return false;
        }
        int[] values = new int[4];
        try {
            for (int i = 0; i < octets.length; i++) {
                if (octets[i].isEmpty() || !octets[i].matches("[0-9]{1,3}")) {
                    return false;
                }
                values[i] = Integer.parseInt(octets[i]);
                if (values[i] > 255) {
                    return false;
                }
            }
        } catch (NumberFormatException exception) {
            return false;
        }
        return values[0] == 100 && values[1] >= 64 && values[1] <= 127;
    }

    private boolean readRemoteConfig() {
        try (InputStream input = getAssets().open("public/remote-config.json")) {
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            byte[] chunk = new byte[4096];
            int count;
            while ((count = input.read(chunk)) != -1) {
                output.write(chunk, 0, count);
            }
            JSONObject config = new JSONObject(
                    new String(output.toByteArray(), StandardCharsets.UTF_8));

            startUrl = config.getString("startUrl");
            allowTailscaleHttp = !"production".equals(config.getString("environment"));
            JSONArray hosts = config.getJSONArray("allowedHosts");
            for (int i = 0; i < hosts.length(); i++) {
                allowedHosts.add(hosts.getString(i).toLowerCase(Locale.ROOT));
            }

            Uri parsed = Uri.parse(startUrl);
            String parsedHost = parsed.getHost();
            String scheme = parsed.getScheme();
            boolean allowedScheme = "https".equalsIgnoreCase(scheme)
                    || (allowTailscaleHttp && "http".equalsIgnoreCase(scheme)
                    && parsedHost != null && isTailscaleIPv4(parsedHost));
            if (!allowedScheme
                    || parsedHost == null
                    || !allowedHosts.contains(parsedHost.toLowerCase(Locale.ROOT))
                    || startUrl.contains("YOUR-CONSOLE-DOMAIN")) {
                throw new IllegalStateException("Remote console URL is missing or invalid");
            }
            return true;
        } catch (Exception exception) {
            Log.e(TAG, "Unable to load remote console configuration", exception);
            return false;
        }
    }

    private void showConfigurationError() {
        TextView message = new TextView(this);
        message.setText("UIAPP 尚未配置远程控制台地址。\\n\\n"
                + "请在电脑上编辑仓库 config/development.json：\\n"
                + "1. 将 startUrl 设置为控制台的 HTTPS 地址，或 Tailscale IPv4 的 HTTP 地址。\\n"
                + "2. 将 allowedHosts 设置为该地址的主机名（不含协议和路径）。\\n"
                + "3. 在仓库根目录执行 npm run cap:sync:dev，再重新构建并安装 APK。\\n\\n"
                + "当前版本不支持在手机内输入或保存地址。详细步骤见 docs/first-run-config.md。");
        message.setGravity(Gravity.CENTER);
        message.setTextSize(16);
        message.setPadding(32, 32, 32, 32);
        setContentView(message);
    }

    private void openExternal(Uri uri) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (ActivityNotFoundException ignored) {
            // No compatible external activity is installed.
        }
    }

    private void showLoadError() {
        runOnUiThread(() -> new AlertDialog.Builder(this)
                .setTitle("无法连接控制台")
                .setMessage("请检查网络连接后重试。")
                .setCancelable(false)
                .setNegativeButton("退出", (dialog, which) -> finish())
                .setPositiveButton("重试", (dialog, which) -> {
                    if (webView != null) {
                        webView.reload();
                    }
                })
                .show());
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_PICKER_REQUEST && fileChooserCallback != null) {
            Uri[] results = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                results = new Uri[]{data.getData()};
            }
            fileChooserCallback.onReceiveValue(results);
            fileChooserCallback = null;
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onDestroy() {
        if (fileChooserCallback != null) {
            fileChooserCallback.onReceiveValue(null);
            fileChooserCallback = null;
        }
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
