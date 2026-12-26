"""Transformă ponderile din tools/antrenare.c în js/net.js. Rulare: python3 tools/exporta.py ponderi.bin"""
import sys,os,numpy as np,base64
f=np.fromfile(sys.argv[1],'<f4');n=[96*200,96,3*96,3];out=[];s=[];k=0
for c in n:
    a=f[k:k+c];k+=c;m=float(np.abs(a).max())/32767;s.append(m);out.append(np.round(a/m).astype('<i2').tobytes())
b=base64.b64encode(b''.join(out)).decode()
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../js/net.js'),'w').write("/** Table — ponderile rețelei, antrenate cu tools/antrenare.c. Fișier generat. */\n(typeof module !== 'undefined' ? module.exports : window).NET = { s: %s, data: '%s' };\n"%(s,b))
print(len(b))
