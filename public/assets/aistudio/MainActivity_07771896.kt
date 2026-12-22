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

                // DOM Fallback Polling if YoufyAndroid.onMediaState is not called by the page directly
                setInterval(function() {
                    try {
                        var bridge = window.YoufyAndroid || window.AndroidMedia;
                        if (!bridge || !bridge.onMediaState) return;

                        var titleEl = document.querySelector('#nowTitle') || document.querySelector('.song-title');
                        var artistEl = document.querySelector('#nowArtist') || document.querySelector('.song-artist');
                        var coverEl = document.querySelector('#nowCover') || document.querySelector('.song-cover');
                        var nowEl = document.querySelector('#now');
                        var mediaEl = document.querySelector('video, audio');

                        var title = titleEl ? (titleEl.innerText || titleEl.textContent || '').trim() : '';
                        var artist = artistEl ? (artistEl.innerText || artistEl.textContent || '').trim() : '';
                        var cover = coverEl ? (coverEl.src || '') : '';

                        if (!title && !artist) return;

                        var isPlaying = false;
                        var isPaused = false;

                        if (nowEl) {
                            isPaused = nowEl.classList.contains('paused');
                            isPlaying = !isPaused;
                        } else if (mediaEl) {
                            isPlaying = !mediaEl.paused && !mediaEl.ended;
                            isPaused = mediaEl.paused;
                        }

                        var duration = mediaEl ? (mediaEl.duration || 0) : 0;
                        var position = mediaEl ? (mediaEl.currentTime || 0) : 0;

                        var stateObj = {
                            id: title,
                            title: title,
                            artist: artist,
                            album: '',
                            cover: cover,
                            playing: isPlaying,
                            state: isPlaying ? 'playing' : (isPaused ? 'paused' : 'none'),
                            duration: duration,
                            position: position,
                            hasNext: true,
                            hasPrev: true
                        };
                        bridge.onMediaState(JSON.stringify(stateObj));
                    } catch(e) {}
                }, 1000);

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
        webViewInstance?.destroy()
        webViewInstance = null
        super.onDestroy()
    }
}
