package com.agon.app.film

import android.content.Context
import android.os.SystemClock
import android.util.Log
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import com.agon.app.replay.data.SAMPLE_REPLAY
import com.agon.app.replay.engine.Art
import com.agon.app.replay.engine.Film
import com.music.bitchord.ui.haptics.Haptic
import com.music.bitchord.ui.replay.year.LocalSlideClock
import com.music.bitchord.ui.replay.year.YearSlide
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Deferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.async

/** A single application-scoped load. Capturing a sheet never decodes a second copy. */
object FilmArt {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var task: Deferred<Art>? = null
    @Synchronized fun load(context: Context): Deferred<Art> {
        val app = context.applicationContext
        return task ?: scope.async { Art.load(app) }.also { task = it }
    }
}

@Composable
fun FilmSlideContent(slide: YearSlide, modifier: Modifier = Modifier) {
    val clock = LocalSlideClock.current
    val context = LocalContext.current
    val art by produceState<Art?>(null) { value = FilmArt.load(context).await() }
    val window = FilmChapterMap.windows[slide] ?: return
    val pageMs = FilmChapterMap.duration(slide)
    val isStill = clock.beats == null || clock.reduceMotion
    if (clock.beats != null) clock.beat(slide.revealAtMs, Haptic.Slam)
    LaunchedEffect(slide, clock) {
        if (clock.beats != null) Log.i("ReplayFilm", "enter uptimeMs=${SystemClock.uptimeMillis()} card=$slide chapters=${window.firstChapter}..${window.lastChapter} pageMs=$pageMs")
    }
    Canvas(modifier.background(Color.Black).semantics {
        contentDescription = (window.firstChapter..window.lastChapter).joinToString(" ") { SAMPLE_REPLAY.chapters[it].description }
    }) {
        val elapsed = clock.elapsed()
        val time = if (isStill) window.hero else window.at(elapsed, pageMs)
        art?.let { Film.paint(drawContext.canvas.nativeCanvas, it, time, still = isStill, pxW = size.width, pxH = size.height) }
    }
}
