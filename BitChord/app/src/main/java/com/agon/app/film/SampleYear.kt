package com.agon.app.film

import com.agon.app.replay.data.SAMPLE_REPLAY
import com.music.bitchord.data.model.Song
import com.music.bitchord.data.stats.RankedEntry
import com.music.bitchord.data.stats.RankedSong
import com.music.bitchord.data.stats.ReplayMonthTop
import com.music.bitchord.data.stats.ReplayPeriod
import com.music.bitchord.data.stats.ReplaySummary
import com.music.bitchord.data.stats.ReplayYearData
import com.music.bitchord.ui.replay.year.ReplayYear
import com.music.bitchord.ui.replay.year.YearSlide
import java.time.LocalDate
import java.time.YearMonth
import java.util.Collections
import kotlin.math.roundToLong

object SampleYear {
    private const val MINUTE = 60_000L
    private val sample by lazy {
        val s = SAMPLE_REPLAY
        val total = 48_213 * MINUTE
        val songs = s.songs.map {
            // Deliberately not a YouTube ID, URI or stream. No duration/lyrics lookup.
            RankedSong(Song("sample:2026:${it.cover}", it.title, it.artist, thumbnailUrl = null),
                it.plays * 210_000L, it.plays)
        }
        val artists = s.artists.map { a -> RankedEntry(a.name, null, null, null, a.minutes * MINUTE,
            songs.filter { it.song.artist == a.name }.sumOf { it.plays }) }
        val genres = s.genres.map { RankedEntry(it.name, null, null, null, total * it.pct / 100, 0) }
        val featured = LocalDate.of(2026, 8, 14)
        val others = (0..52).map { LocalDate.of(2026, 1, 1).plusDays(it.toLong() * 6L) }
        val remainder = 48_213L - 612L
        val days = sortedMapOf(featured.toString() to 612 * MINUTE)
        others.forEachIndexed { i, date ->
            days[date.toString()] = (remainder / 53 + if (i < remainder % 53) 1L else 0L) * MINUTE
        }
        // 48,213 / 54 > 612: the specified editorial highlight is NOT max(dayMs).
        check(days.size == 54 && days.values.all { it > 0L } && days.values.sum() == total)
        val summary = ReplaySummary(ReplayPeriod.THIS_YEAR, "2026", total, songs.sumOf { it.plays },
            songs, artists, emptyList(), genres, s.hourHistogram.map { ((it-3) / 25.0 * 1000).roundToLong() },
            featured.toString(), 612 * MINUTE, 1284, artists.size, 356, "2026-01")
        ReplayYear(ReplayYearData(2026, summary, days,
            (1..12).map { ReplayMonthTop(YearMonth.of(2026, it), songs[(it-1) % songs.size]) },
            songs.first().song)).also { year ->
            // Pinned ReplayYear builds this private instance's list with entries.filter().
            // Reorder the two eligible artist slots before publishing, without editing its model.
            if (FilmFlags.useFilmCards) {
                val list = year.slides as MutableList<YearSlide>
                Collections.swap(list, list.indexOf(YearSlide.TOP_ARTISTS), list.indexOf(YearSlide.ARTIST_REVEAL))
                check(list == FilmChapterMap.windows.keys.toList())
            }
        }
    }
    fun replayYear(): ReplayYear = sample
}
