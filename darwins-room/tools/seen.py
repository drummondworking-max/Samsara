# What tools/run.js (V=1) wrote, summed up: python3 tools/seen.py outdir (log beside it as outdir.txt)
import sys,json,glob,re
import numpy as np
from PIL import Image
def stats(d,log):
    top=[];cnt=[];thg=[];stp=[];inn=0;S=[]
    for l in open(log):
        if not l.startswith('W {'):continue
        q=json.loads(l[2:]);f=glob.glob(f"{d}/{q['f']:03d}-*.jpg")
        cnt.append(len(q['who']));thg.append(q['things']);stp.append(q.get('strip',0));Y=[w for w in q['who'] if w[0]=='you'];ov=lambda a,b:max(0,min(a[2]+a[4],b[2]+b[4])-max(a[2],b[2]))*max(0,min(a[3]+a[5],b[3]+b[5])-max(a[3],b[3]))/min(a[4]*a[5],b[4]*b[5]);inn+=any(ov(a,b)>.25 for i,a in enumerate(Y) for b in Y[:i])
        if not f:continue
        im=np.asarray(Image.open(f[0]).convert('LAB')).astype(float);H=im.shape[0]
        sc=[]
        for k,n,x,y,w,h in q['who']:
            y+=int(q['top']);x0,x1,y0,y1=max(0,x+w//8),min(390,x+w*7//8),max(0,y+h//8),y+h*7//8
            if x1-x0<8 or y1-y0<8:continue
            X0,X1,Y0,Y1=max(0,x-w//3),min(390,x+w+w//3),max(0,y-h//3),min(480,y+h+h//4)
            a=im[y0:y1,x0:x1].reshape(-1,3);r=im[Y0:Y1,X0:X1].reshape(-1,3);m=np.median(r,axis=0)
            sc.append((np.linalg.norm(a-m,axis=1).mean(),k,n))
        if not sc:continue
        sc.sort(reverse=True);top.append(sc[0][1]=='you');S.append((q['t'],sc[0][2] if sc[0][1]!='you' else 'you'))
    n=len(cnt);print(d,'choices',n,'animals avg %.1f max %d'%(sum(cnt)/n,max(cnt)),'things avg %.1f'%(sum(thg)/n),'together avg %.1f, 6+ on %d'%((sum(cnt)+sum(thg))/n,sum(a+b>5 for a,b in zip(cnt,thg))),'yours most striking %d of %d'%(sum(top),len(top)))
    from collections import Counter;print('  whole things on the strip avg %.1f, more than two on %d'%(sum(stp)/n,sum(x>2 for x in stp)),'| two of yours over a quarter in each other on',inn);print('  others',Counter(x for t,x in S if x!='you').most_common(4))
    T=[l for l in open(log) if l.startswith('T ') and 'undefined' not in l];g=lambda k:[int(re.search(k+r' (\d+)',l)[1]) for l in T]
    if T:
        L=g('len');f=[x for x in g('first') if x];t=[x for x in g('told') if x];print('  turns',len(T),'len %.1f s'%(sum(L)/len(T)/10),'nothing moves %.1f s'%(sum(g('still'))/10),'more than three move %.1f of %.1f s'%(sum(g('many'))/10,sum(L)/10),'first number %.2f s (none in %d)'%(sum(f)/len(f)/10,len(T)-len(f)),'tally %.2f s'%(sum(t)/max(1,len(t))/10),'empty',sum(x>0 for x in g('none')));A=lambda k:[(int(re.search(r'first (\d+)',l)[1]),int(re.search(r'sign (\d+)',l)[1])) for l in T if ' '+k+' ' in l]
        for k in ('feed','breed','hide','roam'):
            a=A(k);f=[x for x,_ in a if x];w=[y for _,y in a if y];a and print('    %s %d: first sign %d ms (most %d), first number %.2f s (most %.1f, none in %d)'%(k,len(a),sum(w)/max(1,len(w)),max(w or [0]),sum(f)/max(1,len(f))/10,max(f or [0])/10,len(a)-len(f)))
        print('    seconds with yours in each other while a turn plays %.1f'%(sum(g('inn'))/10))
for a in sys.argv[1:]:stats(a,a+'.txt')
