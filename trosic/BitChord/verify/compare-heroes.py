"""Compare real, identically sized PixelCopy captures. Exit nonzero on *any* difference."""
from PIL import Image
from pathlib import Path
import numpy as np
import json,sys
root=Path(__file__).resolve().parent
rows=[]
for i in range(13):
 f='hero-%02d.png'%i
 a=np.asarray(Image.open(root/'film'/f).convert('RGB'));b=np.asarray(Image.open(root/'reference'/f).convert('RGB'))
 assert a.shape==b.shape,(f,a.shape,b.shape)
 delta=np.abs(a.astype('int16')-b.astype('int16'))
 rows.append(dict(chapter=i,size=list(a.shape[:2][::-1]),changed_pixels=int((delta!=0).any(axis=2).sum()),max_channel_delta=int(delta.max()),mean_absolute_error=float(delta.mean())))
print(json.dumps(rows,indent=2));sys.exit(any(r['changed_pixels'] for r in rows))
