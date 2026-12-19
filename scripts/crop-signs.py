#!/usr/bin/env python3
"""Crop hand drawings from the ASL chart (stdlib only: no PIL).

usage: python3 scripts/crop-signs.py <chart.png> <out_dir> LETTER:x0:y0:x1:y1[:ex0:ey0:ex1:ey1] ...

A rough box per letter; keeps the largest connected drawing (plus any parts
inside its bounding box) and crops to it. The optional second box masks out
pixels (e.g. a label that falls inside the hand box). Expects 8-bit gray+alpha.
Pack 2 (O L I Y F G) was cut with:
  O:565:525:690:695 L:45:505:215:705:160:640:215:705 I:450:295:568:460
  Y:548:930:730:1100 F:770:60:885:255 G:35:335:225:425
Pack 3 (T S E): S:385:735:505:890 T:578:735:695:885 E:640:90:750:250
Packs 4-7 (second box masks the printed label on P and Q):
  H:220:325:425:435 K:775:290:868:490 M:225:545:355:675 N:388:545:528:665
  P:690:540:915:670:840:620:900:690 Q:40:750:195:892:150:825:200:895
  R:230:700:322:890 U:780:705:864:892 V:40:900:133:1105 W:198:905:304:1105
  X:370:932:494:1107
Pack 8: a + after the letter keeps every drawing in the box, so the motion arrow stays:
  J+:574:330:732:464:574:428:579:464 Z+:728:900:863:1098:728:1025:750:1098
"""
import struct, zlib, sys
from collections import deque
def read(p):
    d=open(p,'rb').read(); i=8; idat=b''
    while i<len(d):
        n,t=struct.unpack('>I4s',d[i:i+8]); c=d[i+8:i+8+n]
        if t==b'IHDR': w,h,bd,ct=struct.unpack('>IIBB',c[:10])
        if t==b'IDAT': idat+=c
        i+=12+n
    assert bd==8 and ct==4
    raw=zlib.decompress(idat); bpp=2; stride=w*bpp; rows=[]; prev=bytearray(stride); o=0
    for y in range(h):
        f=raw[o]; line=bytearray(raw[o+1:o+1+stride]); o+=1+stride
        for x in range(stride):
            a=line[x-bpp] if x>=bpp else 0; b=prev[x]; c=prev[x-bpp] if x>=bpp else 0
            if f==1: line[x]=(line[x]+a)&255
            elif f==2: line[x]=(line[x]+b)&255
            elif f==3: line[x]=(line[x]+(a+b)//2)&255
            elif f==4:
                pp=a+b-c; pa,pb,pc=abs(pp-a),abs(pp-b),abs(pp-c)
                line[x]=(line[x]+(a if pa<=pb and pa<=pc else b if pb<=pc else c))&255
        rows.append(line); prev=line
    return w,h,rows
def write(p,w,h,rows):
    raw=b''.join(b'\x00'+bytes(r) for r in rows)
    def ch(t,c): return struct.pack('>I',len(c))+t+c+struct.pack('>I',zlib.crc32(t+c)&0xffffffff)
    open(p,'wb').write(b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',w,h,8,4,0,0,0))+ch(b'IDAT',zlib.compress(raw,9))+ch(b'IEND',b''))
W,H,R=read(sys.argv[1]); out=sys.argv[2]
for spec in sys.argv[3:]:
    parts=spec.split(":"); L=parts[0].rstrip("+"); whole=parts[0].endswith("+"); x0,y0,x1,y1=map(int,parts[1:5]); ex=list(map(int,parts[5:9])) if len(parts)>5 else None
    ink=lambda x,y: R[y][2*x+1]>20 and not (ex and ex[0]<=x<ex[2] and ex[1]<=y<ex[3])
    seen=set(); comps=[]
    for y in range(y0,y1):
        for x in range(x0,x1):
            if (x,y) in seen or not ink(x,y): continue
            q=deque([(x,y)]); seen.add((x,y)); px=[]
            while q:
                cx,cy=q.popleft(); px.append((cx,cy))
                for nx,ny in ((cx+1,cy),(cx-1,cy),(cx,cy+1),(cx,cy-1)):
                    if x0<=nx<x1 and y0<=ny<y1 and (nx,ny) not in seen and ink(nx,ny):
                        seen.add((nx,ny)); q.append((nx,ny))
            comps.append(px)
    comps.sort(key=len,reverse=True); main=comps[0]
    if whole: main=[p for c in comps if len(c)>30 for p in c]
    bx0=min(p[0] for p in main); bx1=max(p[0] for p in main)+1; by0=min(p[1] for p in main); by1=max(p[1] for p in main)+1
    keep=set()
    for c in comps:
        if all(bx0<=p[0]<bx1 and by0<=p[1]<by1 for p in c): keep.update(c)
    rows=[]
    for y in range(by0,by1):
        r=bytearray()
        for x in range(bx0,bx1):
            r+= bytes(R[y][2*x:2*x+2]) if (x,y) in keep else b'\xff\x00'
        rows.append(r)
    write(f'{out}/{L}.png',bx1-bx0,by1-by0,rows)
    print(L,bx1-bx0,by1-by0,'comps',len(comps))
