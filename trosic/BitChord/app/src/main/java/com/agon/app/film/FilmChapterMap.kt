package com.agon.app.film

import com.agon.app.replay.data.SAMPLE_REPLAY
import com.music.bitchord.ui.replay.year.YearSlide

/** The film owns all cut points and heroes, including the internal record reveal. */
data class FilmWindow(val firstChapter: Int, val lastChapter: Int = firstChapter) {
    val start = SAMPLE_REPLAY.chapters[firstChapter].t
    val end = SAMPLE_REPLAY.chapters.getOrNull(lastChapter + 1)?.t ?: SAMPLE_REPLAY.duration
    val hero = SAMPLE_REPLAY.chapters[lastChapter].hero
    fun at(elapsedMs: Float, pageMs: Float): Float =
        (start + (end - start) * (elapsedMs / pageMs).coerceIn(0f, 1f))
            .coerceIn(start, java.lang.Math.nextDown(end))
}

object FilmChapterMap {
    val windows = linkedMapOf(
        YearSlide.OPENER to FilmWindow(0), YearSlide.MINUTES to FilmWindow(1),
        YearSlide.BUSIEST_DAY to FilmWindow(2), YearSlide.CLOCK to FilmWindow(3),
        YearSlide.GENRES to FilmWindow(4), YearSlide.TOP_ARTISTS to FilmWindow(5),
        YearSlide.ARTIST_REVEAL to FilmWindow(6), YearSlide.SONG_REVEAL to FilmWindow(7, 8),
        YearSlide.TOP_SONGS to FilmWindow(9), YearSlide.MONTHS to FilmWindow(10),
        YearSlide.DISCOVERY to FilmWindow(11), YearSlide.SUMMARY to FilmWindow(12),
    )
    const val normalMs = 15_000f // BitChord 7709344 PAGE_MS.
    const val songMs = 10_800f
    fun duration(slide: YearSlide, defaultMs: Float = normalMs): Float =
        if (FilmFlags.useFilmCards && slide == YearSlide.SONG_REVEAL) songMs else defaultMs
}
