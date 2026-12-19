import type {El,Tool} from './PlanStudio';
import {TOOLS,uid,snap,clamp} from './PlanStudio';

/* Natural-language command engine for Plan Studio.
   Deterministic local parser — understands add/remove/move/rotate/resize/
   recolour/clear/count verbs, named catalogue machines, and positional
   phrases like "near the door", "top-left corner", "at 4,3". */

const NUMS:Record<string,number>={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6,another:1};
const COLORS:Record<string,string>={red:'#c24a3b',green:'#0b8218',blue:'#2a7ab0',yellow:'#d8a812',orange:'#c96a3a',grey:'#8b98a3',gray:'#8b98a3',steel:'#6e8595',brown:'#7a6a52',white:'#eef2ef',black:'#2c3833',dark:'#3d4a42',cream:'#e9e2d0'};
const ALIAS:Record<string,string>={mill:'machine',lathe:'machine',press:'machine',drill:'machine',extruder:'machine',mixer:'machine',crusher:'machine',desk:'office',room:'room',wall:'wall',door:'door',entrance:'door',gate:'door',window:'window',socket:'socket',outlet:'socket',plug:'socket',wire:'wiring',wiring:'wiring',cable:'cable',light:'light',lights:'light',lamp:'light',board:'db','db':'db',pipe:'pipe',pipes:'pipe',water:'water',tap:'water',tank:'tank',silo:'silo',fan:'fan',blower:'blower',compressor:'compressor',duct:'duct','air duct':'duct',bench:'bench',table:'workstation',workstation:'workstation','work station':'workstation',exit:'exit','emergency exit':'exit',sign:'sign',arrow:'arrow',path:'path',footpath:'path',walkway:'path',label:'label',text:'label','temperature':'temp','temp':'temp','temp zone':'temp','heat zone':'temp',beam:'beam','steel beam':'beam',column:'column',pillar:'column',wood:'wood',timber:'wood',roof:'roof',office:'office',elevation:'elev','ppe':'ppe','crew point':'ppe','first aid':'ppe',machine:'machine','generator':'machine',note:'plan','plan note':'plan'};

const tok=(s:string)=>s.toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w&&!['the','a','an','of','to','in','on','and','it','that','this','please','can','you','me'].includes(w));

function scoreTool(words:string[],t:Tool){const tn=tok(t.name+' '+t.kind);let s=0;for(const w of words)if(tn.includes(w))s+=w.length>3?2:1;return s}
function bestTool(phrase:string,catalogue:Tool[]):Tool|null{
 const words=tok(phrase);
 // alias match on phrase substrings, longest first
 const ph=' '+phrase.toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ')+' ';
 let aliasHit:Tool|null=null;let best=0;
 for(const[a,k]of Object.entries(ALIAS).sort((x,y)=>y[0].length-x[0].length))if(ph.includes(' '+a+' ')){const t=[...catalogue,...TOOLS].find(t=>t.kind===k);if(t&&a.length>best){best=a.length;aliasHit=t}}
 const scored=[...catalogue,...TOOLS].map(t=>({t,s:scoreTool(words,t)})).sort((a,b)=>b.s-a.s);
 if(aliasHit&&scored[0]?.s<=best)return aliasHit;
 return scored[0]?.s>0?scored[0].t:aliasHit;
}
function scoreEl(words:string[],e:El){const tn=tok(e.label+' '+e.kind);let s=0;for(const w of words)if(tn.includes(w))s+=w.length>3?2:1;return s}
function bestEl(phrase:string,items:El[]){const words=tok(phrase).filter(w=>!['near','next','beside','left','right','top','bottom','corner','center','centre','behind','front','back','side','wall','of'].includes(w));const scored=items.map(e=>({e,s:scoreEl(words,e)})).sort((a,b)=>b.s-a.s);return scored[0]?.s>0?scored[0].e:null}

function pos(phrase:string,items:El[],L:number,W:number):{x:number;y:number}{
 const p=phrase.toLowerCase();
 const at=p.match(/at\s+(\d+(?:\.\d+)?)[,\s]+(\d+(?:\.\d+)?)/);if(at)return{x:clamp(Number(at[1]),0,L),y:clamp(Number(at[2]),0,W)};
 const near=p.match(/(?:near|next to|beside|by|behind|in front of)\s+(?:the\s+)?([a-z0-9 ]+)/);if(near){const t=bestEl(near[1],items);if(t){const side=/left/.test(p)?-1:/right|in front/.test(p)?1:/behind|above|north/.test(p)?0:1;const dy=/behind|above|north/.test(p)?-1:1;return{x:clamp(side?t.x+t.w+.6:t.x+t.w/2-.6,0,L),y:clamp(side?t.y+t.d/2:t.y+t.d*dy- .4,0,W)}}}
 if(/top.?left|left.{0,6}top|back.?left/.test(p))return{x:L*.18,y:W*.16};
 if(/top.?right|right.{0,6}top|back.?right/.test(p))return{x:L*.82,y:W*.16};
 if(/bottom.?left|left.{0,6}(bottom|front)|front.?left/.test(p))return{x:L*.18,y:W*.84};
 if(/bottom.?right|right.{0,6}(bottom|front)|front.?right/.test(p))return{x:L*.82,y:W*.84};
 if(/left|west/.test(p))return{x:L*.12,y:W/2};
 if(/right|east/.test(p))return{x:L*.88,y:W/2};
 if(/top|back|north|far/.test(p))return{x:L/2,y:W*.15};
 if(/bottom|front|south/.test(p))return{x:L/2,y:W*.85};
 return{x:L/2,y:W/2};
}

function mk(t:Tool,x:number,y:number,label?:string):El{return{id:uid(),kind:t.kind,x:snap(clamp(x-t.w/2,0,60)),y:snap(clamp(y-t.d/2,0,60)),w:t.w,d:t.d,h:t.h,rot:0,color:t.color,label:label||t.name,kw:t.kw,line:t.line}}

export function runCommand(input:string,items:El[],catalogue:Tool[],L:number,W:number):{items:El[];reply:string;sel?:string}{
 const q=input.trim();const low=q.toLowerCase();
 if(!q)return{items,reply:''};
 if(/^(help|what can)/.test(low))return{items,reply:'Try: "add a compressor near the door" · "place 3 lights along the top wall" · "move the mill to the centre" · "paint the tank blue" · "resize the office to 4 by 3" · "rotate the workstation 90" · "remove the fan" · "what is missing"'};
 if(/missing|check|review|problems|issues/.test(low))return{items,reply:'__checks__'};
 if(/clear (everything|all|the (canvas|plan|layout))|start over|reset/.test(low))return{items:[],reply:'Cleared the canvas. Say "add a room 12 by 8" to start again.'};
 // remove
 const rm=low.match(/^(remove|delete|take out|get rid of)\s+(?:the\s+|a\s+|an\s+)?(.+)/);
 if(rm){if(/all|everything/.test(rm[2]))return{items:[],reply:'Cleared everything.'};const t=bestEl(rm[2],items);if(!t)return{items,reply:`I can't find "${rm[2].trim()}" in the layout.`};return{items:items.filter(i=>i.id!==t.id),reply:`Removed ${t.label}.`}}
 // move
 const mv=low.match(/^(?:move|shift|drag|put|reposition)\s+(?:the\s+|a\s+|an\s+)?(.+?)\s+(?:to|near|into|towards)\s+(.+)/);
 if(mv&&!bestTool(mv[1],catalogue)){const t=bestEl(mv[1],items);if(!t)return{items,reply:`I can't find "${mv[1].trim()}" to move.`};const p=pos(mv[2],items,L,W);return{items:items.map(i=>i.id===t.id?{...i,x:snap(clamp(p.x-i.w/2,0,L)),y:snap(clamp(p.y-i.d/2,0,W))}:i),reply:`Moved ${t.label}.`,sel:t.id}}
 // rotate
 const ro=low.match(/rotate\s+(?:the\s+|a\s+|an\s+)?(.+?)(?:\s+by)?\s*(\d+)?(?:\s*deg(?:ree)?s?)?$/);
 if(ro&&/rotate|turn|spin/.test(low)){const t=bestEl(ro[1],items);if(t){const deg=Number(ro[2]||'90');return{items:items.map(i=>i.id===t.id?{...i,rot:(i.rot+deg)%360}:i),reply:`Rotated ${t.label} by ${deg}°.`,sel:t.id}}}
 // resize — "resize the office to 4 by 3" / "make the room bigger"
 const rs=low.match(/(?:resize|set|make)\s+(?:the\s+|a\s+|an\s+)?(.+?)\s+(?:to\s+)?(\d+(?:\.\d+)?)\s*(?:by|x|×)\s*(\d+(?:\.\d+)?)/);
 if(rs){const t=bestEl(rs[1],items)||bestTool(rs[1],catalogue)&&null;if(t)return{items:items.map(i=>i.id===t.id?{...i,w:Number(rs[2]),d:Number(rs[3])}:i),reply:`Resized ${t.label} to ${rs[2]} × ${rs[3]} m.`,sel:t.id}}
 const bg=low.match(/make\s+(?:the\s+)?(.+?)\s+(bigger|smaller|wider|taller|shorter)/);if(bg){const t=bestEl(bg[1],items);if(t){const f=bg[2]==='bigger'||bg[2]==='wider'?1.3:.7;const p:Partial<El>=bg[2]==='taller'?{h:t.h*1.3}:bg[2]==='shorter'?{h:Math.max(.1,t.h*.7)}:{w:t.w*f,d:t.d*f};return{items:items.map(i=>i.id===t.id?{...i,...p}:i),reply:`Made ${t.label} ${bg[2]}.`,sel:t.id}}}
 // recolour
 const cl=low.match(/(?:paint|colour|color|make)\s+(?:the\s+|a\s+|an\s+)?(.+?)\s+(\w+)$/);const colWord=cl&&COLORS[cl[2]];
 if(colWord&&cl){const t=bestEl(cl[1],items);if(t)return{items:items.map(i=>i.id===t.id?{...i,color:colWord}:i),reply:`Painted ${t.label} ${cl[2]}.`,sel:t.id}}
 // add / place
 const ad=low.match(/^(?:add|place|put|drop|insert|build|install|create|draw|i (?:want|need)|give me|include)\s+(?:the\s+)?(.+)/);
 if(ad){const body=ad[1];const nm=body.match(/^(\d+|a|an|one|two|three|four|five|six|another)\s+(.+)/);
  const count=nm?(NUMS[nm[1]]||Number(nm[1])||1):1;const objPhrase=nm?nm[2]:body;
  // split position phrase off the object phrase
  const pm=objPhrase.match(/^(.*?)\s+(at\s+\d|near\s+|next to|beside|in the|on the|to the|behind|by the|along)/);
  const obj=pm?pm[1]:objPhrase;const where=pm?objPhrase.slice(pm[1].length):'';
  const t=bestTool(obj,catalogue);
  if(!t)return{items,reply:`I don't know "${obj.trim()}". I know machines from the catalogue plus rooms, walls, doors, windows, sockets, wiring, lights, pipes, tanks, fans, blowers, compressors, ducts, workstations, benches, offices, beams, columns, signs, exits, footpaths, labels and temp zones.`};
  const added:El[]=[];const base=pos(where||'center',items,L,W);
  for(let i=0;i<Math.min(count,12);i++){const isCat=catalogue.some(c=>c.name===t.name&&c.cat==='Catalogue');const e=mk(t,base.x+(i%3)*(t.w+.8),base.y+Math.floor(i/3)*(t.d+.8),isCat?t.name:undefined);added.push(e)}
  return{items:[...items,...added],reply:`Placed ${count>1?count+' × ':''}${t.name}${where?' '+where.trim():''}.`,sel:added[0].id}}
 return{items,reply:'I didn\'t understand. Try "add a tank near the wall", "move the mill to the centre", "rotate the door 90", "paint the machine blue" or "help" for more examples.'};
}
