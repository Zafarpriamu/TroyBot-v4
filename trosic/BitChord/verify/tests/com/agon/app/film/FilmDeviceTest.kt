package com.agon.app.film

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Rect
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.PixelCopy
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.key
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInWindow
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.agon.app.replay.data.SAMPLE_REPLAY
import com.music.bitchord.MainActivity
import com.music.bitchord.ui.replay.year.HapticBeats
import com.music.bitchord.ui.replay.year.LocalSlideClock
import com.music.bitchord.ui.replay.year.SlideClock
import com.music.bitchord.ui.replay.year.YearSlide
import java.io.File
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import kotlin.math.roundToInt

@RunWith(AndroidJUnit4::class)
class FilmDeviceTest {
    @Test fun sampleContract() {
        val yr = SampleYear.replayYear()
        val d = yr.data
        assertEquals(2026, yr.year)
        assertEquals(12, yr.slides.size)
        assertEquals(FilmChapterMap.windows.keys.toList(), yr.slides)
        assertFalse(YearSlide.ALBUMS in yr.slides)
        assertEquals((0..12).toList(), FilmChapterMap.windows.values.flatMap { (it.firstChapter..it.lastChapter).toList() })
        assertEquals(54, d.dayMs.size)
        assertTrue(d.dayMs.values.all { it > 0 })
        assertEquals(48213L * 60000, d.dayMs.values.sum())
        assertEquals(612L * 60000, d.dayMs["2026-08-14"])
        assertEquals("Glass Hours", d.busiestDaySong?.title)
        assertEquals(23, d.summary.peakHour)
        assertEquals(1284, d.summary.distinctSongs)
        assertEquals(356, d.summary.distinctAlbums)
        assertTrue(d.summary.albums.isEmpty())
        assertEquals(12, d.monthTops.size)
        assertEquals("Low Orbit", SAMPLE_REPLAY.topAlbum)
        assertEquals(listOf(212,188,171,154,139), d.summary.songs.map { it.plays })
        assertTrue(d.summary.songs.all { it.ms == 210000L * it.plays && it.song.thumbnailUrl == null })
    }

    /** Exact elapsed-time composition, no player controls or independently running clocks. */
    @Test fun captureChapterHeroes() {
        val ins = InstrumentationRegistry.getInstrumentation()
        val ctx = ins.targetContext
        val activity = ins.startActivitySync(Intent(ctx, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) as MainActivity
        runBlocking { FilmArt.load(ctx).await() }
        var chapter by mutableIntStateOf(0)
        var rect = Rect()
        val out = File(ctx.filesDir, "verify/film").apply { mkdirs() }
        ins.runOnMainSync { activity.setContent {
            Box(Modifier.fillMaxSize().background(Color.Black), contentAlignment = Alignment.Center) {
                val i = chapter
                val entry = FilmChapterMap.windows.entries.first { i in it.value.firstChapter..it.value.lastChapter }
                val win = entry.value
                val elapsed = (SAMPLE_REPLAY.chapters[i].hero - win.start) / (win.end - win.start) * FilmChapterMap.duration(entry.key)
                key(i) { CompositionLocalProvider(LocalSlideClock provides SlideClock({ elapsed }, false, HapticBeats())) {
                    FilmSlideContent(entry.key, Modifier.fillMaxWidth().aspectRatio(9f/16f).onGloballyPositioned {
                        val p = it.positionInWindow(); rect = Rect(p.x.roundToInt(),p.y.roundToInt(),p.x.roundToInt()+it.size.width,p.y.roundToInt()+it.size.height)
                    })
                } }
            }
        } }
        for (i in 0..12) {
            ins.runOnMainSync { chapter = i }; ins.waitForIdleSync(); SystemClock.sleep(500)
            val done = CountDownLatch(1); var code = -1
            val r = Rect(rect); assertTrue(r.width()>0 && r.height()>0)
            val bmp = Bitmap.createBitmap(r.width(), r.height(), Bitmap.Config.ARGB_8888)
            ins.runOnMainSync { PixelCopy.request(activity.window, r, bmp, { code = it; done.countDown() }, Handler(Looper.getMainLooper())) }
            assertTrue(done.await(30,TimeUnit.SECONDS)); assertEquals(PixelCopy.SUCCESS, code)
            File(out,"hero-%02d.png".format(i)).outputStream().use { bmp.compress(Bitmap.CompressFormat.PNG,100,it) }; bmp.recycle()
        }
        ins.runOnMainSync { activity.finish() }
    }
}
