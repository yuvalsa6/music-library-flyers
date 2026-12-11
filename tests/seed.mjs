/* Seeds the Firebase emulator with a synthetic demo library (never real data).
   Library code DEMO-DEMO-DEMO, project demo-lib. 24 songs with generated tones, stored as audio chunks like the app does. */
const BASE='http://127.0.0.1:8080/v1/projects/demo-lib/databases/(default)/documents/libs/DEMO-DEMO-DEMO/';
const H={'Authorization':'Bearer owner','Content-Type':'application/json'};
const val=v=>v===null?{nullValue:null}:typeof v==='boolean'?{booleanValue:v}:typeof v==='number'?(Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v}):typeof v==='string'?{stringValue:v}:v instanceof Uint8Array?{bytesValue:Buffer.from(v).toString('base64')}:Array.isArray(v)?{arrayValue:{values:v.map(val)}}:{mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,val(x)]))}};
async function put(path,obj){const r=await fetch(BASE+path,{method:'PATCH',headers:H,body:JSON.stringify({fields:Object.fromEntries(Object.entries(obj).map(([k,x])=>[k,val(x)]))})});if(!r.ok)throw new Error(path+' '+r.status+' '+await r.text())}
function wav(sec,freq){const sr=8000,n=sr*sec,b=Buffer.alloc(44+n);b.write('RIFF',0);b.writeUInt32LE(36+n,4);b.write('WAVE',8);b.write('fmt ',12);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr,28);b.writeUInt16LE(1,32);b.writeUInt16LE(8,34);b.write('data',36);b.writeUInt32LE(n,40);for(let i=0;i<n;i++)b[44+i]=128+Math.round(40*Math.sin(2*Math.PI*freq*i/sr));return new Uint8Array(b)}
const cats=['לאומית','בוגרת','11-16'],teams=['יעל ומיקה','מאיה וקרן','אורן וטלי','גילעד וגל','רוני ושירז','תמר וגיל'],kinds=['באלאנס','טמפ','שלישי','רביעייה'];
const t0=Date.UTC(2026,10,1);
await put('state/main',{cats,teams:teams.slice(),folders:cats.flatMap(c=>teams.slice(0,3).map(t=>c+'||'+t)),forder:{}});
for(let i=0;i<24;i++){const id='seed'+String(i).padStart(2,'0')+'x'+(1000+i).toString(36),cat=cats[i%3],team=teams[i%6],name=team+' '+kinds[i%4],sec=4,d=wav(sec,220+i*20);
  await put('audio/'+id+'_0',{d});
  await put('items/'+id,{id,name,cat,sub:i%2?team:'',added:t0+i*60000,dur:sec,ac:1,ch:d.length,cf:'b',ext:'wav',mime:'audio/wav',by:'בדיקה'})}
console.log('seeded 24 songs');
