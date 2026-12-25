# Halves two Piper voices (32-bit to 16-bit weights) and writes them as JSON next to the page.
# Usage: python3 shrink.py <folder with en_US-john-medium.onnx, en_US-kristin-medium.onnx and their .json> <output folder>
import base64,json,onnx,sys,numpy as np
from onnx import numpy_helper as h,helper,TensorProto as T
SRC,OUT=sys.argv[1].rstrip('/')+'/',sys.argv[2].rstrip('/')+'/';info={}
for n in('john','kristin'):
    src=f'{SRC}en_US-{n}-medium.onnx'
    m=onnx.load(src);g=m.graph;casts=[];k=0;keep=[]
    for i in g.initializer:
        if i.data_type==T.FLOAT and np.prod(i.dims)>256:
            a=h.to_array(i);assert np.abs(a).max()<60000
            b=h.from_array(a.astype(np.float16),i.name+'_h');casts.append(helper.make_node('Cast',[i.name+'_h'],[i.name],to=T.FLOAT));keep.append(b);k+=1
        else: keep.append(i)
    del g.initializer[:];g.initializer.extend(keep);nodes=list(g.node);del g.node[:];g.node.extend(casts+nodes)
    del m.metadata_props[:];b=m.SerializeToString()
    half=len(b)//2+1;files=[]
    for q in range(2):
        part=b[q*half:(q+1)*half];files.append(f'{n}-{q}.json')
        open(OUT+files[-1],'w').write('[\n'+',\n'.join('"'+base64.b64encode(part[i:i+196608]).decode()+'"' for i in range(0,len(part),196608))+'\n]')
    info[n]={'size':len(b),'files':files};ids=json.load(open(src+'.json'))['phoneme_id_map']
json.dump({'rate':22050,'voices':info,'ids':ids},open(OUT+'voices.json','w'),ensure_ascii=False)
