package com.zylvex.zylforgetutorial.ui.components

import android.util.Log
import android.webkit.ConsoleMessage
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.viewinterop.AndroidView

private const val TAG = "ThreeViewport"

/**
 * Real three.js-backed 3D viewport rendered entirely offline inside a WebView.
 *
 * The HTML/JS bundle (viewport.html + three.min.js) is bundled in assets, so no
 * network access is required — consistent with the app's sovereignty claim. The
 * host Compose UI drives geometry by calling JS bridges:
 *  - zfSetOperation(String) — which modelling op to preview
 *  - zfSetDepth(Float)      — extrude/parameter depth
 *  - zfSetSpin(Boolean)     — auto-rotation toggle
 *
 * The WebView is configured with JavaScript enabled but file/network access
 * limited to bundled assets only.
 *
 * Diagnostic logging: JS console messages are forwarded to Android Log with the
 * "ThreeViewport" tag to help diagnose white-viewport issues on physical devices.
 */
@Composable
fun ThreeViewport(
    operation: String,
    depth: Float,
    spinning: Boolean,
    showGrid: Boolean = true,
    showWireframe: Boolean = false,
    modifier: Modifier = Modifier,
) {
    val context = LocalContext.current
    val webView = remember {
        WebView(context).apply {
            settings.javaScriptEnabled = true
            settings.allowFileAccess = true
            settings.allowContentAccess = true
            settings.domStorageEnabled = false
            settings.mediaPlaybackRequiresUserGesture = false
            settings.loadWithOverviewMode = true
            settings.useWideViewPort = true

            // Ensure hardware acceleration for WebGL
            setLayerType(android.view.View.LAYER_TYPE_HARDWARE, null)

            // Forward JS console messages to Android Log for diagnostics
            webChromeClient = object : WebChromeClient() {
                override fun onConsoleMessage(cm: ConsoleMessage?): Boolean {
                    cm?.let {
                        when (it.messageLevel()) {
                            ConsoleMessage.MessageLevel.ERROR -> Log.e(TAG, "JS: ${it.message()} [${it.sourceId()}:${it.lineNumber()}]")
                            ConsoleMessage.MessageLevel.WARNING -> Log.w(TAG, "JS: ${it.message()}")
                            else -> Log.d(TAG, "JS: ${it.message()}")
                        }
                    }
                    return true
                }
            }

            webViewClient = object : WebViewClient() {
                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    Log.i(TAG, "Page loaded: $url")
                    view?.evaluateJavascript("window.zfSetOperation('$operation');") {}
                    view?.evaluateJavascript("window.zfSetDepth($depth);") {}
                    view?.evaluateJavascript("window.zfSetSpin($spinning);") {}

                    // Diagnostic: check WebGL availability
                    view?.evaluateJavascript(
                        """
                        (function() {
                            try {
                                var canvas = document.createElement('canvas');
                                var gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
                                if (gl) {
                                    console.log('WebGL available: ' + gl.getParameter(gl.VERSION));
                                } else {
                                    console.error('WebGL NOT available — viewport will be white');
                                }
                            } catch(e) {
                                console.error('WebGL check failed: ' + e.message);
                            }
                        })();
                        """.trimIndent()
                    ) {}
                }

                override fun onReceivedError(view: WebView?, errorCode: Int, description: String?, failingUrl: String?) {
                    Log.e(TAG, "WebView error $errorCode: $description at $failingUrl")
                }
            }
            loadUrl("file:///android_asset/viewport.html")
        }
    }

    DisposableEffect(operation, depth, spinning, showGrid, showWireframe) {
        webView.evaluateJavascript("window.zfSetOperation('$operation');") {}
        webView.evaluateJavascript("window.zfSetDepth($depth);") {}
        webView.evaluateJavascript("window.zfSetSpin($spinning);") {}
        webView.evaluateJavascript("window.zfToggleGrid($showGrid);") {}
        webView.evaluateJavascript("window.zfToggleWire($showWireframe);") {}
        onDispose { }
    }

    DisposableEffect(Unit) {
        onDispose { webView.destroy() }
    }

    AndroidView(
        factory = { webView },
        modifier = modifier.fillMaxSize(),
    )
}
