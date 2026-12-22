package com.patrick.youfy

import android.content.Context
import android.webkit.JavascriptInterface

class WebAppInterface(private val context: Context) {

    @JavascriptInterface
    fun onMediaState(json: String) {
        val mediaState = MediaState.parseJson(json)
        MediaPlaybackService.updateMediaState(context, mediaState)
    }

    @JavascriptInterface
    fun postMetadata(title: String?, artist: String?, album: String?, artworkUrl: String?) {
        MediaPlaybackService.updateMetadata(
            context = context,
            title = title ?: "",
            artist = artist ?: "",
            album = album ?: "",
            artworkUrl = artworkUrl ?: ""
        )
    }

    @JavascriptInterface
    fun postPlaybackState(isPlaying: Boolean) {
        MediaPlaybackService.updatePlaybackState(context, isPlaying)
    }
}
