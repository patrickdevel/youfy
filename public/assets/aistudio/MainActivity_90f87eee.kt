package com.patrick.youfy

import android.Manifest
import android.annotation.SuppressLint
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.os.Build
import android.os.Bundle
import android.view.ViewGroup
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Scaffold
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import com.patrick.youfy.ui.theme.YoufyTheme

class MainActivity : ComponentActivity() {

    private var webViewInstance: WebView? = null

    companion object {
        const val TARGET_URL = "https://youfymusic.vercel.app"

        val JS_INJECTION_SCRIPT = """
            (function() {
                if (window.__youfyBridgeInjected) return;
                window.__youfyBridgeInjected = true;

                window.__youfyActionHandlers = window.__youfyActionHandlers || {};

                if ('mediaSession' in navigator) {
                    var origSetActionHandler = navigator.mediaSession.setActionHandler;
                    navigator.mediaSession.setActionHandler = function(action, handler) {
                        window.__youfyActionHandlers[action] = handler;
                        try {
                            if (origSetActionHandler) {
                                origSetActionHandler.call(navigator.mediaSession, action, handler);
                            }
                        } catch(e) {}
                    };

                    try {
                        Object.defineProperty(navigator.mediaSession, 'metadata', {
                            get: function() {
                                return this._metadata;
                            },
                            set: function(val) {
                                this._metadata = val;
                                if (val && (window.YoufyAndroid || window.AndroidMedia)) {
                                    var title = val.title || '';
                                    var artist = val.artist || '';
                                    var album = val.album || '';
                                    var artworkUrl = '';
                                    if (val.artwork && val.artwork.length > 0) {
                                        artworkUrl = val.artwork[val.artwork.length - 1].src || '';
                                    }
                                    var bridge = window.YoufyAndroid || window.AndroidMedia;
                                    if (bridge.postMetadata) {
                                        bridge.postMetadata(title, artist, album, artworkUrl);
                                    }
                                }
                            }
                        });

                        Object.defineProperty(navigator.mediaSession, 'playbackState', {
                            get: function() {
                                return this._playbackState || 'none';
                            },
                            set: function(val) {
                                this._playbackState = val;
                                var bridge = window.YoufyAndroid || window.AndroidMedia;
                                if (bridge && bridge.postPlaybackState) {
                                    bridge.postPlaybackState(val === 'playing');
                                }
                            }
                        });
                    } catch(e) {}
                }

                document.addEventListener('play', function(e) {
                    var bridge = window.YoufyAndroid || window.AndroidMedia;
                    if (bridge && bridge.postPlaybackState) {
                        bridge.postPlaybackState(true);
                    }
                }, true);

                document.addEventListener('pause', function(e) {
                    var bridge = window.YoufyAndroid || window.AndroidMedia;
                    if (bridge && bridge.postPlaybackState) {
                        bridge.postPlaybackState(false);
                    }
                }, true);

                window.onAndroidMediaCommand = function(action) {
                    var handlerName = action;
                    if (action === 'next') handlerName = 'nexttrack';
                    if (action === 'previous' || action === 'prev') handlerName = 'previoustrack';

                    if (window.youfyControl) {
                        if (action === 'play' && window.youfyControl.play) { window.youfyControl.play(); return; }
                        if (action === 'pause' && window.youfyControl.pause) { window.youfyControl.pause(); return; }
                        if ((action === 'next' || action === 'nexttrack') && window.youfyControl.next) { window.youfyControl.next(); return; }
                        if ((action === 'prev' || action === 'previous' || action === 'previoustrack') && window.youfyControl.prev) { window.youfyControl.prev(); return; }
                    }

                    if (window.__youfyActionHandlers[handlerName]) {
                        try {
                            window.__youfyActionHandlers[handlerName]();
                            return;
                        } catch(e) {}
                    }

                    var mediaElems = document.querySelectorAll('video, audio');
                    mediaElems.forEach(function(m) {
                        if (action === 'play') {
                            m.play().catch(function(){});
                        } else if (action === 'pause') {
                            m.pause();
                        }
                    });
                };
            })();
        """.trimIndent()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        requestNotificationPermission()

        MediaPlaybackService.controlListener = { action, extra ->
            runOnUiThread {
                val script = when (action) {
                    "play" -> "if (window.youfyControl && window.youfyControl.play) { window.youfyControl.play(); } else if (window.onAndroidMediaCommand) { window.onAndroidMediaCommand('play'); }"
                    "pause" -> "if (window.youfyControl && window.youfyControl.pause) { window.youfyControl.pause(); } else if (window.onAndroidMediaCommand) { window.onAndroidMediaCommand('pause'); }"
                    "next" -> "if (window.youfyControl && window.youfyControl.next) { window.youfyControl.next(); } else if (window.onAndroidMediaCommand) { window.onAndroidMediaCommand('next'); }"
                    "prev" -> "if (window.youfyControl && window.youfyControl.prev) { window.youfyControl.prev(); } else if (window.onAndroidMediaCommand) { window.onAndroidMediaCommand('prev'); }"
                    "seekTo" -> "if (window.youfyControl && window.youfyControl.seekTo) { window.youfyControl.seekTo(${extra / 1000.0}); }"
                    else -> ""
                }
                if (script.isNotEmpty()) {
                    webViewInstance?.evaluateJavascript(script, null)
                }
            }
        }

        MediaPlaybackService.commandListener = { command ->
            runOnUiThread {
                webViewInstance?.evaluateJavascript("window.onAndroidMediaCommand('$command');", null)
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webViewInstance?.canGoBack() == true) {
                    webViewInstance?.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })

        setContent {
            YoufyTheme {
                Scaffold(modifier = Modifier.fillMaxSize()) { innerPadding ->
                    AndroidView(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(innerPadding),
                        factory = { context ->
                            BackgroundWebView(context).apply {
                                layoutParams = ViewGroup.LayoutParams(
                                    ViewGroup.LayoutParams.MATCH_PARENT,
                                    ViewGroup.LayoutParams.MATCH_PARENT
                                )
                                configureSettings(this)

                                val bridge = WebAppInterface(context)
                                addJavascriptInterface(bridge, "YoufyAndroid")
                                addJavascriptInterface(bridge, "AndroidMedia")

                                webViewClient = object : WebViewClient() {
                                    override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                                        super.onPageStarted(view, url, favicon)
                                        view?.evaluateJavascript(JS_INJECTION_SCRIPT, null)
                                    }

                                    override fun onPageFinished(view: WebView?, url: String?) {
                                        super.onPageFinished(view, url)
                                        view?.evaluateJavascript(JS_INJECTION_SCRIPT, null)
                                    }
                                }

                                webChromeClient = WebChromeClient()

                                loadUrl(TARGET_URL)
                                webViewInstance = this
                            }
                        },
                        update = { webView ->
                            webViewInstance = webView
                        }
                    )
                }
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureSettings(webView: WebView) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            webView.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false)
        }

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = true
            allowContentAccess = true
            mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
            setSupportMultipleWindows(false)
            javaScriptCanOpenWindowsAutomatically = true

            val defaultUA = userAgentString
            val customUA = defaultUA
                .replace("; wv", "")
                .replace(" wv", "")
                .replace(";wv", "")
                .replace("Version/4.0 ", "")
                .replace("Version/4.0", "")
            userAgentString = customUA
        }
    }

    private fun requestNotificationPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED
            ) {
                requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 101)
            }
        }
    }

    override fun onDestroy() {
        MediaPlaybackService.controlListener = null
        MediaPlaybackService.commandListener = null
        webViewInstance?.destroy()
        webViewInstance = null
        super.onDestroy()
    }
}
