package com.patrick.youfy

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.drawable.BitmapDrawable
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import android.support.v4.media.MediaMetadataCompat
import android.support.v4.media.session.MediaSessionCompat
import android.support.v4.media.session.PlaybackStateCompat
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import androidx.media.app.NotificationCompat as MediaNotificationCompat
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.net.HttpURLConnection
import java.net.URL

class MediaPlaybackService : Service() {

    companion object {
        const val CHANNEL_ID = "youfy_media_channel"
        const val NOTIFICATION_ID = 1001

        const val ACTION_PLAY = "com.patrick.youfy.ACTION_PLAY"
        const val ACTION_PAUSE = "com.patrick.youfy.ACTION_PAUSE"
        const val ACTION_NEXT = "com.patrick.youfy.ACTION_NEXT"
        const val ACTION_PREVIOUS = "com.patrick.youfy.ACTION_PREVIOUS"
        const val ACTION_STOP = "com.patrick.youfy.ACTION_STOP"
        const val ACTION_UPDATE_STATE = "com.patrick.youfy.ACTION_UPDATE_STATE"

        const val EXTRA_TITLE = "extra_title"
        const val EXTRA_ARTIST = "extra_artist"
        const val EXTRA_ALBUM = "extra_album"
        const val EXTRA_ARTWORK_URL = "extra_artwork_url"
        const val EXTRA_IS_PLAYING = "extra_is_playing"
        const val EXTRA_STATE = "extra_state"
        const val EXTRA_DURATION = "extra_duration"
        const val EXTRA_POSITION = "extra_position"

        var isServiceRunning = false
            private set

        var controlListener: ((action: String, extra: Long) -> Unit)? = null

        fun updateMediaState(context: Context, state: MediaState) {
            val isInactive = state.state == "none" || (state.title.isBlank() && !state.playing)
            if (isInactive) {
                if (isServiceRunning) {
                    val stopIntent = Intent(context, MediaPlaybackService::class.java).apply {
                        action = ACTION_STOP
                    }
                    context.startService(stopIntent)
                }
                return
            }

            val intent = Intent(context, MediaPlaybackService::class.java).apply {
                action = ACTION_UPDATE_STATE
                putExtra(EXTRA_TITLE, state.title)
                putExtra(EXTRA_ARTIST, state.artist)
                putExtra(EXTRA_ALBUM, state.album)
                putExtra(EXTRA_ARTWORK_URL, state.cover)
                putExtra(EXTRA_IS_PLAYING, state.playing)
                putExtra(EXTRA_STATE, state.state)
                putExtra(EXTRA_DURATION, state.duration)
                putExtra(EXTRA_POSITION, state.position)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }

        fun updateMetadata(
            context: Context,
            title: String,
            artist: String,
            album: String,
            artworkUrl: String
        ) {
            if (title.isBlank() && !isServiceRunning) return
            updateMediaState(context, MediaState(title = title, artist = artist, album = album, cover = artworkUrl))
        }

        fun updatePlaybackState(context: Context, isPlaying: Boolean) {
            if (!isPlaying && !isServiceRunning) return
            updateMediaState(context, MediaState(playing = isPlaying, state = if (isPlaying) "playing" else "paused"))
        }
    }

    private lateinit var mediaSession: MediaSessionCompat
    private var wakeLock: PowerManager.WakeLock? = null

    private var currentMediaState = MediaState()
    private var cachedCoverUrl = ""
    private var cachedCoverBitmap: Bitmap? = null

    private var lastTitle = ""
    private var lastArtist = ""
    private var lastAlbum = ""
    private var lastCoverUrl = ""
    private var lastDuration = 0.0
    private var lastIsPlaying = false
    private var isForegroundStarted = false

    private val serviceScope = CoroutineScope(Dispatchers.Main + Job())

    override fun onCreate() {
        super.onCreate()
        isServiceRunning = true

        createNotificationChannel()

        mediaSession = MediaSessionCompat(this, "YoufyMediaSession").apply {
            setFlags(
                MediaSessionCompat.FLAG_HANDLES_MEDIA_BUTTONS or
                        MediaSessionCompat.FLAG_HANDLES_TRANSPORT_CONTROLS
            )
            setCallback(object : MediaSessionCompat.Callback() {
                override fun onPlay() {
                    handleMediaCommand("play")
                }

                override fun onPause() {
                    handleMediaCommand("pause")
                }

                override fun onSkipToNext() {
                    handleMediaCommand("next")
                }

                override fun onSkipToPrevious() {
                    handleMediaCommand("prev")
                }

                override fun onSeekTo(pos: Long) {
                    controlListener?.invoke("seekTo", pos)
                }
            })
            isActive = true
        }

        initWakeLock()
    }

    private fun initWakeLock() {
        if (wakeLock == null) {
            val powerManager = getSystemService(POWER_SERVICE) as PowerManager
            wakeLock = powerManager.newWakeLock(
                PowerManager.PARTIAL_WAKE_LOCK,
                "Youfy:MediaPlaybackWakeLock"
            ).apply {
                setReferenceCounted(false)
            }
        }
    }

    private fun handleMediaCommand(command: String) {
        val mappedCommand = when (command) {
            "nexttrack" -> "next"
            "previoustrack" -> "prev"
            else -> command
        }
        controlListener?.invoke(mappedCommand, 0L)
    }

    private fun acquireWakeLock() {
        try {
            if (wakeLock?.isHeld == false) {
                wakeLock?.acquire(10 * 60 * 1000L)
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    private fun releaseWakeLock() {
        try {
            if (wakeLock?.isHeld == true) {
                wakeLock?.release()
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        // Guarantee immediate startForeground call to prevent ForegroundServiceDidNotStartInTimeException
        if (!isForegroundStarted) {
            val initialNotification = buildNotification(
                currentMediaState,
                cachedCoverBitmap ?: getBitmapFromDrawable(R.drawable.ic_music_note)
            )
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(
                    NOTIFICATION_ID,
                    initialNotification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
                )
            } else {
                startForeground(NOTIFICATION_ID, initialNotification)
            }
            isForegroundStarted = true
        }

        intent?.let {
            when (it.action) {
                ACTION_PLAY -> handleMediaCommand("play")
                ACTION_PAUSE -> handleMediaCommand("pause")
                ACTION_NEXT -> handleMediaCommand("next")
                ACTION_PREVIOUS -> handleMediaCommand("prev")
                ACTION_STOP -> {
                    stopForegroundService()
                    return START_NOT_STICKY
                }
                else -> {
                    if (it.hasExtra(EXTRA_TITLE) || it.hasExtra(EXTRA_IS_PLAYING)) {
                        val title = it.getStringExtra(EXTRA_TITLE) ?: currentMediaState.title
                        val artist = it.getStringExtra(EXTRA_ARTIST) ?: currentMediaState.artist
                        val album = it.getStringExtra(EXTRA_ALBUM) ?: currentMediaState.album
                        val cover = it.getStringExtra(EXTRA_ARTWORK_URL) ?: currentMediaState.cover
                        val playing = if (it.hasExtra(EXTRA_IS_PLAYING)) it.getBooleanExtra(EXTRA_IS_PLAYING, false) else currentMediaState.playing
                        val stateStr = it.getStringExtra(EXTRA_STATE) ?: if (playing) "playing" else "paused"
                        val duration = it.getDoubleExtra(EXTRA_DURATION, currentMediaState.duration)
                        val position = it.getDoubleExtra(EXTRA_POSITION, currentMediaState.position)

                        currentMediaState = MediaState(
                            title = title,
                            artist = artist,
                            album = album,
                            cover = cover,
                            playing = playing,
                            state = stateStr,
                            duration = duration,
                            position = position
                        )

                        handleStateUpdate(currentMediaState)
                    }
                }
            }
        }

        return START_STICKY
    }

    private fun handleStateUpdate(mediaState: MediaState) {
        val isPlayingNow = mediaState.playing || mediaState.state == "playing"

        if (mediaState.state == "none") {
            releaseWakeLock()
            setPlaybackState(PlaybackStateCompat.STATE_NONE, mediaState.position, mediaState.duration)
            stopForegroundService()
            return
        }

        if (isPlayingNow) {
            acquireWakeLock()
            setPlaybackState(PlaybackStateCompat.STATE_PLAYING, mediaState.position, mediaState.duration)
        } else {
            releaseWakeLock()
            setPlaybackState(PlaybackStateCompat.STATE_PAUSED, mediaState.position, mediaState.duration)
        }

        val hasTrackChanged = mediaState.title != lastTitle ||
                mediaState.artist != lastArtist ||
                mediaState.album != lastAlbum ||
                mediaState.cover != lastCoverUrl ||
                mediaState.duration != lastDuration

        val hasPlayStateChanged = isPlayingNow != lastIsPlaying

        if (hasTrackChanged || hasPlayStateChanged) {
            lastTitle = mediaState.title
            lastArtist = mediaState.artist
            lastAlbum = mediaState.album
            lastDuration = mediaState.duration
            lastIsPlaying = isPlayingNow

            val coverChanged = mediaState.cover.isNotEmpty() && mediaState.cover != cachedCoverUrl

            // Synchronously update notification immediately with current/cached artwork
            updateNotificationAndSession(mediaState)

            if (coverChanged) {
                cachedCoverUrl = mediaState.cover
                lastCoverUrl = mediaState.cover
                loadArtworkBitmap(mediaState)
            }
        }
    }

    private fun setPlaybackState(state: Int, positionSec: Double, durationSec: Double) {
        val speed = if (state == PlaybackStateCompat.STATE_PLAYING) 1.0f else 0.0f
        val positionMs = (positionSec * 1000).toLong()

        val actions = PlaybackStateCompat.ACTION_PLAY or
                PlaybackStateCompat.ACTION_PAUSE or
                PlaybackStateCompat.ACTION_PLAY_PAUSE or
                PlaybackStateCompat.ACTION_SKIP_TO_NEXT or
                PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS or
                PlaybackStateCompat.ACTION_SEEK_TO

        val playbackState = PlaybackStateCompat.Builder()
            .setActions(actions)
            .setState(state, positionMs, speed)
            .build()

        mediaSession.setPlaybackState(playbackState)
    }

    private fun loadArtworkBitmap(mediaState: MediaState) {
        serviceScope.launch {
            val bitmap = withContext(Dispatchers.IO) {
                try {
                    val url = URL(mediaState.cover)
                    val connection = url.openConnection() as HttpURLConnection
                    connection.instanceFollowRedirects = true
                    connection.connectTimeout = 5000
                    connection.readTimeout = 5000
                    connection.setRequestProperty("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)")
                    connection.connect()
                    if (connection.responseCode == HttpURLConnection.HTTP_OK) {
                        connection.inputStream.use {
                            BitmapFactory.decodeStream(it)
                        }
                    } else {
                        null
                    }
                } catch (e: Exception) {
                    null
                }
            }
            if (bitmap != null) {
                cachedCoverBitmap = bitmap
                updateNotificationAndSession(mediaState)
            }
        }
    }

    private fun getBitmapFromDrawable(resId: Int): Bitmap {
        val drawable = ContextCompat.getDrawable(this, resId)
        if (drawable is BitmapDrawable && drawable.bitmap != null) {
            return drawable.bitmap
        }
        val width = if (drawable != null && drawable.intrinsicWidth > 0) drawable.intrinsicWidth else 256
        val height = if (drawable != null && drawable.intrinsicHeight > 0) drawable.intrinsicHeight else 256
        val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        drawable?.setBounds(0, 0, canvas.width, canvas.height)
        drawable?.draw(canvas)
        return bitmap
    }

    private fun updateNotificationAndSession(mediaState: MediaState) {
        val bitmap = cachedCoverBitmap ?: getBitmapFromDrawable(R.drawable.ic_music_note)
        val durationMs = (mediaState.duration * 1000).toLong()

        val title = mediaState.title.ifEmpty { "Youfy Music" }
        val artist = mediaState.artist.ifEmpty { "Playing..." }

        val metadataBuilder = MediaMetadataCompat.Builder()
            .putString(MediaMetadataCompat.METADATA_KEY_TITLE, title)
            .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, artist)
            .putString(MediaMetadataCompat.METADATA_KEY_ALBUM, mediaState.album)
            .putLong(MediaMetadataCompat.METADATA_KEY_DURATION, durationMs)
            .putBitmap(MediaMetadataCompat.METADATA_KEY_ALBUM_ART, bitmap)
            .putBitmap(MediaMetadataCompat.METADATA_KEY_DISPLAY_ICON, bitmap)

        mediaSession.setMetadata(metadataBuilder.build())

        val notification = buildNotification(mediaState, bitmap)

        if (!isForegroundStarted) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(
                    NOTIFICATION_ID,
                    notification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
                )
            } else {
                startForeground(NOTIFICATION_ID, notification)
            }
            isForegroundStarted = true
        } else {
            val notificationManager = getSystemService(NOTIFICATION_SERVICE) as NotificationManager
            notificationManager.notify(NOTIFICATION_ID, notification)
        }
    }

    private fun buildNotification(mediaState: MediaState, artwork: Bitmap): Notification {
        val openIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val pendingOpenIntent = PendingIntent.getActivity(
            this,
            0,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val prevPendingIntent = PendingIntent.getService(
            this,
            1,
            Intent(this, MediaPlaybackService::class.java).apply { action = ACTION_PREVIOUS },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val isPlayingNow = mediaState.playing || mediaState.state == "playing"
        val playPauseAction = if (isPlayingNow) ACTION_PAUSE else ACTION_PLAY
        val playPauseIcon = if (isPlayingNow) R.drawable.ic_pause else R.drawable.ic_play
        val playPauseTitle = if (isPlayingNow) "Pause" else "Play"

        val playPausePendingIntent = PendingIntent.getService(
            this,
            2,
            Intent(this, MediaPlaybackService::class.java).apply { action = playPauseAction },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val nextPendingIntent = PendingIntent.getService(
            this,
            3,
            Intent(this, MediaPlaybackService::class.java).apply { action = ACTION_NEXT },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val title = mediaState.title.ifEmpty { "Youfy Music" }
        val artist = mediaState.artist.ifEmpty { "Playing..." }

        val builder = NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle(title)
            .setContentText(artist)
            .setSubText(mediaState.album.ifEmpty { null })
            .setSmallIcon(R.drawable.ic_music_note)
            .setLargeIcon(artwork)
            .setContentIntent(pendingOpenIntent)
            .setDeleteIntent(
                PendingIntent.getService(
                    this,
                    4,
                    Intent(this, MediaPlaybackService::class.java).apply { action = ACTION_STOP },
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
            )
            .setOngoing(true)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .addAction(NotificationCompat.Action(R.drawable.ic_skip_previous, "Previous", prevPendingIntent))
            .addAction(NotificationCompat.Action(playPauseIcon, playPauseTitle, playPausePendingIntent))
            .addAction(NotificationCompat.Action(R.drawable.ic_skip_next, "Next", nextPendingIntent))
            .setStyle(
                MediaNotificationCompat.MediaStyle()
                    .setMediaSession(mediaSession.sessionToken)
                    .setShowActionsInCompactView(0, 1, 2)
            )

        return builder.build()
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Youfy Media Playback",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Controls background music playback for Youfy"
                setSound(null, null)
                enableVibration(false)
            }
            val manager = getSystemService(NOTIFICATION_SERVICE) as NotificationManager
            manager.createNotificationChannel(channel)
        }
    }

    private fun stopForegroundService() {
        releaseWakeLock()
        isForegroundStarted = false
        isServiceRunning = false
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE)
        } else {
            @Suppress("DEPRECATION")
            stopForeground(true)
        }
        stopSelf()
    }

    override fun onDestroy() {
        releaseWakeLock()
        isForegroundStarted = false
        isServiceRunning = false
        mediaSession.isActive = false
        mediaSession.release()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? {
        return null
    }
}
