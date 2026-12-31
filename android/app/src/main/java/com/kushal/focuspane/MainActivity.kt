package com.kushal.focuspane

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.core.app.NotificationCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

class MainActivity : Activity() {

    private lateinit var webView: WebView
    private var isFullscreen = true
    private var fileCallback: ValueCallback<Array<Uri>>? = null

    private val localHost = "appassets.focuspane.local"
    private val channelId = "focuspane_timer"
    private val reqFiles = 1001
    private val reqNotify = 1002

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        WindowCompat.setDecorFitsSystemWindows(window, false)
        window.statusBarColor = Color.TRANSPARENT
        window.navigationBarColor = Color.TRANSPARENT

        createNotificationChannel()
        requestNotificationPermissionIfNeeded()

        webView = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#050506"))
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                mediaPlaybackRequiresUserGesture = false
                allowFileAccess = false
                allowContentAccess = true
                cacheMode = WebSettings.LOAD_DEFAULT
                textZoom = 100
                builtInZoomControls = false
                displayZoomControls = false
                useWideViewPort = true
                loadWithOverviewMode = false
                setSupportZoom(false)
            }
            addJavascriptInterface(NativeBridge(), "FocusPaneNative")
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView?,
                    request: WebResourceRequest?
                ): WebResourceResponse? {
                    val uri = request?.url ?: return null
                    if (uri.host != localHost) return null
                    val rawPath = uri.path?.trimStart('/').orEmpty().ifEmpty { "index.html" }
                    // Strictly reject path traversal
                    if (rawPath.contains("..")) return null
                    val mime = mimeFor(rawPath)
                    val isBinary = rawPath.endsWith(".mp4", true) || rawPath.endsWith(".jpg", true) ||
                        rawPath.endsWith(".jpeg", true) || rawPath.endsWith(".png", true) ||
                        rawPath.endsWith(".webp", true) || rawPath.endsWith(".woff2", true)
                    val enc = if (isBinary) null else "UTF-8"

                    // Real HTTP 206 Range support for instant, seamless MP4 looping on Android WebView!
                    if (rawPath.endsWith(".mp4", true)) {
                        try {
                            val afd = assets.openFd(rawPath)
                            val total = afd.length
                            val rangeHeader = request.requestHeaders?.entries
                                ?.firstOrNull { it.key.equals("Range", ignoreCase = true) }?.value
                            if (rangeHeader != null && rangeHeader.startsWith("bytes=")) {
                                val spec = rangeHeader.removePrefix("bytes=").substringBefore(",").trim()
                                val parts = spec.split("-")
                                val start = parts.getOrNull(0)?.toLongOrNull() ?: 0L
                                val end = parts.getOrNull(1)?.toLongOrNull()?.coerceAtMost(total - 1) ?: (total - 1)
                                if (start in 0..end && end < total) {
                                    val len = end - start + 1
                                    val fis = afd.createInputStream()
                                    if (start > 0) fis.skip(start)
                                    val headers = mapOf(
                                        "Accept-Ranges" to "bytes",
                                        "Content-Range" to "bytes $start-$end/$total",
                                        "Content-Length" to len.toString(),
                                        "Cache-Control" to "public, max-age=31536000, immutable"
                                    )
                                    return WebResourceResponse(mime, null, 206, "Partial Content", headers, fis)
                                }
                            }
                            val headers = mapOf(
                                "Accept-Ranges" to "bytes",
                                "Content-Length" to total.toString(),
                                "Cache-Control" to "public, max-age=31536000, immutable"
                            )
                            return WebResourceResponse(mime, null, 200, "OK", headers, afd.createInputStream())
                        } catch (_: Exception) {
                            // Fall through to normal stream
                        }
                    }

                    return try {
                        val stream = assets.open(rawPath)
                        WebResourceResponse(mime, enc, stream)
                    } catch (_: Exception) {
                        null
                    }
                }
            }
            webChromeClient = object : WebChromeClient() {
                override fun onShowFileChooser(
                    webView: WebView?,
                    filePathCallback: ValueCallback<Array<Uri>>?,
                    fileChooserParams: FileChooserParams?
                ): Boolean {
                    fileCallback?.onReceiveValue(null)
                    fileCallback = filePathCallback
                    return try {
                        val intent = fileChooserParams?.createIntent() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            type = "*/*"
                        }
                        startActivityForResult(intent, reqFiles)
                        true
                    } catch (_: Exception) {
                        fileCallback?.onReceiveValue(null)
                        fileCallback = null
                        false
                    }
                }
            }
        }

        setContentView(webView)
        applySystemBars(true)
        webView.loadUrl("https://$localHost/index.html")
    }

    private fun mimeFor(path: String): String = when {
        path.endsWith(".html", true) -> "text/html"
        path.endsWith(".css", true) -> "text/css"
        path.endsWith(".js", true) -> "application/javascript"
        path.endsWith(".json", true) -> "application/manifest+json"
        path.endsWith(".woff2", true) -> "font/woff2"
        path.endsWith(".png", true) -> "image/png"
        path.endsWith(".jpg", true) || path.endsWith(".jpeg", true) -> "image/jpeg"
        path.endsWith(".mp4", true) -> "video/mp4"
        path.endsWith(".webm", true) -> "video/webm"
        path.endsWith(".svg", true) -> "image/svg+xml"
        path.endsWith(".webp", true) -> "image/webp"
        else -> "application/octet-stream"
    }

    private fun applySystemBars(hide: Boolean) {
        isFullscreen = hide
        val ctrl = WindowInsetsControllerCompat(window, window.decorView)
        ctrl.isAppearanceLightStatusBars = false
        ctrl.isAppearanceLightNavigationBars = false
        if (hide) {
            ctrl.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            ctrl.hide(WindowInsetsCompat.Type.systemBars())
        } else {
            ctrl.show(WindowInsetsCompat.Type.systemBars())
        }
    }

    private fun createNotificationChannel() {
        val mgr = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val ch = NotificationChannel(channelId, "FocusPane Timer", NotificationManager.IMPORTANCE_HIGH).apply {
            description = "Alerts when a focus session or break completes."
        }
        mgr.createNotificationChannel(ch)
    }

    private fun requestNotificationPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= 33) {
            if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), reqNotify)
            }
        }
    }

    @Deprecated("Legacy activity result for WebView file chooser")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == reqFiles) {
            val res: Array<Uri>? = when {
                resultCode != RESULT_OK || data == null -> null
                data.clipData != null -> Array(data.clipData!!.itemCount) { i -> data.clipData!!.getItemAt(i).uri }
                data.data != null -> arrayOf(data.data!!)
                else -> null
            }
            fileCallback?.onReceiveValue(res)
            fileCallback = null
        }
    }

    @Deprecated("Delegates back button to FocusPane UI before exiting")
    override fun onBackPressed() {
        webView.evaluateJavascript("Boolean(window.__focusPaneBack && window.__focusPaneBack())") { result ->
            if (result != "true") {
                runOnUiThread { super.onBackPressed() }
            }
        }
    }

    override fun onPause() {
        super.onPause()
        webView.onPause()
    }

    override fun onResume() {
        super.onResume()
        webView.onResume()
        applySystemBars(isFullscreen)
    }

    override fun onDestroy() {
        webView.destroy()
        super.onDestroy()
    }

    inner class NativeBridge {
        @JavascriptInterface
        fun setKeepScreenOn(on: Boolean) {
            runOnUiThread {
                if (on) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            }
        }

        @JavascriptInterface
        fun toggleFullscreen() {
            runOnUiThread { applySystemBars(!isFullscreen) }
        }

        @JavascriptInterface
        fun haptic(ms: Int) {
            val dur = ms.coerceIn(5, 120).toLong()
            try {
                if (Build.VERSION.SDK_INT >= 31) {
                    val vm = getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager
                    vm.defaultVibrator.vibrate(VibrationEffect.createOneShot(dur, VibrationEffect.DEFAULT_AMPLITUDE))
                } else {
                    @Suppress("DEPRECATION")
                    val v = getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
                    v.vibrate(VibrationEffect.createOneShot(dur, VibrationEffect.DEFAULT_AMPLITUDE))
                }
            } catch (_: Exception) {}
        }

        @JavascriptInterface
        fun notifyComplete(title: String, body: String) {
            try {
                val mgr = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                val note = NotificationCompat.Builder(this@MainActivity, channelId)
                    .setSmallIcon(R.mipmap.ic_launcher)
                    .setContentTitle(title)
                    .setContentText(body)
                    .setPriority(NotificationCompat.PRIORITY_HIGH)
                    .setAutoCancel(true)
                    .build()
                mgr.notify(101, note)
            } catch (_: Exception) {}
        }
    }
}
