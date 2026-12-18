import {useEffect,useState} from 'react';
import {Link,useParams} from 'react-router-dom';
import {ArrowLeft,Factory,Printer,Zap,Droplets,Users,Package,Truck,Wrench,ClipboardList,MapPin,ShieldCheck,Ruler} from 'lucide-react';
import {supabase,money} from './lib/supabase';

function parseDims(text:string|null|undefined):[number,number]|null{
 if(!text)return null;
 const nums=(String(text).match(/\d+(\.\d+)?/g)||[]).map(Number);
 if(nums.length<2)return null;
 let[l,w]=[nums[0],nums[1]];
 if(/mm|millimet/i.test(text)||l>60){l/=1000;w/=1000;}
 return[l,w];
}

function FloorPlan({project,items}:{project:any;items:any[]}){
 const pl=Number(project?.premises_length)||0,pw=Number(project?.premises_width)||0;
 const real=pl>0&&pw>0;
 const W=real?pl:16,H=real?pw:10;
 const units=items.flatMap(it=>{const d=parseDims(it.products?.dimensions)||[3,2];return Array.from({length:Math.min(6,Math.max(1,Number(it.quantity)||1))},(_,k)=>({name:it.products?.name||it.description||'Machine',idx:k,w:Math.max(.8,d[0]),h:Math.max(.6,d[1])}))});
 const rows=Math.ceil(units.length/3)||1;
 const inX=W*0.24,outX=W*0.78;
 return <svg className="plan-svg" viewBox={`0 0 ${W+1.6} ${H+1.2}`} role="img" aria-label="Indicative factory floor plan">
  <rect x={.8} y={.6} width={W} height={H} fill="#fdfefd" stroke="#0b211a" strokeWidth={.08}/>
  <rect x={1.15} y={.95} width={W-.7} height={H-.7} fill="none" stroke="#74a67c" strokeWidth={.04} strokeDasharray=".25 .18"/>
  <rect x={.8} y={.6} width={inX-.8} height={H} fill="#eef4ee" opacity={.75}/>
  <rect x={outX} y={.6} width={W+.8-outX} height={H} fill="#edf2f6" opacity={.8}/>
  <text x={(inX+.8)/2} y={H/2+.6} fontSize={.42} fontWeight={700} fill="#3d5a49" textAnchor="middle" transform={`rotate(-90 ${(inX+.8)/2} ${H/2+.6})`}>RAW MATERIALS IN</text>
  <text x={(outX+W+.8)/2} y={H/2+.6} fontSize={.42} fontWeight={700} fill="#3d5a49" textAnchor="middle" transform={`rotate(90 ${(outX+W+.8)/2} ${H/2+.6})`}>FINISHED GOODS OUT</text>
  <text x={(inX+outX)/2} y={1.35} fontSize={.4} fontWeight={800} letterSpacing={.12} fill="#5f7a6b" textAnchor="middle">PRODUCTION</text>
  {units.map((un,i)=>{const cols=Math.min(3,units.length),row=Math.floor(i/3),col=i%3,n=Math.min(cols,units.length-row*3);const cw=(outX-inX)/n;const cx=inX+cw*col+cw/2;const rowH=(H-2.6)/rows;const cy=1.9+rowH*row+rowH/2;const mw=Math.min(un.w,cw*.82),mh=Math.min(un.h,rowH*.8);
   return <g key={i}>
    <rect x={cx-mw/2} y={cy-mh/2} width={mw} height={mh} rx={.12} fill="#e7f0e8" stroke="#0b8218" strokeWidth={.06}/>
    <text x={cx} y={cy-.05} fontSize={.3} fontWeight={700} fill="#1c4a2a" textAnchor="middle">{un.name.length>26?un.name.slice(0,25)+'…':un.name}{un.idx>0?' #'+(un.idx+1):''}</text>
    <text x={cx} y={cy+.38} fontSize={.26} fill="#6c8973" textAnchor="middle">{un.w.toFixed(1)} × {un.h.toFixed(1)} m</text>
    <rect x={cx-.5} y={cy+mh/2+.35} width={1} height={.6} rx={.1} fill="#fff" stroke="#d4a017" strokeWidth={.06}/>
    <text x={cx} y={cy+mh/2+.82} fontSize={.24} fill="#a86c10" textAnchor="middle">OP</text>
    <rect x={cx+mw/2+.18} y={cy-.45} width={.9} height={.9} rx={.1} fill="#fff" stroke="#4668a0" strokeWidth={.06}/>
    <text x={cx+mw/2+.63} y={cy+.22} fontSize={.26} fill="#4668a0" textAnchor="middle">PWR</text>
   </g>})}
  <line x1={inX} y1={H*.62+.6} x2={outX} y2={H*.62+.6} stroke="#cbd9ce" strokeWidth={.05} strokeDasharray=".4 .3"/>
  <text x={(inX+outX)/2} y={H*.62+.45} fontSize={.28} fill="#9aa79e" textAnchor="middle">operator walkway</text>
  <text x={W/2+.8} y={H+1.05} fontSize={.36} fontWeight={700} fill="#435248" textAnchor="middle">{real?`Premises ${pl} × ${pw} m (to scale)`:'Indicative 16 × 10 m layout — site dimensions not on file'}</text>
 </svg>;
}

const stages=[['Site preparation','Floor condition, ventilation and access route confirmed; utilities position marked.'],['Utilities connection','Power supply, phase and water connections installed to machine specification.'],['Delivery & positioning','Equipment delivered to Harare site and positioned per the floor plan.'],['Installation & commissioning','Anchoring, connections, test run and safety checks signed off.'],['Operator training','Operators trained on setup, running, quality checks and daily maintenance.'],['Production start','First production run supervised; maintenance schedule activated.']];

export default function PlantDesign(){
 const{orderId}=useParams();
 const[order,setOrder]=useState<any>(null),[items,setItems]=useState<any[]>([]),[project,setProject]=useState<any>(null),[customer,setCustomer]=useState<any>(null);
 const[loading,setLoading]=useState(true),[denied,setDenied]=useState(false);
 useEffect(()=>{(async()=>{if(!supabase){setLoading(false);return;}
  const{data:{user}}=await supabase.auth.getUser();
  if(!user){setDenied(true);setLoading(false);return;}
  const{data:o,error}=await supabase.from('orders').select('*').eq('id',orderId).maybeSingle();
  if(error||!o){setDenied(true);setLoading(false);return;}
  setOrder(o);
  const{data:its}=await supabase.from('order_items').select('id,description,quantity,unit_price,product_id,products(name,slug,short_description,image_url,capacity_text,production_capacity,capacity_unit,power_requirements,phase,voltage,dimensions,weight,space_requirements,installation_requirements,operator_requirements,raw_material_requirements,maintenance_information)').eq('order_id',o.id);
  setItems(its||[]);
  if(o.quotation_id){const{data:q}=await supabase.from('quotations').select('project_id').eq('id',o.quotation_id).maybeSingle();if(q?.project_id){const{data:p}=await supabase.from('factory_projects').select('*').eq('id',q.project_id).maybeSingle();setProject(p);}}
  const{data:prof}=await supabase.from('profiles').select('full_name,company_name').eq('id',o.customer_id).maybeSingle();
  setCustomer(prof);
  setLoading(false);
 })();},[orderId]);
 const machines=items.filter(x=>x.products);
 const first=machines[0]?.products;
 const area=Number(project?.premises_length)>0&&Number(project?.premises_width)>0?(Number(project.premises_length)*Number(project.premises_width)).toFixed(1):null;
 return <div className="container content design-doc">
  <div className="design-actions"><Link className="btn light-btn" to="/my-factory"><ArrowLeft size={14}/> My Factory</Link><button className="btn primary" onClick={()=>window.print()}><Printer size={14}/> Print / save PDF</button></div>
  {loading?<div className="loading"/>:denied||!order?<div className="empty"><span><Factory/></span><h3>Design not available</h3><p>Sign in with the account that owns this order, or ask the team to link the order to you.</p><Link className="btn primary" to="/login">Sign in</Link></div>:<>
  <header className="design-cover"><div className="eyebrow">ZIMEQUIP · MANUFACTURING PLANT DESIGN</div>
   <h1>{machines.length===1?first.name:machines.length?machines.length+'-machine production plant':'Production plant'} <em>setup package.</em></h1>
   <p>Order {order.order_number} · Prepared {new Date(order.created_at).toLocaleDateString()}{customer?.company_name?' · '+customer.company_name:customer?.full_name?' · '+customer.full_name:''}</p>
   <div className="design-facts"><span><small>Order value</small><b>{money(order.total)}</b></span><span><small>Delivery basis</small><b>Landed in Harare</b></span><span><small>Status</small><b>{String(order.status).replace(/_/g,' ')}</b></span><span><small>Reference</small><b>{order.order_number}</b></span></div>
  </header>
  <section className="design-sec"><div className="design-sec-head"><small>01</small><h2><ClipboardList/> Scope of supply</h2></div>
   <div className="design-table">{items.map(it=><div key={it.id}><span>{it.description||it.products?.name} <i>× {it.quantity}</i></span><b>{money(it.unit_price)}</b></div>)}</div>
   {project&&<p className="design-note">Linked factory project: <b>{project.name}</b>{project.activity?' · '+project.activity:''} — this design is aligned to that plan.</p>}
  </section>
  <section className="design-sec"><div className="design-sec-head"><small>02</small><h2><MapPin/> Floor plan</h2></div>
   <div className="floorplan"><FloorPlan project={project} items={machines}/></div>
   <div className="plan-legend"><span><i className="lg green"/>Machine footprint</span><span><i className="lg amber"/>Operator station</span><span><i className="lg blue"/>Power connection</span><span><i className="lg dash"/>Walkway</span><span><i className="lg zone1"/>Raw materials intake</span><span><i className="lg zone2"/>Finished goods & dispatch</span></div>
   {area&&<p className="design-note">Available floor area: <b>{area} m²</b> ({project.premises_type||'premises'}). {project.ceiling_height?'Ceiling height '+project.ceiling_height+' m.':''}</p>}
   {machines.map(it=>it.products?.space_requirements&&<p className="design-note" key={it.id}><b>{it.products.name}:</b> {it.products.space_requirements}</p>)}
   <p className="design-note muted">Layout is generated from the machine footprint and your premises data. Final positioning is confirmed at installation.</p>
  </section>
  <section className="design-sec"><div className="design-sec-head"><small>03</small><h2><Zap/> Setup & utility connections</h2></div>
   <div className="spec-grid design-specs">{[['Electricity supply',project?.power_supply||'To be confirmed on site'],['Water supply',project?.water_supply],...machines.flatMap(it=>[['Power — '+it.products.name,it.products.power_requirements],['Phase',it.products.phase],['Voltage',it.products.voltage],['Weight',it.products.weight],['Footprint',it.products.dimensions]])].filter(x=>x[1]).map(x=><div key={String(x[0])}><small>{x[0]}</small><b>{x[1]}</b></div>)}</div>
   {machines.map(it=>it.products?.installation_requirements&&<p className="design-note" key={it.id}><b>{it.products.name} installation:</b> {it.products.installation_requirements}</p>)}
  </section>
  <section className="design-sec"><div className="design-sec-head"><small>04</small><h2><Wrench/> Process flow</h2></div>
   <div className="process-steps">{['Raw material intake & inspection','Machine setup & calibration','Production run'+(first?.capacity_text?' — '+first.capacity_text:''),'In-process quality checks','Packaging, finished goods & dispatch'].map((st,i)=><div className="process-step" key={i}><b>{String(i+1).padStart(2,'0')}</b><p>{st}</p></div>)}</div>
   {machines.map(it=>it.products?.capacity_text&&<p className="design-note" key={it.id}><b>{it.products.name}:</b> rated capacity {it.products.capacity_text}{it.products.production_capacity?' ('+it.products.production_capacity+' '+(it.products.capacity_unit||'units')+')':''}.</p>)}
  </section>
  <section className="design-sec"><div className="design-sec-head"><small>05</small><h2><Users/> Workstations & staffing</h2></div>
   <div className="station-grid">{machines.map(it=><div className="station" key={it.id}><b><Factory size={13}/> {it.products.name} — operator station</b><p>{it.products.operator_requirements||'One trained operator per machine; duties include feeding, monitoring and clearing.'}</p></div>)}
    <div className="station"><b><ShieldCheck size={13}/> Quality & packing bench</b><p>Inspection and packing point beside the finished goods zone.</p></div>
    <div className="station"><b><Package size={13}/> Materials staging</b><p>Raw material holding at the intake zone, sized for a shift of production.</p></div>
   </div>
   <p className="design-note">{project?.operator_count?'Planned team size: '+project.operator_count+' operator(s)':'Recommended: one operator per machine plus a supervisor for multi-machine plants.'}{project?.operating_hours?' · '+project.operating_hours+' operating hours/day.':''}</p>
  </section>
  <section className="design-sec"><div className="design-sec-head"><small>06</small><h2><Package/> Resources & inputs</h2></div>
   <div className="biz-block"><h2>Raw materials</h2>{machines.map(it=><p key={it.id}><b>{it.products.name}:</b> {it.products.raw_material_requirements||'Confirmed with the engineering team before first run.'}</p>)}</div>
   <div className="biz-block"><h2>Maintenance</h2>{machines.map(it=><p key={it.id}><b>{it.products.name}:</b> {it.products.maintenance_information||'A preventive maintenance plan is created in My Factory after commissioning.'}</p>)}</div>
  </section>
  <section className="design-sec"><div className="design-sec-head"><small>07</small><h2><Truck/> Implementation plan</h2></div>
   <div className="impl-steps">{stages.map(([h,p],i)=><div className="impl-step" key={h}><span>{String(i+1).padStart(2,'0')}</span><div><b>{h}</b><p>{p}</p></div></div>)}</div>
   <p className="design-note"><Droplets size={12}/> Utilities, civil works and operator availability are the client's responsibility unless quoted otherwise. <Ruler size={12}/> Engineering can review your premises drawings before installation — request this in My Factory.</p>
  </section>
  <p className="design-disclaimer">This plant design is generated from verified equipment records and your project details. It is a planning document — final layout, connections and safety sign-off are confirmed by ZimEquip engineering during installation.</p>
  </>}
 </div>;
}
