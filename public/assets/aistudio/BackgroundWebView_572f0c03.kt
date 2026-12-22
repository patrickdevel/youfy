package com.patrick.youfy

import android.content.Context
import android.util.AttributeSet
import android.view.View
import android.webkit.WebView

class BackgroundWebView @JvmOverloads constructor(
    context: Context,
    attrs: AttributeSet? = null
) : WebView(context, attrs) {

    override fun onWindowVisibilityChanged(visibility: Int) {
        // Prevent Chromium and YouTube IFrame from receiving View.GONE and triggering visibilitychange / pause
        super.onWindowVisibilityChanged(VISIBLE)
    }
}
