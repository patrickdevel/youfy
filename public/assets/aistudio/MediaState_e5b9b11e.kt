package com.patrick.youfy

import org.json.JSONObject

data class MediaState(
    val id: String = "",
    val title: String = "",
    val artist: String = "",
    val album: String = "",
    val cover: String = "",
    val playing: Boolean = false,
    val state: String = "none",
    val duration: Double = 0.0,
    val position: Double = 0.0,
    val hasNext: Boolean = false,
    val hasPrev: Boolean = false
) {
    companion object {
        fun parseJson(jsonStr: String): MediaState {
            return try {
                val json = JSONObject(jsonStr)
                MediaState(
                    id = json.optString("id", ""),
                    title = json.optString("title", ""),
                    artist = json.optString("artist", ""),
                    album = json.optString("album", ""),
                    cover = json.optString("cover", ""),
                    playing = json.optBoolean("playing", false),
                    state = json.optString("state", "none"),
                    duration = json.optDouble("duration", 0.0),
                    position = json.optDouble("position", 0.0),
                    hasNext = json.optBoolean("hasNext", false),
                    hasPrev = json.optBoolean("hasPrev", false)
                )
            } catch (e: Exception) {
                MediaState()
            }
        }
    }
}
