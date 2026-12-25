"""Capture evidence on ONE dedicated test emulator. Reinstall debug builds without deleting user data.
Run from any directory: python verify/run-device.py /tmp/replay-reference
"""
import os,sys,subprocess,time,pathlib,tarfile,io
from pathlib import Path
v=Path(__file__).resolve().parent; base=v.parent; ref=Path(sys.argv[1]); adb=str(Path(os.environ['ANDROID_HOME'])/'platform-tools/adb')
def run(args,timeout=180,check=True):
 r=subprocess.run([adb,'-s',os.environ.get('ANDROID_SERIAL','emulator-5554'),*map(str,args)],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=timeout);s=r.stdout.decode(errors='replace');
 if check and r.returncode: raise RuntimeError(s)
 return s
(v/'device').mkdir(exist_ok=True)
for i in range(180):
 try:
  if run(['shell','getprop','sys.boot_completed'],5).strip()=='1':break
 except (RuntimeError,subprocess.TimeoutExpired):pass
 time.sleep(3)
else:raise RuntimeError('AVD did not finish booting')
run(['shell','input','keyevent','82']);run(['shell','settings','put','system','screen_off_timeout','1800000']);run(['shell','svc','power','stayon','true']);run(['shell','settings','put','system','accelerometer_rotation','0']);run(['shell','settings','put','system','user_rotation','0']);
(v/'device/device.txt').write_text(run(['shell','wm size; wm density; getprop ro.build.fingerprint; getprop ro.product.cpu.abi']))
print((v/'device/device.txt').read_text(),flush=True)
paths=[next((base/'app/build/outputs/apk/prod/debug').glob('*x86_64*debug.apk')),next((base/'app/build/outputs/apk/androidTest/prod/debug').rglob('*.apk')),ref/'app/build/outputs/apk/debug/app-debug.apk',ref/'app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk']
for a in paths:
 log=run(['install','--no-streaming','-r','-t',a],360);print(a.name,log,flush=True)
 with (v/'device/install.txt').open('a') as f:f.write(a.name+': '+log)

def tests(pkg,cl,name,limit):
 log=run(['shell','am','instrument','-w','-r','-e','class',cl,pkg+'.test/androidx.test.runner.AndroidJUnitRunner'],limit,False)
 (v/'device'/name).write_text(log); print(name,log[-500:],flush=True)
for pkg,cl,name,limit in [('com.music.bitchord','com.agon.app.film.FilmDeviceTest#sampleContract','sample-contract.txt',100),('com.music.bitchord','com.agon.app.film.HostInteractions','host-interactions.txt',420),('com.music.bitchord','com.agon.app.film.FilmDeviceTest#captureChapterHeroes','film-capture.txt',680),('com.agon.app','com.agon.app.ReferenceFrames','reference-capture.txt',680)]:
 run(['shell','am','force-stop',pkg]);
 try:tests(pkg,cl,name,limit)
 except subprocess.TimeoutExpired:(v/'device'/name).write_text('Instrumentation timed out; not a pass.\n')
 # Use the debug app's own file access; no root or shared-device storage access.
 for child in ['device','film'] if pkg=='com.music.bitchord' else ['reference']:
  dest=v/child;dest.mkdir(exist_ok=True)
  for f in run(['shell','run-as',pkg,'ls','files/verify/'+child],20,False).splitlines():
   if '/' in f or not f.endswith(('.txt','.png')):continue
   p=subprocess.run([adb,'-s',os.environ.get('ANDROID_SERIAL','emulator-5554'),'exec-out','run-as',pkg,'cat',f'files/verify/{child}/{f}'],stdout=subprocess.PIPE,timeout=100)
   if p.returncode==0 and p.stdout:(dest/f).write_bytes(p.stdout)
 (v/'device/transitions.log').write_text(run(['logcat','-d','-v','time','ReplayFilm:I','*:S'],30))
 (v/'device/crashes.log').write_text(run(['logcat','-b','crash','-d','-v','time'],30))
print('Device checks complete. Inspect individual results, not just this runner status.')
