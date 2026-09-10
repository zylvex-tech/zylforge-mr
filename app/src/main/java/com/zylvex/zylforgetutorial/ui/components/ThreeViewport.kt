package com.zylvex.zylforgetutorial.ui.components

import android.graphics.Bitmap
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.viewinterop.AndroidView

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
 */
@Composable
fun ThreeViewport(
    operation: String,
    depth: Float,
    spinning: Boolean,
    modifier: Modifier = Modifier,
) {
    val context = LocalContext.current
    val webView = remember {
        WebView(context).apply {
            settings.javaScriptEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            settings.domStorageEnabled = false
            webViewClient = object : WebViewClient() {
                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    view?.evaluateJavascript("window.zfSetOperation('$operation');") {}
                    view?.evaluateJavascript("window.zfSetDepth($depth);") {}
                    view?.evaluateJavascript("window.zfSetSpin($spinning);") {}
                }
            }
            loadUrl("file:///android_asset/viewport.html")
        }
    }

    DisposableEffect(operation, depth, spinning) {
        webView.evaluateJavascript("window.zfSetOperation('$operation');") {}
        webView.evaluateJavascript("window.zfSetDepth($depth);") {}
        webView.evaluateJavascript("window.zfSetSpin($spinning);") {}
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
