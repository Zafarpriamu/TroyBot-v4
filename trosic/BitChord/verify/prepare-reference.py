"""Rebuild a separate reference test APK, without modifying the integration checkout.
Usage: python verify/prepare-reference.py /path/to/music-replay-2026 /tmp/replay-reference
"""
from pathlib import Path
import shutil,sys
base=Path(__file__).resolve().parents[1]
up=Path(sys.argv[1]); out=Path(sys.argv[2]); assert not out.exists(); shutil.copytree(up,out)
shutil.copyfile(base/'gradle/wrapper/gradle-wrapper.jar',out/'gradle/wrapper/gradle-wrapper.jar')
shutil.copyfile(base/'gradlew',out/'gradlew')  # Its launcher matches that historical wrapper JAR.
shutil.copyfile(base/'local.properties',out/'local.properties'); shutil.copyfile(Path.home()/'.android/debug.keystore',out/'debug.keystore')
res=out/'app/src/main/res'; shutil.copytree(base/'app/src/main/res/drawable-nodpi',res/'drawable-nodpi')
(res/'font').mkdir(exist_ok=True)
for f in (base/'app/src/main/res/font').glob('*.ttf'):
 if not f.name.startswith('vazirmatn_'): shutil.copy(f,res/'font')
for f in (base/'app/src/main/res').glob('mipmap-*dpi'):
 if (f/'ic_launcher.webp').exists(): (res/f.name).mkdir(exist_ok=True);shutil.copy(f/'ic_launcher.webp',res/f.name)
p=out/'app/build.gradle.kts'; s=p.read_text().replace('        applicationId = "com.agon.app"','        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"\n        applicationId = "com.agon.app"'); p.write_text(s+'\ndependencies { androidTestImplementation("androidx.test.ext:junit:1.3.0") }\n')
# A test-only entry to the reference app's *private* FilmCanvas. Never included in BitChord.
p=out/'app/src/main/java/com/agon/app/ui/screens/ReplayScreen.kt'; p.write_text(p.read_text()+'''\n@Composable fun ReferenceCanvasForCapture(controller: ReplayController) { FilmCanvas(controller, {}, {}) }\n''')
p=out/'app/src/androidTest/java/com/agon/app/ReferenceFrames.kt'; p.parent.mkdir(parents=True,exist_ok=True)
p.write_text('''package com.agon.app
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Rect
import android.os.*
import android.view.PixelCopy
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.*
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.agon.app.replay.ReplayController
import com.agon.app.replay.data.SAMPLE_REPLAY
import com.agon.app.replay.engine.Art
import com.agon.app.ui.screens.ReferenceCanvasForCapture
import java.io.File
import java.util.concurrent.*
import org.junit.*
import org.junit.runner.RunWith
import kotlin.math.roundToInt
@RunWith(AndroidJUnit4::class) class ReferenceFrames {
    @Test fun heroes() {
        val ins = InstrumentationRegistry.getInstrumentation(); val ctx = ins.targetContext
        val a = ins.startActivitySync(Intent(ctx,MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) as MainActivity
        val art = Art.load(ctx); val controller = ReplayController(ctx); controller.attachArt(art)
        val out = File(ctx.filesDir,"verify/reference").apply { mkdirs() }; var r=Rect()
        ins.runOnMainSync { a.setContent {
            Box(Modifier.fillMaxSize().background(Color.Black),contentAlignment=Alignment.Center) {
                Box(Modifier.fillMaxWidth().aspectRatio(9f/16f).onGloballyPositioned { v->val p=v.positionInWindow();r=Rect(p.x.roundToInt(),p.y.roundToInt(),p.x.roundToInt()+v.size.width,p.y.roundToInt()+v.size.height) }) { ReferenceCanvasForCapture(controller) }
            }
        } }
        for(i in 0..12){
            ins.runOnMainSync {controller.seek(SAMPLE_REPLAY.chapters[i].hero)}; ins.waitForIdleSync();SystemClock.sleep(500)
            val bmp=Bitmap.createBitmap(r.width(),r.height(),Bitmap.Config.ARGB_8888);val done=CountDownLatch(1);var code=-1
            ins.runOnMainSync {PixelCopy.request(a.window,Rect(r),bmp,{code=it;done.countDown()},Handler(Looper.getMainLooper()))}
            Assert.assertTrue(done.await(30,TimeUnit.SECONDS));Assert.assertEquals(PixelCopy.SUCCESS,code)
            File(out,"hero-%02d.png".format(i)).outputStream().use {bmp.compress(Bitmap.CompressFormat.PNG,100,it)};bmp.recycle()
        }
        ins.runOnMainSync {a.finish();controller.release()}
    }
}
''')
(out/'gradlew').chmod(0o755)
print('Reference test build prepared in',out)
