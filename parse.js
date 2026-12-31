// What scanned text means: ID documents (ICAO 9303), digital seals, and barcode contents. Pure functions.
/* ═════════ A. What does the text mean? Pure functions, no camera ═════════ */
const A3={AUT:'Austria',BEL:'Belgium',BGR:'Bulgaria',HRV:'Croatia',CYP:'Cyprus',CZE:'Czechia',DNK:'Denmark',EST:'Estonia',FIN:'Finland',FRA:'France',D:'Germany',DEU:'Germany',GRC:'Greece',HUN:'Hungary',IRL:'Ireland',ITA:'Italy',LVA:'Latvia',LIE:'Liechtenstein',LTU:'Lithuania',LUX:'Luxembourg',MLT:'Malta',NLD:'Netherlands',NOR:'Norway',ISL:'Iceland',POL:'Poland',PRT:'Portugal',ROU:'Romania',SVK:'Slovakia',SVN:'Slovenia',ESP:'Spain',SWE:'Sweden',CHE:'Switzerland',GBR:'United Kingdom',USA:'United States',CAN:'Canada',AUS:'Australia',NZL:'New Zealand',TUR:'Türkiye',UKR:'Ukraine',SRB:'Serbia',BIH:'Bosnia and Herzegovina',MKD:'North Macedonia',ALB:'Albania',MNE:'Montenegro',RKS:'Kosovo',CHN:'China',JPN:'Japan',KOR:'South Korea',IND:'India',BRA:'Brazil',MEX:'Mexico',ARG:'Argentina',ZAF:'South Africa',MAR:'Morocco',TUN:'Tunisia',DZA:'Algeria',EGY:'Egypt',ISR:'Israel',ARE:'United Arab Emirates',SAU:'Saudi Arabia',SYR:'Syria',IRQ:'Iraq',IRN:'Iran',AFG:'Afghanistan',PAK:'Pakistan',PHL:'Philippines',THA:'Thailand',VNM:'Vietnam',SGP:'Singapore',ERI:'Eritrea',LKA:'Sri Lanka',UTO:'Utopia (specimen)'};
const land=c=>{c=c.replace(/[< ]/g,'');return A3[c]?A3[c]+' ('+c+')':c};
const nice=(y,m,d)=>{const t=new Date(y,m-1,d);return m>0&&m<13&&t.getDate()===d?t.toLocaleDateString(undefined,{day:'numeric',month:'long',year:'numeric'}):''};
const yymmdd=(s,past)=>{if(!/^\d{6}$/.test(s))return s.replace(/</g,'')||'Not given';let y=+s.slice(0,2),n=new Date().getFullYear()%100;y+=past?(y>n?1900:2000):2000;return nice(y,+s.slice(2,4),+s.slice(4))||s};
const okDate=s=>/^\d{6}$/.test(s)&&+s.slice(2,4)>0&&+s.slice(2,4)<13&&+s.slice(4)>0&&+s.slice(4)<32;

/* ── MRZ, ICAO 9303 ── */
const cd=s=>{let t=0;for(let i=0;i<s.length;i++){const c=s[i],v=c==='<'?0:c<='9'?+c:c.charCodeAt(0)-55;t+=v*[7,3,1][i%3]}return String(t%10)};
const L2={0:'O',1:'I',2:'Z',4:'A',5:'S',6:'G',8:'B'}, D2={O:'0',Q:'0',D:'0',I:'1',L:'1',Z:'2',A:'4',S:'5',G:'6',B:'8',T:'7'}, SW={0:'O',O:'0',1:'I',I:'1',5:'S',S:'5',8:'B',B:'8',2:'Z',Z:'2',6:'G',G:'6'};
const shape=(s,t)=>[...s].map((c,i)=>{const k=t[i]||t.at(-1);return k==='L'?L2[c]||c:k==='N'?D2[c]||c:c}).join('');
// swap look-alike characters until the check digit agrees
const solve=(s,c)=>{if(c==='<'&&/^<*$/.test(s))return s;if(cd(s)===c)return s;const p=[...s].map((x,i)=>SW[x]?i:-1).filter(i=>i>=0).slice(0,8);
  const all=Array.from({length:2**p.length-1},(_,m)=>m+1).sort((a,b)=>a.toString(2).replace(/0/g,'').length-b.toString(2).replace(/0/g,'').length), hits=[];
  for(const m of all){const a=[...s];p.forEach((i,b)=>{if(m>>b&1)a[i]=SW[a[i]]});const r=a.join('');if(cd(r)===c){hits.push(r);break}}return hits[0]||null};
const names=s=>{const[a,...b]=s.split('<<');return{sur:a.replace(/</g,' ').trim(),given:b.join(' ').replace(/</g,' ').trim()}};
const SEX={M:'Male',F:'Female'};
const DOC=c=>({P:'Passport',V:'Visa',I:'ID card',A:'ID card',C:'ID card'}[c[0]]||'Travel document');
function mrz(lines){
  const n=lines[0]?.length; if(!lines.every(l=>/^[A-Z0-9<]+$/.test(l)))return null; const raw=x=>x.join('\n');
  const build=(L,f,kind)=>{const{sur,given}=names(f.names),checks=f.checks.filter(Boolean),bad=checks.filter(c=>!c[1]);
    return{kind:'doc',type:kind,title:[given,sur].filter(Boolean).join(' ')||f.num.replace(/</g,''),raw:raw(L),valid:!bad.length,
      fields:[['Type',kind],['Document no.',f.num.replace(/</g,'')],['Surname',sur],['Given names',given],['Nationality',land(f.nat)],['Issued by',land(f.iss)],['Born',yymmdd(f.dob,1)],['Sex',SEX[f.sex]||'Not specified'],f.exp&&['Expires',yymmdd(f.exp)],f.opt?.replace(/</g,'')&&['Extra data',f.opt.replace(/<+/g,' ').trim()],['Check digits',bad.length?'Wrong: '+bad.map(c=>c[0]).join(', '):'All '+checks.length+' correct']].filter(x=>x&&x[1])}};
  if(lines.length===3&&n===30&&!/^FACHE/.test(shape(lines[1],'LLLLL'.padEnd(6,'X')))){ // TD1 cards
    let a=shape(lines[0],'LXLLLXXXXXXXXXNX'),b=shape(lines[1],'NNNNNNNLNNNNNNNLLLXXXXXXXXXXXN'),c=shape(lines[2],'L');
    if(!/^[IACP]/.test(a))return null; let num=a.slice(5,14),k=a[14],opt=a.slice(15);
    if(k==='<'){const m=opt.match(/^([A-Z0-9]+)([0-9])</);if(m){const full=num+m[1];if(cd(full)===m[2]){num=full;k=m[2];opt=opt.slice(m[0].length-1)}}} else{const r=solve(num,k);if(r){a=a.slice(0,5)+r+a.slice(14);num=r}}
    const dob=b.slice(0,6),exp=b.slice(8,14);
    return build([a,b,c],{num,iss:a.slice(2,5),nat:b.slice(15,18),dob,sex:b[7],exp,names:c,opt:opt+'<'+b.slice(18,29),checks:[['document number',cd(num)===k],['birth date',cd(dob)===b[6]&&okDate(dob)],['expiry date',cd(exp)===b[14]&&okDate(exp)],['overall',cd(a.slice(5)+b.slice(0,7)+b.slice(8,15)+b.slice(18,29))===b[29]]]},DOC(a));
  }
  if(lines.length===3||(lines.length===2&&n===30)){ // Swiss driving licence: no check digits, the caller asks for repeated reads
    const b=shape(lines.at(-2),'LLLLLNNNNNNNNNNNNXXNNNNNNXXXXX'),c=shape(lines.at(-1),'L'),m=b.match(/^FACHE(\d{12})<<(\d{6})<{3,5}$/); if(!m||!okDate(m[2]))return null; const{sur,given}=names(c);
    return{kind:'doc',type:'Driving licence',title:(given+' '+sur).trim(),raw:raw([...lines.slice(0,-2),b,c]),valid:true,weak:true,fields:[['Type','Driving licence'],['Issued by',land('CHE')],['Licence no.',m[1]],['Surname',sur],['Given names',given],['Born',yymmdd(m[2],1)],['Check digits','This licence has none. Compare with the card.']]};
  }
  if(lines.length===2&&(n===36||n===44)){
    if(n===36&&/^IDFRA/.test(shape(lines[0],'LLLLLX'))){ // French ID card before 2021
      const a=shape(lines[0],'LLLLLL'.padEnd(30,'L')+'X'),b=shape(lines[1],'X'.repeat(12)+'N'+'L'.repeat(14)+'NNNNNNNLN'),num=b.slice(0,12),dob=b.slice(27,33);
      return build([a,b],{num,iss:'FRA',nat:'FRA',dob,sex:b[34],names:a.slice(5,30).replace(/<+$/,'')+'<<'+b.slice(13,27),checks:[['document number',cd(num)===b[12]],['birth date',cd(dob)===b[33]],['overall',cd(a+b.slice(0,35))===b[35]]]},'ID card')}
    const a=shape(lines[0],'LXL'),v=a[0]==='V'; let b=shape(lines[1],'XXXXXXXXXNLLLNNNNNNNLNNNNNNN'.padEnd(n===44?42:35,'X')+(v?'X':'N')+'X'); if(!v&&n===44)b=b.slice(0,42)+shape(b.slice(42),'NN'); if(!/^[PVIAC]/.test(a))return null;
    if(n===44&&a.startsWith('P<FRA'))b=shape(b.slice(0,9),'NNLLNNNNN')+b.slice(9); let num=solve(b.slice(0,9),b[9]); if(num)b=num+b.slice(9); else num=b.slice(0,9);
    const dob=b.slice(13,19),exp=b.slice(21,27),opt=n===44?b.slice(28,v?44:42):b.slice(28,v?36:35);
    const checks=[['document number',cd(num)===b[9]],['birth date',cd(dob)===b[19]&&okDate(dob)],['expiry date',cd(exp)===b[27]&&okDate(exp)]];
    if(!v)checks.push(['overall',cd(b.slice(0,10)+b.slice(13,20)+b.slice(21,n-1))===b[n-1]]);
    return build([a,b],{num,iss:a.slice(2,5),nat:b.slice(10,13),dob,sex:b[20],exp,names:a.slice(5),opt,checks},DOC(a));
  }
  if(lines.length===1&&n===30){ // EU driving licence, ISO 18013, one line
    let a=shape(lines[0],'LNLLL'.padEnd(29,'X')+'N'); if(a.startsWith('D1FRA')){a=shape(a,'LNLLLNNLLNNNNN'+'NNNNNNN'+'L'.repeat(8)+'N');const q=solve(a.slice(5,14),a[14]);if(q)a=a.slice(0,5)+q+a.slice(14);const z=cd(a.slice(0,29));if(/[58]/.test(z)&&/[58]/.test(a[29]))a=a.slice(0,29)+z} if(!/^D[1-9]/.test(a)||!A3[a.slice(2,5)]||cd(a.slice(0,29))!==a[29])return null;
    const fr=a.slice(2,5)==='FRA'; return{kind:'doc',type:'Driving licence',title:'Driving licence '+a.slice(2,5),raw:a,valid:true,weak:true,fields:[['Type','Driving licence'],['Issued by',land(a.slice(2,5))],fr?['Licence no.',a.slice(5,14).replace(/</g,'')]:['Licence data',a.slice(5,29).replace(/<+/g,' ').trim()],fr&&['Expires',yymmdd(a.slice(15,21))],fr&&['Surname starts',a.slice(21,29).replace(/</g,' ').trim()],['Check digits','Correct']].filter(Boolean)};
  }
  return null;
}

/* ── Digital seals: ICAO VDS (binary), VDS-NC (JSON), IDB (RDB1/NDB1) ── */
const c40=b=>{let s='',sh=0;const put=v=>{if(sh===1){s+=String.fromCharCode(v);sh=0}else if(v<3)sh=v===0?1:0;else s+=v===3?' ':v<14?String(v-4):String.fromCharCode(v+51)};
  for(let i=0;i<b.length;i+=2){if(b[i]===0xFE){s+=String.fromCharCode(b[i+1]-1);break}if(i+1>=b.length)break;const v=b[i]*256+b[i+1]-1,u=[v/1600|0,(v/40|0)%40,v%40];if(i+2>=b.length&&u[2]===0){put(u[0]);put(u[1])}else u.forEach(put)}return s.replace(/\0/g,'')};
const hex=b=>[...b].map(x=>x.toString(16).padStart(2,'0')).join('');
const date3=b=>{const s=String(b[0]*65536+b[1]*256+b[2]).padStart(8,'0');return nice(+s.slice(4),+s.slice(0,2),+s.slice(2,4))||s};
const tlv=(b,der=true)=>{const out=[];let i=0;while(i+1<b.length){const t=b[i++];let l=b[i++];if(der&&l>127){let k=l&127;if(k>4)break;l=0;while(k--)l=l*256+b[i++]}if(i+l>b.length)throw Error('cut off');out.push([t,b.subarray(i,i+l)]);i+=l}return out};
const utf=b=>new TextDecoder().decode(b), txt=b=>c40(b).trim();
const mrzText=s=>{s=s.replace(/ /g,'<');const n=s.length>=86?44:s.length>72?30:36,t=n===44?88:n===30?90:72;s=s.padEnd(t,'<').slice(0,t);const l=[];for(let i=0;i<t;i+=n)l.push(s.slice(i,i+n));return l};
const addMrz=(b,out)=>{const l=mrzText(c40(b)),m=mrz(l);if(m){out.push(...m.fields.filter(f=>f[0]!=='Type'&&f[0]!=='Issued by'));out.person=m.title}else out.push(['MRZ',l.join('\n')])};
const VDS={'5d01':['Visa',{1:'MRZ',2:'MRZ',3:['Entries',b=>b[0]||'Multiple'],4:['Stay',b=>`${b[0]} days, ${b[1]} months, ${b[2]} years`],5:'Passport no.',6:['Visa type',hex],7:['Extra data',hex]}],'5e03':['Emergency travel document',{2:'MRZ'}],fd02:['Arrival attestation (Germany)',{2:'MRZ',3:'AZR no.'}],f908:['Address sticker, ID card',{1:'Document no.',2:'Municipality code',3:'Address'}],f90c:['Address sticker, residence permit',{1:'Document no.',2:'Municipality code',3:'Address'}],f80a:['Address sticker, passport',{1:'Document no.',2:'Municipality code',3:'Postal code'}],fb06:['Residence permit',{2:'MRZ',3:'Passport no.'}],fc04:['Social insurance card',{1:'Insurance no.',2:['Surname',utf],3:['First name',utf],4:['Birth name',utf]}],fa06:['Supplementary sheet',{4:'MRZ',5:'Sheet no.'}]};
const UNSIGNED='Checking';
const stamp=b=>{const s=String(b[0]*65536+b[1]*256+b[2]).padStart(8,'0');return Date.UTC(+s.slice(4),+s.slice(0,2)-1,+s.slice(2,4))||0};
function vds(b){
  if(b?.[0]!==0xDC||b.length<20||(b[1]!==2&&b[1]!==3))return null;
  try{ let p=4,sig,cert; const v4=b[1]===3;
    if(v4){const h=c40(b.subarray(4,8));sig=h.slice(0,4);const n=parseInt(h.slice(4,6),16),w=Math.ceil(n/3)*2;cert=c40(b.subarray(8,8+w)).slice(0,n);p=8+w}else{const h=c40(b.subarray(4,10));sig=h.slice(0,4);cert=h.slice(4);p=10}
    const ref=hex(b.subarray(p+6,p+8)),[name,tags]=VDS[ref]||['Unknown type '+ref,{}],out=[['Type',name],['Issued by',land(c40(b.subarray(2,4)))]];
    const rest=b.subarray(p+8); let cut=0; while(cut<rest.length&&rest[cut]!==0xFF){let l=rest[cut+1],h=2;if(v4&&l>127){const k=l&127;l=0;for(let j=0;j<k;j++)l=l*256+rest[cut+2+j];h+=k}cut+=h+l}
    for(const[t,v]of tlv(rest.subarray(0,cut),v4)){const d=tags[t];if(d==='MRZ')addMrz(v,out);else if(Array.isArray(d))out.push([d[0],String(d[1](v))]);else out.push(d?[d,txt(v)]:['Field '+t,/^[A-Z0-9 ]+$/.test(txt(v))?txt(v):hex(v)])}
    out.push(['Issued',date3(b.subarray(p,p+3))],['Signed on',date3(b.subarray(p+3,p+6))],['Signer',sig+' '+cert],['Signature',cut<rest.length?UNSIGNED:'Missing']);
    const at=p+8+cut; let check=null; if(cut<rest.length){const q=tlv(b.subarray(at))[0];check={kind:'vds',data:b.slice(0,at),sig:q[1].slice(),signer:sig,ref:cert,when:stamp(b.subarray(p+3,p+6))}}
    return{kind:'seal',type:'Digital seal (VDS)',title:out.person||name,fields:out,raw:hex(b),check};
  }catch{return{kind:'seal',type:'Digital seal (VDS)',title:'Damaged or unknown seal',fields:[['Type','VDS'],['Problem','The content could not be split into fields']],raw:hex(b)}}
}
const b32=s=>{const A='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567',o=[];let v=0,n=0;for(const c of s.replace(/=+$/,'')){const i=A.indexOf(c);if(i<0)throw Error('base32');v=(v<<5|i)&0xFFFF;n+=5;if(n>=8){n-=8;o.push(v>>n&255)}}return Uint8Array.from(o)};
const inflate=async b=>{for(const f of['deflate','deflate-raw'])try{return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream(f))).arrayBuffer())}catch{}throw Error('zip')};
const IDB={1:'Visa',2:'Emergency travel document',3:'Proof of testing',4:'Proof of vaccination',5:'Proof of recovery',6:'Digital travel authorisation',7:'MRZ',8:'MRZ',9:'Card access number (CAN)',10:'Chip access data',128:'FACE',129:'MRZ',130:'Document reference',131:'AZR no.',132:'DATE',133:'Document no.',134:'National document type'};
async function idb(s){
  const m=s.match(/^[RN]DB1([A-Z])([A-Z2-7]+=*)$/); if(!m)return null; const f=(m[1].charCodeAt(0)-65)&3,signed=f&1;
  try{ let b=b32(m[2]); if(f&2)b=await inflate(b); const out=[['Type','ICAO barcode (IDB)'],['Issued by',land(c40(b.subarray(0,2)))]]; let face=null,sig=null,own=null,bio=false,upto=0; { let i=signed?12:2; while(i+1<b.length&&b[i]!==0x7F&&b[i]!==0x7E){let l=b[i+1],h=2;if(l>127){const k=l&127;l=0;for(let j=0;j<k;j++)l=l*256+b[i+2+j];h+=k}i+=h+l} upto=i }
    for(const[t,v]of tlv(b.subarray(signed?12:2))){ if(t===0x7F)sig=v.slice();if(t===0x7E)own=v.slice(); if(t!==0x61)continue;
      for(const[k,w]of tlv(v)){const d=IDB[k]; if(d==='MRZ')addMrz(w,out); else if(d==='FACE'){bio=true;const jpg=w[0]===0xFF&&w[1]===0xD8,webp=w[0]===0x52&&w[1]===0x49;if(jpg||webp)face='data:image/'+(jpg?'jpeg':'webp')+';base64,'+btoa(String.fromCharCode(...w));out.push(['Face image',w.length+' bytes'+(face?'':', in a format this app cannot draw')])}
        else if(d==='DATE')out.push(['Expires',date3(w.subarray(1))]); else if([9,130,131,133].includes(k))out.push([d,txt(w)]); else out.push([d||'Field '+k,hex(w)]) }}
    if(signed)out.push(['Signed on',date3(b.subarray(9,12))],['Certificate',hex(b.subarray(3,8))]); out.push(['Signature',sig?UNSIGNED:'This barcode is not signed']);
    const type=bio?'Digital seal with face image':'Digital seal (IDB)'; return{kind:'seal',type,title:out.person||(out.find(x=>x[0].startsWith('Card access'))?.[1]?'CAN '+out.find(x=>x[0].startsWith('Card access'))[1]:type),fields:out,raw:s,face,check:signed&&sig?{kind:'idb',data:b.slice(0,upto),sig,ref:hex(b.subarray(3,8)),own,when:stamp(b.subarray(9,12))}:null};
  }catch{return{kind:'seal',type:'Digital seal (IDB)',title:'Damaged or unknown seal',fields:[['Type','IDB'],['Problem','The content could not be decoded']],raw:s}}
}
function vdsnc(s){try{const j=JSON.parse(s),d=j.data;if(!d?.hdr||!d.msg)return null;const out=[['Type','VDS-NC'+({'icao.test':', proof of testing','icao.vacc':', proof of vaccination'}[d.hdr.t]||' '+(d.hdr.t||''))],['Issued by',land(d.hdr.is||'')]];
  const walk=(o,p)=>{for(const[k,v]of Object.entries(o)){const q=p?p+' '+k:k;v&&typeof v==='object'?walk(v,q):out.push([({n:'Name',dob:'Born',sex:'Sex',i:'Document no.',dt:'Document type',uvci:'Certificate no.'}[k])||q,String(v)])}};walk(d.msg,'');out.push(['Signature',j.sig?UNSIGNED:'Missing']);
  return{kind:'seal',type:'Digital seal (VDS-NC)',title:out.find(x=>x[0]==='Name')?.[1]||'VDS-NC',fields:out,raw:s,check:{kind:'nc',json:j}}}catch{return null}}

/* ── Everything else a barcode can hold ── */
const AI={'01':'GTIN','02':'Contained GTIN','00':'SSCC','10':'Batch','11':'Produced','13':'Packed','15':'Best before','17':'Expires','21':'Serial no.','30':'Count','37':'Count','240':'Product ID','241':'Customer part no.','400':'Order no.','414':'Location','415':'Pay to','8005':'Price per unit','8020':'Payment ref.','710':'Reimbursement no. (DE)','711':'Reimbursement no. (FR)'};
const FMT={'QRCode':'QR Code','MicroQRCode':'Micro QR Code','rMQRCode':'rMQR Code','DataMatrix':'Data Matrix','Aztec':'Aztec','MaxiCode':'MaxiCode','PDF417':'PDF417','Code39':'Code 39','Code93':'Code 93','Code128':'Code 128','Codabar':'Codabar','DataBar':'DataBar','DataBarExpanded':'DataBar Expanded','DataBarLimited':'DataBar Limited','DXFilmEdge':'DX Film Edge','ITF':'ITF','EAN-13':'EAN-13','EAN-8':'EAN-8','UPC-A':'UPC-A','UPC-E':'UPC-E'};
// Driving licences and ID cards of the US and Canada (AAMVA card design standard, versions 0 to 10)
const IIN={636000:'Virginia',636001:'New York',636002:'Massachusetts',636003:'Maryland',636004:'North Carolina',636005:'South Carolina',636006:'Connecticut',636007:'Louisiana',636008:'Montana',636009:'New Mexico',636010:'Florida',636011:'Delaware',636012:'Ontario',636013:'Nova Scotia',636014:'California',636015:'Texas',636016:'Newfoundland and Labrador',636017:'New Brunswick',636018:'Iowa',636019:'Guam',636020:'Colorado',636021:'Arkansas',636022:'Kansas',636023:'Ohio',636024:'Vermont',636025:'Pennsylvania',636026:'Arizona',636028:'British Columbia',636029:'Oregon',636030:'Missouri',636031:'Wisconsin',636032:'Michigan',636033:'Alabama',636034:'North Dakota',636035:'Illinois',636036:'New Jersey',636037:'Indiana',636038:'Minnesota',636039:'New Hampshire',636040:'Utah',636041:'Maine',636042:'South Dakota',636043:'District of Columbia',636044:'Saskatchewan',636045:'Washington',636046:'Kentucky',636047:'Hawaii',636048:'Manitoba',636049:'Nevada',636050:'Idaho',636051:'Mississippi',636052:'Rhode Island',636053:'Tennessee',636054:'Nebraska',636055:'Georgia',636058:'Oklahoma',636059:'Alaska',636060:'Wyoming',636061:'West Virginia',636062:'Virgin Islands',604426:'Prince Edward Island',604427:'American Samoa',604428:'Québec',604429:'Yukon',604430:'Northern Mariana Islands',604431:'Puerto Rico',604432:'Alberta',604433:'Nunavut',604434:'Northwest Territories'};
function aamva(t){
  const head=t.match(/(?:ANSI |AAMVA)\s*(\d{6})(\d{2})?/)||[],v={},can0=/^(636012|636013|636016|636017|636028|636044|636048|604426|604428|604429|604432|604433|604434)$/.test(head[1]||'');
  const body=t.replace(/^[\s\S]*?(?:ANSI |AAMVA)\s*\d{6,12}((?:(?:DL|ID|EN|Z[A-Z])\d{8})+)?/,''), id=/^ID/.test(body)&&!/(^|[\n\r])DL/.test(body);
  for(let l of body.split(/[\n\r\x1c-\x1f]+/)){l=l.replace(/^(DL|ID|EN|Z[A-Z])(?=[DZP][A-Z]{2})/,'');const k=l.slice(0,3),x=l.slice(3).replace(/\s+/g,' ').trim();if(/^[DZP][A-Z]{2}$/.test(k)&&x&&!(k in v))v[k]=x}
  const none=x=>/^(NONE|unavl|unavail|N\/A|N)$/i.test(x||'')?'':x||'', can=v.DCG?v.DCG==='CAN':can0;
  const date=s=>{const d=(s||'').replace(/\D/g,'');if(d.length!==8)return none(s);const y=+d.slice(0,4),iso=y>1900&&y<2150&&+d.slice(4,6)<13&&+d.slice(4,6)>0;return(iso&&(can||+d.slice(0,2)>12)?nice(y,+d.slice(4,6),+d.slice(6)):nice(+d.slice(4),+d.slice(0,2),+d.slice(2,4)))||nice(y,+d.slice(4,6),+d.slice(6))||s};
  let sur=v.DCS||v.DAB||'',first=v.DAC||'',mid=none(v.DAD);
  if(!first&&v.DCT)[first,mid='']=v.DCT.split(/[, ]+(.*)/).map(s=>(s||'').replace(/,/g,' ').trim());
  if(!sur&&v.DAA){const n=v.DAA.split(',').map(s=>s.trim());if(n.length>1)[sur,first,mid='']=[n[0],n[1],n.slice(2).join(' ')];else{const w=v.DAA.split(' ');first=w[0];sur=w.at(-1);mid=w.slice(1,-1).join(' ')}}
  const tall=(v.DAU||'').match(/(\d+)\s*(in|cm)?/i), height=tall?(/cm/i.test(tall[2]||'')||can&&+tall[1]>99?+tall[1]+' cm':(+tall[1]>99?+tall[1].slice(0,1)*12+ +tall[1].slice(1):+tall[1])).toString().replace(/^(\d+)$/,(_,i)=>`${i/12|0}′ ${i%12}″ (${Math.round(i*2.54)} cm)`):'';
  const EYE={BLK:'Black',BLU:'Blue',BRO:'Brown',GRY:'Grey',GRN:'Green',HAZ:'Hazel',MAR:'Maroon',PNK:'Pink',DIC:'Two colours'}, zip=(v.DAK||'').replace(/\s/g,'').replace(/^(\d{5})0{4}$/,'$1').replace(/^(\d{5})(\d{4})$/,'$1-$2').replace(/^([A-Z]\d[A-Z])(\d[A-Z]\d).*$/,'$1 $2');
  return{can,id,title:[first,mid,sur].filter(Boolean).join(' ')||v.DAQ||'Licence',fields:[[id?'Card no.':'Licence no.',v.DAQ],['Issued by',IIN[head[1]]||v.DAJ],['Surname',sur],['First name',first],['Middle name',mid],['Suffix',none(v.DCU)],['Born',date(v.DBB)],['Expires',date(v.DBA)],['Issued',date(v.DBD)],['Sex',{1:'Male',2:'Female',9:'Not specified',M:'Male',F:'Female'}[v.DBC]],['Address',[v.DAG,none(v.DAH),v.DAI,[v.DAJ,zip].filter(Boolean).join(' ')].filter(Boolean).join(', ')],['Class',none(v.DCA||v.DAR)],['Restrictions',none(v.DCB||v.DAS)],['Endorsements',none(v.DCD||v.DAT)],['Height',height],['Eyes',EYE[v.DAY]||v.DAY],['Organ donor',v.DDK==='1'?'Yes':''],['Document ID',v.DCF]]}}

async function code(r){
  const t=r.text||'',f=FMT[r.format]||r.format,b=r.bytes; const seal=vds(b)||vdsnc(t)||await idb(t.trim()); if(seal){seal.fields.push(['Barcode',f]);return seal}
  const mk=(type,title,fields=[],x={})=>({kind:'code',type,title,raw:t||hex(b||[]),fields:[['Content',type],...fields.filter(v=>v&&v[1]),['Barcode',f]],...x}); let m;
  if(/^\s*@[\s\x1c-\x1f]*(ANSI |AAMVA)/.test(t)){const L=aamva(t);return{...mk('Driving licence ('+(L.can?'Canada':'US')+')',L.title,L.fields),kind:'doc',type:L.id?'ID card (US/Canada)':'Driving licence (US/Canada)'}}
  if(m=t.match(/^"?(\d{11})[@"]([^@"]+)[@"]([^@"]+)[@"]([MFX])[@"](\d{6,9})[@"]([A-Z])[@"](\d\d)[\/-](\d\d)[\/-](\d{4})[@"](\d\d)[\/-](\d\d)[\/-](\d{4})/))return{...mk('National ID (Argentina)',m[3]+' '+m[2],[['Document no.',m[5]],['Surname',m[2]],['Given names',m[3]],['Sex',SEX[m[4]]],['Born',nice(+m[9],+m[8],+m[7])],['Issued',nice(+m[12],+m[11],+m[10])],['Process no.',m[1]]]),kind:'doc',type:'ID card'}
  if(/^SPC\r?\n/.test(t)){const l=t.split(/\r?\n/);return mk('Swiss QR bill',(l[18]?l[19]+' '+l[18]:l[19]+', open amount')+' to '+l[5],[['Pay to',l[5]],['IBAN',l[3].replace(/(.{4})/g,'$1 ').trim()],['Address',[l[6],l[7],l[8],l[9]].filter(Boolean).join(' ')],['Amount',l[18]?l[19]+' '+l[18]:'Open'],['Payer',l[21]],['Reference',l[28]],['Message',l[29]]])}
  if(/^BCD\r?\n/.test(t)){const l=t.split(/\r?\n/);return mk('SEPA payment',(l[7]||'Payment')+' to '+l[5],[['Pay to',l[5]],['IBAN',l[6]],['BIC',l[4]],['Amount',l[7]],['Reference',l[9]||l[10]]])}
  if(/^https?:\/\//i.test(t)){let h=t;try{h=new URL(t).hostname}catch{}return mk('Web link',h,[['Address',t]],{url:t})}
  if(/^WIFI:/i.test(t)){const g=k=>(t.match(new RegExp('[:;]'+k+':((?:\\\\.|[^;])*)'))||[])[1]?.replace(/\\(.)/g,'$1');return mk('Wi-Fi',g('S')||'Wi-Fi',[['Network',g('S')],['Password',g('P')],['Security',g('T')]])}
  if(/^BEGIN:VCARD/i.test(t)){const g=k=>(t.match(new RegExp('^(?:item\\d\\.)?'+k+'[^:\\n]*:(.*)$','mi'))||[])[1]?.trim();return mk('Contact',g('FN')||g('N')||'Contact',[['Name',g('FN')||g('N')],['Company',g('ORG')],['Phone',g('TEL')],['Email',g('EMAIL')],['Website',g('URL')]])}
  if(m=t.match(/^MECARD:.*?N:([^;]*)/i))return mk('Contact',m[1],[['Phone',(t.match(/TEL:([^;]*)/)||[])[1]],['Email',(t.match(/EMAIL:([^;]*)/)||[])[1]]]);
  if(/BEGIN:VEVENT/i.test(t)){const g=k=>(t.match(new RegExp('^'+k+'[^:\\n]*:(.*)$','mi'))||[])[1]?.trim();return mk('Calendar event',g('SUMMARY')||'Event',[['Starts',g('DTSTART')],['Ends',g('DTEND')],['Where',g('LOCATION')]])}
  if(m=t.match(/^(mailto|tel|sms|smsto|geo):(.*)/is)){const y={mailto:'Email address',tel:'Phone number',sms:'Text message',smsto:'Text message',geo:'Location'}[m[1].toLowerCase()];return mk(y,m[2].split('?')[0],[[y,m[2]]])}
  if(/^M\d[A-Z /-]{20}[E ]/.test(t)&&t.length>=58)return mk('Boarding pass',t.slice(2,22).trim()+', '+t.slice(30,33)+' to '+t.slice(33,36),[['Passenger',t.slice(2,22).trim()],['Booking',t.slice(23,30).trim()],['From',t.slice(30,33)],['To',t.slice(33,36)],['Flight',t.slice(36,39).trim()+' '+(+t.slice(39,44).replace(/\D/g,'')||'')],['Seat',t.slice(48,52).replace(/^0+/,'')]]);
  if(/^\((\d{2,4})\)/.test(t)){const p=[...t.matchAll(/\((\d{2,4})\)([^(]*)/g)].map(([,a,v])=>{const k=AI[a]||(/^31\d/.test(a)?'Net weight, kg':/^39\d/.test(a)?'Price':'Field '+a);if(/^1[1-7]$/.test(a)&&/^\d{6}$/.test(v))v=v.endsWith('00')?v.slice(2,4)+'/20'+v.slice(0,2):yymmdd(v);else if(/^3[19]\d\d$/.test(a))v=String(+v/10**+a[3]);return[k,v]});return mk('Product label (GS1)',p[0][0]+' '+p[0][1],p)}
  if(r.format==='EAN-13'&&/^97[89]/.test(t))return mk('Book',t,[['ISBN',t]]);
  if(/^(EAN|UPC)/.test(r.format)){const g=t.replace(/\D/g,'');return mk('Product',g,[['Product no.',g],/^76/.test(g)&&g.length===13&&['Registered in','Switzerland'],r.format==='EAN-13'&&g[0]==='0'&&['As UPC-A',g.slice(1)]].filter(Boolean))}
  if(r.format==='DXFilmEdge')return mk('Film roll',t,[['DX number',t]]);
  if(!t&&b?.length)return mk('Binary data',b.length+' bytes',[['Size',b.length+' bytes']]);
  return mk(/^\d+$/.test(t)?'Number':'Text',t.split('\n')[0].slice(0,80),[['Value',t]]);
}
