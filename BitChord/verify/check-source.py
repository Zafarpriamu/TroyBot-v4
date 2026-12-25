"""Audit source identity and assets against the supplied local reference checkout."""
from pathlib import Path
import subprocess,sys,hashlib,json
from PIL import Image
from fontTools.ttLib import TTFont
base=Path(__file__).resolve().parents[1]
ref=Path(sys.argv[1])/'app/src/main/java/com/agon/app/replay'
ours=base/'app/src/main/java/com/agon/app/replay'
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
assert subprocess.check_output(['git','rev-parse','HEAD'],cwd=base,text=True).strip()=='7709344e7a1210945693155a7d61649e04b7bb0e'
edits=subprocess.check_output(['git','diff','--name-only'],cwd=base,text=True).splitlines()
expected=['app/src/main/java/com/music/bitchord/'+p for p in ['MainActivity.kt','ui/replay/year/ReplayYearSlides.kt','ui/replay/year/ReplayYearStories.kt']]
assert edits==expected,edits
files={}
for folder in ['engine','data']:
 for path in sorted((ref/folder).glob('*.kt')):
  rel=path.relative_to(ref); assert (ours/rel).read_bytes()==path.read_bytes(),rel
  files[str(rel)]=digest(path)
 assert sorted(p.name for p in (ours/folder).iterdir())==sorted(p.name for p in (ref/folder).iterdir())
res=base/'app/src/main/res'; names='listener artist_mara artist_kofi artist_ferries artist_aya artist_juno cover_glass cover_neon cover_monsoon cover_ember cover_velvet cover_orbit'.split(); art={}
for name in names:
 p,=(res/'drawable-nodpi').glob(name+'.*'); size=Image.open(p).size; assert size==(1024,1024); art[name]=size
fonts={}
for name,weight in [('inter_tight_black',900),('inter_tight_extrabold',800),('archivo_black',400),('instrument_serif_italic',400),('dm_sans_semibold',600),('dm_sans_extrabold',800),('space_mono_bold',700)]:
 f=TTFont(res/'font'/(name+'.ttf')); actual=f['OS/2'].usWeightClass; assert weight==actual,(name,actual);fonts[name]=actual
assert not (base/'keystore.properties').exists()
assert not any((base/'app/src').rglob('spectrum.bin')) and not any((base/'app/src').rglob('replay26.mp3'))
print(json.dumps({'pinned_historical_files_modified':edits,'byte_identical_vendor_sha256':files,'fonts_weight':fonts,'art_pixels':art,'release_key_absent':True,'audio_and_spectrum_absent':True},indent=2))
