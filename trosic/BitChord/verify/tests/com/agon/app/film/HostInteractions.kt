package com.agon.app.film

import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Rect
import android.os.SystemClock
import android.view.InputDevice
import android.view.MotionEvent
import android.view.accessibility.AccessibilityNodeInfo
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.agon.app.replay.data.SAMPLE_REPLAY
import com.music.bitchord.MainActivity
import com.music.bitchord.R
import java.io.File
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith

/** Uses the unmodified host, not a replacement test UI. Evidence is under files/verify/device. */
@RunWith(AndroidJUnit4::class)
class HostInteractions {
    private val inst = InstrumentationRegistry.getInstrumentation()
    private val ctx get() = inst.targetContext
    private val ui get() = inst.uiAutomation
    private val out get() = File(ctx.filesDir,"verify/device").apply { mkdirs() }
    private fun log(text:String) { File(out,"interactions.txt").appendText("${SystemClock.uptimeMillis()} $text\n") }
    private fun find(n:AccessibilityNodeInfo?, value:String): AccessibilityNodeInfo? {
        if (n==null) return null
        if (n.contentDescription?.toString()==value || n.text?.toString()==value) return n
        for(i in 0 until n.childCount) find(n.getChild(i),value)?.let { return it }
        return null
    }
    private fun waitNode(value:String, limit:Long=30000):AccessibilityNodeInfo {
        val until=SystemClock.uptimeMillis()+limit
        while(SystemClock.uptimeMillis()<until){find(ui.rootInActiveWindow,value)?.let { return it };SystemClock.sleep(100)}
        error("Node did not appear: $value")
    }
    private fun description(i:Int)=if(i==7) SAMPLE_REPLAY.chapters[7].description+" "+SAMPLE_REPLAY.chapters[8].description else SAMPLE_REPLAY.chapters[i].description
    private fun stage(ch:Int):Rect { val r=Rect();waitNode(description(ch)).getBoundsInScreen(r);return r }
    private fun send(down:Long, kind:Int,x:Float,y:Float) {
        val e=MotionEvent.obtain(down,SystemClock.uptimeMillis(),kind,x,y,0);e.source=InputDevice.SOURCE_TOUCHSCREEN
        check(ui.injectInputEvent(e,true));e.recycle()
    }
    private fun tap(x:Float,y:Float){val t=SystemClock.uptimeMillis();send(t,MotionEvent.ACTION_DOWN,x,y);SystemClock.sleep(45);send(t,MotionEvent.ACTION_UP,x,y)}
    private fun tapAt(r:Rect,pos:Float){tap(r.left+r.width()*pos,r.exactCenterY())}
    private fun activate(text:String){val r=Rect();waitNode(text).getBoundsInScreen(r);tap(r.exactCenterX(),r.exactCenterY())}
    private fun shot(name:String):Bitmap { val b=ui.takeScreenshot();File(out,"$name.png").outputStream().use {b.compress(Bitmap.CompressFormat.PNG,100,it)};return b }
    private fun launch():MainActivity=inst.startActivitySync(Intent(ctx,MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) as MainActivity
    @Test fun storyControls() {
        File(out,"interactions.txt").writeText("")
        assertEquals(PackageManager.PERMISSION_DENIED,ctx.checkSelfPermission("android.permission.INTERNET"))
        val a=launch(); val r=stage(0);log("opener cardRect=$r")
        shot("01-opener").recycle()
        tapAt(r,.8f);stage(1);log("80% tap -> minutes")
        SystemClock.sleep(500);val down=SystemClock.uptimeMillis();send(down,MotionEvent.ACTION_DOWN,r.exactCenterX(),r.exactCenterY());SystemClock.sleep(400)
        val before=shot("02-hold-start");SystemClock.sleep(2000);val after=shot("03-hold-after-2s")
        val p=Bitmap.createBitmap(before,r.left,r.top,r.width(),r.height());val q=Bitmap.createBitmap(after,r.left,r.top,r.width(),r.height());val same=p.sameAs(q)
        log("2s hold: exact cropped pixels including progress equal=$same");p.recycle();q.recycle();before.recycle();after.recycle()
        send(down,MotionEvent.ACTION_UP,r.exactCenterX(),r.exactCenterY()); assertTrue("Hold must freeze the whole card",same)
        tapAt(r,.2f);stage(0);log("20% tap -> opener")
        var t=SystemClock.uptimeMillis();val x=r.left+r.width()*.75f;val y=r.exactCenterY();send(t,MotionEvent.ACTION_DOWN,x,y)
        for(i in 1..6){SystemClock.sleep(25);send(t,MotionEvent.ACTION_MOVE,x-i*45,y)};send(t,MotionEvent.ACTION_UP,x-270,y);stage(1);log("270px left swipe -> minutes")
        val prefs=ctx.getSharedPreferences("replay_year",0);val prior=prefs.getBoolean("muted",false)
        activate(ctx.getString(if(prior) R.string.replay_year_unmute else R.string.replay_year_mute));SystemClock.sleep(250)
        assertNotEquals(prior,prefs.getBoolean("muted",false));log("mute changed")
        activate(ctx.getString(R.string.close_replay));SystemClock.sleep(350);assertTrue(a.isFinishing||a.isDestroyed)
        val reopened=launch();val rr=stage(0);waitNode(ctx.getString(if(prior) R.string.replay_year_mute else R.string.replay_year_unmute));log("close/relaunch preserved mute")
        for(i in 1..6){tapAt(rr,.8f);stage(i);SystemClock.sleep(460);log("step to film chapter $i")}
        activate(ctx.getString(R.string.share_my_replay));waitNode(ctx.getString(R.string.replay_share_card_description));SystemClock.sleep(1800);shot("04-card-seven-sheet").recycle();log("BitChord year share sheet opened on card 7")
        activate(ctx.getString(R.string.save));waitNode(ctx.getString(R.string.saved));log("gallery PNG saved")
        inst.sendKeyDownUpSync(android.view.KeyEvent.KEYCODE_BACK);stage(6)
        inst.runOnMainSync {reopened.requestedOrientation=android.content.pm.ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE};SystemClock.sleep(1600)
        val landscape=stage(6);log("landscape=$landscape");shot("05-landscape").recycle();assertTrue(kotlin.math.abs(landscape.width()/landscape.height().toFloat()-9f/16f)<.01f)
        inst.runOnMainSync {reopened.requestedOrientation=android.content.pm.ActivityInfo.SCREEN_ORIENTATION_PORTRAIT;reopened.finish()}
    }
}
