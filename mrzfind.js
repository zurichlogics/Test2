// Finds the machine readable zone of passports and ID cards, and cuts its glyphs out for reading.
const work=document.createElement('canvas'), wctx=work.getContext('2d',{willReadFrequently:true});
// dark connected shapes in a region of src, analysed at width W
function shapes(src,sx,sy,sw,sh,W,r,minH,maxK=2.5){
  const H=Math.round(W*sh/sw), n=W*H; work.width=W; work.height=H; wctx.drawImage(src,sx,sy,sw,sh,0,0,W,H);
  const px=wctx.getImageData(0,0,W,H).data, g=new Uint8Array(n), I=new Uint32Array((W+1)*(H+1));
  for(let i=0,p=0;i<n;i++,p+=4) g[i]=(px[p]*77+px[p+1]*150+px[p+2]*29)>>8;
  for(let y=0;y<H;y++){let s=0;for(let x=0;x<W;x++){s+=g[y*W+x];I[(y+1)*(W+1)+x+1]=I[y*(W+1)+x+1]+s}}
  const dark=new Uint8Array(n);
  for(let y=0;y<H;y++){const a=Math.max(0,y-r),b=Math.min(H,y+r+1);for(let x=0;x<W;x++){const c=Math.max(0,x-r),d=Math.min(W,x+r+1),m=(I[b*(W+1)+d]-I[a*(W+1)+d]-I[b*(W+1)+c]+I[a*(W+1)+c])/((b-a)*(d-c));dark[y*W+x]=g[y*W+x]<m-Math.max(9,m*.13)?1:0}}
  const seen=new Uint8Array(n), st=new Int32Array(n), cs=[];
  for(let i=0;i<n;i++){ if(!dark[i]||seen[i])continue; let t=0,area=0,x0=W,x1=0,y0=H,y1=0; st[t++]=i; seen[i]=1;
    while(t){const p=st[--t],x=p%W,y=(p-x)/W; area++; if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y;
      if(x>0&&dark[p-1]&&!seen[p-1]){seen[p-1]=1;st[t++]=p-1} if(x<W-1&&dark[p+1]&&!seen[p+1]){seen[p+1]=1;st[t++]=p+1}
      if(y>0&&dark[p-W]&&!seen[p-W]){seen[p-W]=1;st[t++]=p-W} if(y<H-1&&dark[p+W]&&!seen[p+W]){seen[p+W]=1;st[t++]=p+W}}
    const w=x1-x0+1,h=y1-y0+1,k=w/h; if(h<minH||h>H*.6||k<.1||k>maxK||area/(w*h)<.16||x0<1||y0<1||x1>W-2||y1>H-2)continue;
    const put=(x,w)=>cs.push({x,y:y0,w,h,cx:x+w/2,cy:y0+h/2}); if(k<1.12||maxK>3)put(x0,w); else {
      const parts=k<1.75?2:3; let from=x0; for(let q=1;q<=parts;q++){ let cut=x1+1;
        if(q<parts){const mid=x0+w*q/parts,tol=w/parts*.3;let low=1e9;for(let x=mid-tol|0;x<mid+tol;x++){let s=Math.abs(x-mid)*.05;for(let y=y0;y<=y1;y++)s+=dark[y*W+x];if(s<low){low=s;cut=x}}}
        put(from,cut-from); from=cut } } }
  cs.sort((a,b)=>a.x-b.x); return {W,H,n,dark,cs,f:sw/W};
}
const med=a=>[...a].sort((p,q)=>p-q)[a.length>>1];

/* MRZ: 1 to 3 long, evenly spaced, left-aligned lines. The "<" signs are recognised by shape, not by OCR */
function findMrz(src,sx,sy,sw,sh,W=1200){
  W=Math.min(W,Math.round(sw)); const S=shapes(src,sx,sy,sw,sh,W,Math.round(W/45),5,12),{H,dark,cs,f}=S, used=new Set(), rows=[];
  const ink=(c,a,b,d,e)=>{let s=0,n=0;for(let y=Math.floor(c.y+c.h*d);y<c.y+c.h*e;y++)for(let x=Math.floor(c.x+c.w*a);x<c.x+c.w*b;x++){s+=dark[y*W+x];n++}return n?s/n:0};
  const chev=c=>c.w>c.h*.45&&ink(c,0,.28,0,.24)<.12&&ink(c,0,.28,.78,1)<.12&&ink(c,.68,1,.4,.62)<.2&&ink(c,0,.35,.36,.66)>.3&&ink(c,.4,.6,.4,.6)<.45;
  for(const s of cs){ if(used.has(s))continue; const row=[s]; let last=s,cap=s.h;
    for(let i=cs.indexOf(s)+1;i<cs.length;i++){ const c=cs[i]; if(used.has(c)||c.cx<=last.cx+cap*.3)continue; if(c.x-last.x-last.w>5*cap)break;
      if(Math.abs(c.cy-last.cy)<.3*cap+.05*(c.cx-last.cx)&&c.h<cap*1.45&&c.h>cap*.5){row.push(c);last=c;cap=Math.max(cap*.97,c.h)} }
    if(row.length>=6){row.forEach(c=>used.add(c));rows.push(row)} }
  const info=rows.map(all=>{ const slim=all.filter(c=>c.w<c.h*1.25); if(slim.length<5)return null;
    const ds=slim.slice(1).map((c,i)=>c.cx-slim[i].cx),p0=med(ds),one=ds.filter(d=>d<p0*1.4&&d>p0*.6); let p=one.reduce((a,b)=>a+b,0)/one.length,k=0,o=0; const at=[0]; ds.forEach(d=>{k+=Math.max(1,Math.round(d/p));at.push(k)});
    for(let z=0;z<4;z++){ // least-squares grid: one broken glyph must not shift the rest of the line
      const n=slim.length,ma=at.reduce((a,b)=>a+b)/n,mc=slim.reduce((a,c)=>a+c.cx,0)/n;let u=0,w=0;slim.forEach((c,i)=>{u+=(at[i]-ma)*(c.cx-mc);w+=(at[i]-ma)**2});p=u/w||p;o=mc-ma*p;slim.forEach((c,i)=>at[i]=Math.round((c.cx-o)/p))}
    const cells=new Map(),set=(i,c)=>{const q=cells.get(i);if(!q||q.w*q.h<c.w*c.h)cells.set(i,c)};
    for(const c of all){const a=Math.ceil((c.x-o)/p+.25),b=Math.floor((c.x+c.w-o)/p-.25); if(b<=a)set(Math.round((c.cx-o)/p),c); else for(let i=a;i<=b;i++){ // touching glyphs: cut along the grid
        const l=Math.max(c.x,o+(i-.5)*p),r=Math.min(c.x+c.w,o+(i+.5)*p);set(i,{x:l,y:c.y,w:r-l,h:c.h,cx:(l+r)/2,cy:c.cy})}}
    const first=Math.min(...cells.keys()),list=[...cells].sort((a,b)=>a[0]-b[0]),row=list.map(x=>x[1]),idx=list.map(x=>x[0]-first);
    return{row,p,at:idx,n:idx.at(-1)+1,h:med(row.map(c=>c.h)),x0:row[0].x,x1:last(row),y:row[0].cy,even:one.length/ds.length}}).filter(r=>r&&r.even>.6);
  function last(r){return r.at(-1).x+r.at(-1).w}
  const long=info.filter(r=>r.n>=27&&r.n<=45&&r.p>r.h*.6&&r.p<r.h*2).sort((a,b)=>a.y-b.y), out=[];
  for(const a of long){ if(a.done)continue; const g=[a]; a.done=true;
    for(const b of long)if(!b.done&&g.length<3&&Math.abs(b.p/a.p-1)<.1&&Math.abs(b.x0-a.x0)<3*a.p){const dy=b.y-g.at(-1).y;if(dy>a.p*.9&&dy<a.p*3.4){g.push(b);b.done=true}}
    if(g.length===2&&Math.max(...g.map(r=>r.n))<=31){const s=info.find(r=>!r.done&&r.n>=7&&r.n<=10&&Math.abs(r.p/a.p-1)<.15&&Math.abs(r.x0-a.x0)<2*a.p&&a.y-r.y>a.p*.9&&a.y-r.y<a.p*3.4);if(s)g.unshift(s)}
    const mx=Math.max(...g.map(r=>r.n)),T=mx<=31?30:mx<=37?36:44, up=b=>({x:sx+b.x*f,y:sy+b.y*f,w:b.w*f,h:b.h*f});
    const hs=g.flatMap(r=>r.row.map(c=>c.h)).sort((a,b)=>a-b),cap=hs[hs.length*.9|0],small=c=>c.h<cap*.86&&c.w>c.h*.35&&ink(c,0,.25,0,.2)<.25&&ink(c,0,.25,.8,1)<.25&&ink(c,.7,1,.42,.6)<.35;
    const lines=g.map(r=>{const t=r.n<12?9:T,at=new Map();r.row.forEach((c,i)=>{const q=at.get(r.at[i]);if(r.at[i]<t&&(!q||q.w*q.h<c.w*c.h))at.set(r.at[i],c)});const cells=[...at].map(([i,c])=>({i,fill:chev(c)||small(c),b:up(c)}));return{n:t,cells}});
    const fills=lines.reduce((s,l)=>s+l.cells.filter(c=>c.fill).length,0); if(fills<2)continue;
    const x0=Math.min(...g.map(r=>r.x0)),x1=Math.max(...g.map(r=>r.x1)),ys=g.flatMap(r=>r.row.map(c=>c.y)),ye=g.flatMap(r=>r.row.map(c=>c.y+c.h)),y0=Math.min(...ys);
    out.push({T,lines,h:a.h*f,box:{x:sx+x0*f,y:sy+y0*f,w:(x1-x0)*f,h:(Math.max(...ye)-y0)*f}}) }
  return out.sort((a,b)=>b.lines.length-a.lines.length);
}

/* cut glyphs out, straighten, clean, and set them on one line for the OCR engine */
function strip(src,rows){
  const G=64, cells=[], gaps=[]; let nth=0;
  for(const row of rows){ const n=row.length,X=row.map(c=>c.x+c.w/2),Y=row.map(c=>c.y+c.h/2),mx=X.reduce((a,b)=>a+b)/n,my=Y.reduce((a,b)=>a+b)/n; let sxy=0,sxx=0; X.forEach((x,i)=>{sxy+=(x-mx)*(Y[i]-my);sxx+=(x-mx)**2});
    const ang=n>2?Math.atan2(sxy,sxx):0,h=[...row.map(c=>c.h)].sort((a,b)=>a-b)[n>>1],k=G/h,L=row[0].x-h*.4,R=row.at(-1).x+row.at(-1).w+h*.4,c=document.createElement('canvas'),top=Math.min(...row.map(c=>c.y))-h,bot=Math.max(...row.map(c=>c.y+c.h))+h;
    c.width=Math.ceil((R-L)*k);c.height=Math.ceil(G*1.5);const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.translate(c.width/2,c.height/2);x.rotate(-ang);x.scale(k,k);x.translate(-(L+R)/2,-(my+((L+R)/2-mx)*Math.tan(ang)));x.drawImage(src,L-h,top,R-L+2*h,bot-top,L-h,top,R-L+2*h,bot-top);
    row.forEach((b,i)=>{const cx=c.width/2+((X[i]-(L+R)/2)*Math.cos(ang))*k,w=b.w*k+6,p=row[i-1];gaps.push(i?(b.x-p.x-p.w)/h:nth?99:0);cells.push({c,x:Math.max(0,cx-w/2),w,h:c.height})}); nth++ }
  const out=document.createElement('canvas'),pad=24,sp=9; out.width=Math.ceil(cells.reduce((s,c)=>s+c.w+sp,2*pad));out.height=G*1.5+2*pad; const o=out.getContext('2d',{willReadFrequently:true});o.fillStyle='#fff';o.fillRect(0,0,out.width,out.height); let x=pad; const mid=[];
  for(const c of cells){ const w=Math.max(1,Math.ceil(Math.min(c.w,c.c.width-c.x))),im=c.c.getContext('2d').getImageData(c.x|0,0,w,c.h),d=im.data,hist=new Uint32Array(256);
    for(let i=0;i<d.length;i+=4){const v=(d[i]*77+d[i+1]*150+d[i+2]*29)>>8;d[i]=v;const yy=(i/4/w)|0;if(yy>G*.2&&yy<G*1.3)hist[v]++}
    let tot=0,sum=0,wb=0,sb=0,bv=-1,th=128;hist.forEach((q,i)=>{tot+=q;sum+=q*i});for(let i=0;i<256;i++){wb+=hist[i];if(!wb)continue;const wf=tot-wb;if(!wf)break;sb+=i*hist[i];const m=sb/wb-(sum-sb)/wf,v=wb*wf*m*m;if(v>bv){bv=v;th=i}}
    for(let i=0;i<d.length;i+=4){const yy=(i/4/w)|0,v=yy<G*.17||yy>G*1.33?255:Math.max(0,Math.min(255,(d[i]-th)*5+128));d[i]=d[i+1]=d[i+2]=v;d[i+3]=255}
    o.putImageData(im,x|0,pad); mid.push(x+w/2); x+=c.w+sp }
  return{canvas:out,gaps,mid};
}
function freeze(src,W,H,b,p){const x=Math.max(0,b.x-p),y=Math.max(0,b.y-p),c=document.createElement('canvas');c.width=Math.ceil(Math.min(W-x,b.w+b.x-x+p));c.height=Math.ceil(Math.min(H-y,b.h+b.y-y+p));c.getContext('2d').drawImage(src,x,y,c.width,c.height,0,0,c.width,c.height);return c}
