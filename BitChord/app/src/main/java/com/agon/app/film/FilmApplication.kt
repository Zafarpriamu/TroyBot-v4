package com.agon.app.film

import android.app.Application
import com.music.bitchord.ui.player.AndroidPlayerHost
import com.music.bitchord.ui.player.PlayerPlatform
import com.music.bitchord.ui.AndroidAppUiHost
import com.music.bitchord.ui.AppUi

/** Used only by the explicit, network-denied sample APK build profile. */
class FilmApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        // Backdrop and haptic settings, without starting accounts, history or LAN discovery.
        PlayerPlatform.install(AndroidPlayerHost(this))
        AppUi.install(AndroidAppUiHost)
    }
}
