'use strict';
/* APEXIUM MOTORSPORTS v1.0.0 — empty workspace, no preloaded racing data. */
const KEY='apexium_pro_v1', CFGKEY='apexium_pro_cfg';
const empty=()=>({tracks:[],cars:[],races:[],championships:[],laps:[],setups:[],hardware:[],training:[],endurance:[],profile:{name:'',number:'',country:'',simulator:'',category:'',bio:'',goals:'',visibility:'private'},settings:{theme:'dark',units:'metric',timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||'Asia/Dhaka'}});
const DEFAULT_CFG={url:'https://tsbchonwyjmwcfxoytoa.supabase.co',key:'sb_publishable_DNI2NL4QuTdQwfG_i2jHrg_TQ5kScb9'}; /* publishable key is public-safe; RLS protects data. Never put secret/service_role key here. */
let db=load(), cfg={...DEFAULT_CFG,...JSON.parse(localStorage.getItem(CFGKEY)||'{}')}, session=JSON.parse(localStorage.getItem('apexium_pro_session')||'null');
let syncState=cfg.url?'Offline / not synced':'Local mode';
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&typeof d==='object'){const e=empty();for(const k in e)if(d[k]!==undefined)e[k]=d[k];return e}}catch(e){}return empty()}
function save(){localStorage.setItem(KEY,JSON.stringify(db));if(cfg.url&&session)syncState='Unsaved changes — press Sync';renderTop()}
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const num=v=>{const n=parseFloat(v);return isNaN(n)?null:n};
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;setTimeout(()=>t.hidden=true,3200)}
function lapSec(s){if(!s)return null;const p=String(s).trim().split(':');if(p.length===2)return (+p[0])*60+(+p[1]);const n=parseFloat(s);return isNaN(n)?null:n}
function fmtLap(sec){if(sec==null||isNaN(sec))return'—';const m=Math.floor(sec/60),s=(sec-m*60).toFixed(3).padStart(6,'0');return m+':'+s}
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const median=a=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y);return s.length%2?s[(s.length-1)/2]:(s[s.length/2-1]+s[s.length/2])/2};
const sd=a=>{if(a.length<2)return null;const m=avg(a);return Math.sqrt(avg(a.map(x=>(x-m)**2)))};

/* ---------- schemas: [field,label,type,options?] ---------- */
const SESSIONS=['Practice','Qualifying','Sprint','Feature Race','Endurance','Time Trial','Hotlap','Custom'];
const SCHEMA={
 tracks:{title:'Track',fields:[['name','Track name','text*'],['country','Country','text'],['layout','Configuration / layout','text'],['type','Track type','select',['Permanent circuit','Street circuit','Hillclimb','Oval','Rally / point-to-point','Custom']],['lengthKm','Length (km)','number'],['corners','Corners','number'],['favorite','Favorite','checkbox'],['notes','Notes','textarea'],['cornerNotes','Corner-by-corner / braking / racing-line notes','textarea'],['goals','Improvement goals','textarea']]},
 cars:{title:'Car',fields:[['manufacturer','Manufacturer','text'],['model','Model','text*'],['class','Racing class','text'],['category','Category','text'],['drivetrain','Drivetrain','select',['','RWD','FWD','AWD']],['specs','Specifications (optional)','textarea'],['favorite','Favorite','checkbox'],['notes','Personal setup notes','textarea']]},
 races:{title:'Race',fields:[['name','Race name','text*'],['game','Game / platform','text'],['date','Date & time','datetime-local'],['session','Session type','select',SESSIONS],['championshipId','Championship','ref:championships'],['trackId','Track','ref:tracks'],['carId','Car','ref:cars'],['carClass','Car class','text'],['practiceMin','Practice (min)','number'],['qualiMin','Qualifying (min)','number'],['raceMin','Race duration (min)','number'],['lapCount','Lap count','number'],['weather','Weather','text'],['trackCondition','Track condition','text'],['aiDifficulty','AI difficulty','text'],['startPos','Starting position','number'],['finishPos','Finishing position','number'],['qualiPos','Qualifying position','number'],['lapsDone','Total laps completed','number'],['bestLap','Best lap (m:ss.mmm)','text'],['avgLap','Average lap (m:ss.mmm)','text'],['pole','Pole position','checkbox'],['fastestLap','Fastest lap','checkbox'],['overtakes','Overtakes','number'],['defenses','Successful defenses','number'],['incidents','Incidents','number'],['offTrack','Off-track events','number'],['spins','Spins','number'],['collisions','Collisions','number'],['penalties','Penalties','text'],['pitStops','Pit stops','number'],['status','Status','select',['scheduled','completed','dnf','cancelled']],['notes','Notes','textarea']]},
 championships:{title:'Championship',fields:[['name','Name','text*'],['description','Description','textarea'],['category','Category','text'],['startDate','Start date','date'],['endDate','End date','date'],['points','Points per position (comma list)','text'],['poleBonus','Pole bonus','number'],['fastestBonus','Fastest-lap bonus','number'],['notes','Notes / champion records','textarea']]},
 laps:{title:'Lap Time',fields:[['raceId','Race','ref:races'],['trackId','Track','ref:tracks'],['carId','Car','ref:cars'],['date','Date','date'],['lap','Lap number','number'],['time','Lap time (m:ss.mmm)','text*'],['source','Source','select',['manual','imported']],['notes','Notes','text']]},
 setups:{title:'Setup',fields:[['name','Setup name','text*'],['carId','Car','ref:cars'],['trackId','Track','ref:tracks'],['simulator','Simulator','text'],['version','Version','text'],['tyrePressure','Tyre pressure','text'],['camber','Camber','text'],['toe','Toe','text'],['rideHeight','Ride height','text'],['springs','Springs','text'],['dampers','Dampers','text'],['arb','Anti-roll bars','text'],['brakeBias','Brake bias','text'],['differential','Differential','text'],['gears','Gear ratios','text'],['aero','Aero','text'],['changes','Changes made','textarea'],['notes','Notes','textarea']]},
 hardware:{title:'Hardware Profile',fields:[['name','Profile name','text*'],['device','Device name','text'],['manufacturer','Manufacturer','text'],['inputType','Input type','select',['Direct Drive wheel','Belt-driven wheel','Gear-driven wheel','Controller','Keyboard','Custom']],['sensitivity','Steering sensitivity','text'],['deadzone','Deadzone','text'],['saturation','Steering saturation','text'],['ffb','Force feedback settings','textarea'],['buttons','Button mapping','textarea'],['pedals','Pedal configuration','textarea'],['notes','Notes','textarea']]},
 training:{title:'Training Goal',fields:[['topic','Topic','select',['Braking technique','Trail braking','Racing line','Apex control','Throttle control','Corner exits','Consistency','Racecraft','Overtaking','Defensive driving','Endurance driving','Mental preparation','Custom']],['goal','Goal','text*'],['target','Target','text'],['progress','Progress %','number'],['status','Status','select',['active','done','paused']],['notes','Notes / checklist','textarea']]},
 endurance:{title:'Endurance Plan',fields:[['name','Event name','text*'],['date','Date','date'],['durationH','Duration (hours)','number'],['trackId','Track','ref:tracks'],['carId','Car','ref:cars'],['team','Team members','textarea'],['stints','Driver stints / rotation plan','textarea'],['fuel','Fuel strategy notes','textarea'],['tyres','Tyre strategy notes','textarea'],['pitPlan','Pit-stop plan','textarea'],['actual','Actual recorded result (after race)','textarea'],['notes','Notes','textarea']]}
};
const label=(coll,id)=>{const x=db[coll].find(y=>y.id===id);if(!x)return'—';return x.name||((x.manufacturer||'')+' '+(x.model||'')).trim()||x.id};
const display=(coll,x)=>coll==='cars'?((x.manufacturer||'')+' '+(x.model||'')).trim():x.name||x.goal||x.topic||'Untitled';

/* ---------- generic CRUD ---------- */
function openForm(coll,id){
 const sch=SCHEMA[coll], item=id?db[coll].find(x=>x.id===id):{};
 let h=`<div class="modalbox"><h2>${id?'Edit':'Add'} ${sch.title}</h2><form id="crud"><div class="formgrid">`;
 for(const[f,l,t,opts]of sch.fields){
  const v=item[f]??(f==='points'?'25,18,15,12,10,8,6,4,2,1':f==='poleBonus'||f==='fastestBonus'?1:f==='status'&&coll==='races'?'scheduled':'');
  h+=`<div class="field"><label>${l}</label>`;
  if(t==='textarea')h+=`<textarea name="${f}" rows="3">${esc(v)}</textarea>`;
  else if(t==='checkbox')h+=`<input type="checkbox" name="${f}" ${v?'checked':''} style="width:auto">`;
  else if(t==='select')h+=`<select name="${f}">${opts.map(o=>`<option ${o===v?'selected':''}>${esc(o)}</option>`).join('')}</select>`;
  else if(t.startsWith('ref:')){const rc=t.slice(4);h+=`<select name="${f}"><option value="">— none —</option>${db[rc].map(x=>`<option value="${x.id}" ${x.id===v?'selected':''}>${esc(display(rc,x))}</option>`).join('')}</select>`}
  else h+=`<input name="${f}" type="${t.replace('*','')}" ${t.endsWith('*')?'required':''} value="${esc(v)}">`;
  h+='</div>';
 }
 h+=`</div><div style="display:flex;gap:10px"><button class="btn">Save</button><button type="button" class="btn ghost" onclick="closeModal()">Cancel</button></div></form></div>`;
 $('#modal').innerHTML=h;$('#modal').hidden=false;
 $('#crud').onsubmit=e=>{e.preventDefault();const fd=new FormData(e.target),o=id?{...item}:{id:uid(),createdAt:new Date().toISOString()};
  for(const[f,l,t]of sch.fields)o[f]=t==='checkbox'?fd.get(f)==='on':(fd.get(f)||'').toString().trim();
  if(id)db[coll]=db[coll].map(x=>x.id===id?o:x);else db[coll].push(o);
  save();closeModal();toast(sch.title+' saved');render()};
}
function closeModal(){$('#modal').hidden=true}
function delItem(coll,id){if(!confirm('Delete this record? This cannot be undone.'))return;db[coll]=db[coll].filter(x=>x.id!==id);save();toast('Deleted');render()}
function dupItem(coll,id){const x=db[coll].find(y=>y.id===id);if(x){db[coll].push({...x,id:uid(),name:(x.name||'Copy')+' (copy)'});save();render()}}
function emptyState(what,coll){return `<div class="card empty"><h3>No ${what} yet</h3><p>Your workspace starts empty — nothing is preloaded. Add your first ${what.replace(/s$/,'')} to begin.</p>${coll?`<button class="btn" onclick="openForm('${coll}')">+ Add ${SCHEMA[coll].title}</button>`:''}</div>`}
function listView(coll,cols,filterFn){
 const q=(window._q||'').toLowerCase();
 let rows=db[coll].filter(x=>!filterFn||filterFn(x)).filter(x=>JSON.stringify(x).toLowerCase().includes(q));
 let h=`<div class="toolbar"><input placeholder="Search…" value="${esc(window._q||'')}" oninput="window._q=this.value;render()"><button class="btn" onclick="openForm('${coll}')">+ Add ${SCHEMA[coll].title}</button></div>`;
 if(!db[coll].length)return h+emptyState(SCHEMA[coll].title.toLowerCase()+'s',coll);
 if(!rows.length)return h+'<div class="card empty">No matches.</div>';
 h+=`<div class="card tblwrap"><table><tr>${cols.map(c=>`<th>${c[0]}</th>`).join('')}<th>Actions</th></tr>`;
 for(const x of rows)h+=`<tr>${cols.map(c=>`<td>${c[1](x)}</td>`).join('')}<td style="white-space:nowrap"><button class="btn ghost sm" onclick="openForm('${coll}','${x.id}')">Edit</button> <button class="btn ghost sm" onclick="dupItem('${coll}','${x.id}')">Duplicate</button> <button class="btn danger sm" onclick="delItem('${coll}','${x.id}')">Delete</button></td></tr>`;
 return h+'</table></div>';
}

/* ---------- analytics ---------- */
const done=()=>db.races.filter(r=>r.status==='completed'||r.status==='dnf');
function stats(){const d=done(),fin=d.map(r=>num(r.finishPos)).filter(x=>x!=null);
 return{races:d.length,wins:fin.filter(x=>x===1).length,podiums:fin.filter(x=>x<=3).length,
 avgFin:avg(fin),bestFin:fin.length?Math.min(...fin):null,
 laps:d.reduce((a,r)=>a+(num(r.lapsDone)||0),0),
 minutes:d.reduce((a,r)=>a+(num(r.raceMin)||0),0),
 dnf:d.filter(r=>r.status==='dnf').length,
 incidents:d.reduce((a,r)=>a+(num(r.incidents)||0),0)}}
function fav(key,coll){const c={};done().forEach(r=>{if(r[key])c[r[key]]=(c[r[key]]||0)+1});const id=Object.keys(c).sort((a,b)=>c[b]-c[a])[0];return id?label(coll,id):'—'}
function pointsFor(r,ch){const table=String(ch.points||'').split(',').map(x=>num(x)||0);let p=0;const f=num(r.finishPos);
 if(f&&table[f-1]!=null)p+=table[f-1];if(r.pole)p+=num(ch.poleBonus)||0;if(r.fastestLap)p+=num(ch.fastestBonus)||0;return p}
function champStandings(ch){const rs=db.races.filter(r=>r.championshipId===ch.id&&(r.status==='completed'||r.status==='dnf'));
 return{races:rs.length,points:rs.reduce((a,r)=>a+pointsFor(r,ch),0),wins:rs.filter(r=>num(r.finishPos)===1).length,podiums:rs.filter(r=>num(r.finishPos)<=3).length}}

/* ---------- views ---------- */
const NAV=[['dashboard','Dashboard'],['calendar','Race Calendar'],['races','Races'],['history','Race History'],['championships','Championships'],['performance','Performance Lab'],['laps','Lap Analysis'],['tracks','Tracks & Mastery'],['cars','Garage & Setups'],['racecraft','Racecraft'],['training','Training Academy'],['hardware','Hardware Lab'],['endurance','Endurance'],['profile','Driver Profile'],['settings','Settings']];
const BOTTOM=[['dashboard','Home','<path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5z"/>'],['performance','Performance','<polyline points="3 17 9 11 13 15 21 7"/><polyline points="17 7 21 7 21 11"/>'],['calendar','Calendar','<rect x="3" y="4" width="18" height="18" rx="1"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>'],['cars','Garage','<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>'],['profile','Profile','<circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>']];
const CHEV='<svg width="20" height="16" viewBox="0 0 24 18" fill="none" aria-hidden="true"><path d="M2 16L11.5 2L22 16H17.2L11.5 7.4L6.8 16H2Z" fill="#E10600"/><path d="M11.5 11.2L14.8 16H8.2L11.5 11.2Z" fill="#F4F5F7"/></svg>';
let route='dashboard', calCursor=new Date();
function renderTop(){
 $('#sidebar').innerHTML=`<div class="brand">${CHEV}<div class="logo">APEXIUM</div></div><div class="tag">The Pursuit of the Apex</div><nav class="nav">${NAV.map(n=>`<a href="#${n[0]}" class="${route===n[0]?'on':''}" onclick="toggleMenu(false)">${n[1]}</a>`).join('')}</nav><p class="sync muted">${esc(syncState)}</p><p class="muted" style="font-size:11px">v1.0.0</p>`;
 $('#bottomnav').innerHTML=BOTTOM.map(n=>`<a href="#${n[0]}" class="${route===n[0]?'on':''}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">${n[2]}</svg><span>${n[1]}</span></a>`).join('');
 const t=NAV.find(n=>n[0]===route);
 $('#topbar').innerHTML=`<button id="menubtn" aria-label="Open menu" onclick="toggleMenu()">&#8942;</button><div style="flex:1;min-width:0"><h1>${t?t[1]:'APEXIUM'}</h1><div class="sub">${esc(db.profile.name||'Your racing workspace')} · ${new Date().toLocaleDateString()}</div></div><div style="display:flex;gap:8px;align-items:center"><span class="badge ${cfg.url?(session?'green':'amber'):''}"><span class="syncdot ${cfg.url?(session?'':'syncing'):'local'}"></span> ${esc(syncState)}</span><button class="btn" onclick="openForm('races')">+ Add Race</button></div>`;
}
function toggleMenu(force){const open=force!==undefined?force:!document.body.classList.contains('menu-open');document.body.classList.toggle('menu-open',open);const sc=$('#scrim');if(sc)sc.hidden=!open}
function raceRow(r){return `<tr><td class="mono">${esc((r.date||'').slice(0,16).replace('T',' '))}</td><td>${esc(r.name)}</td><td>${esc(label('tracks',r.trackId))}</td><td>${esc(label('cars',r.carId))}</td><td>${r.finishPos?'P'+esc(r.finishPos):'—'}</td><td><span class="badge ${r.status==='completed'?'green':r.status==='dnf'?'red':'amber'}">${esc(r.status)}</span></td></tr>`}
const V={
 dashboard(){const s=stats(),up=db.races.filter(r=>r.status==='scheduled'&&r.date&&new Date(r.date)>=new Date()).sort((a,b)=>a.date<b.date?-1:1);
  let h=`<div class="hero"><img src="assets/hero-spa.jpg" alt=""><div class="in"><div class="tag">Apexium Racing Series</div><h2>THE PURSUIT OF THE APEX</h2><div class="sec">${esc(db.profile.name||'Add your driver profile in Profile')}</div></div></div>`;
  if(!db.races.length&&!db.cars.length&&!db.tracks.length)h+=`<div class="card empty"><h3>Your workspace is empty</h3><p>No tracks, cars, races or championships are preloaded — everything here is yours to create.</p><button class="btn" onclick="openForm('tracks')">+ Add Track</button> <button class="btn ghost" onclick="openForm('cars')">+ Add Car</button> <button class="btn ghost" onclick="openForm('races')">+ Add Race</button></div>`;
  const cards=[['Races',s.races],['Wins',s.wins],['Podiums',s.podiums],['Avg Finish',s.avgFin==null?'—':s.avgFin.toFixed(1)],['Best Finish',s.bestFin?'P'+s.bestFin:'—'],['Total Laps',s.laps],['Driving Time',s.minutes?Math.floor(s.minutes/60)+'h '+(s.minutes%60)+'m':'—'],['DNFs',s.dnf]];
  h+=`<div class="grid">${cards.map(c=>`<div class="card stat"><div class="l">${c[0]}</div><div class="v">${c[1]}</div></div>`).join('')}</div>`;
  h+=`<div class="grid2"><div class="card"><h2>Upcoming Races</h2>${up.length?`<div class="tblwrap"><table>${up.slice(0,5).map(raceRow).join('')}</table></div>`:'<p class="sec">No upcoming races. Create one from Races.</p>'}</div>
  <div class="card"><h2>Recent Races</h2>${done().length?`<div class="tblwrap"><table>${[...done()].sort((a,b)=>(b.date||'')<(a.date||'')?-1:1).slice(0,5).map(raceRow).join('')}</table></div>`:'<p class="sec">No completed races recorded yet.</p>'}
  <p class="sec">Favorite car: <b>${esc(fav('carId','cars'))}</b><br>Favorite track: <b>${esc(fav('trackId','tracks'))}</b><br>Active championships: <b>${db.championships.length}</b></p></div></div>`;
  h+=`<div class="quickgrid">${NAV.slice(1).map(n=>`<a href="#${n[0]}">${n[1]}</a>`).join('')}</div>`;return h},
 calendar(){const y=calCursor.getFullYear(),m=calCursor.getMonth(),first=new Date(y,m,1),start=(first.getDay()+6)%7,days=new Date(y,m+1,0).getDate(),today=new Date().toDateString();
  let cells='';for(let i=0;i<start;i++)cells+='<div class="d"></div>';
  for(let d=1;d<=days;d++){const ds=`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
   const ev=db.races.filter(r=>(r.date||'').startsWith(ds));
   cells+=`<div class="d ${new Date(y,m,d).toDateString()===today?'today':''}"><b>${d}</b>${ev.map(r=>`<div class="ev" onclick="openForm('races','${r.id}')">${esc(r.name)}</div>`).join('')}</div>`}
  return `<div class="toolbar"><button class="btn ghost" onclick="calMove(-1)">← Prev</button><b>${calCursor.toLocaleString('en',{month:'long',year:'numeric'})}</b><button class="btn ghost" onclick="calMove(1)">Next →</button><button class="btn" onclick="openForm('races')">+ Create Race</button></div>
  <div class="cal">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>`<div class="muted" style="text-align:center;font-size:11px">${d}</div>`).join('')}${cells}</div>
  ${db.races.length?'':'<p class="sec">Only races you create appear here.</p>'}`},
 races(){return listView('races',[['Date',r=>esc((r.date||'').slice(0,16).replace('T',' '))],['Race',r=>esc(r.name)],['Session',r=>esc(r.session)],['Track',r=>esc(label('tracks',r.trackId))],['Car',r=>esc(label('cars',r.carId))],['Status',r=>`<span class="badge">${esc(r.status)}</span>`]])},
 history(){const d=[...done()].sort((a,b)=>(b.date||'')<(a.date||'')?-1:1);
  if(!d.length)return emptyState('race history','races')+'<p class="sec">Mark a race completed (or DNF) and it appears here chronologically.</p>';
  return `<div class="card tblwrap"><table><tr><th>Date</th><th>Race</th><th>Game</th><th>Track</th><th>Car</th><th>Start→Finish</th><th>Laps</th><th>Best Lap</th><th>Incidents</th><th>Pit</th><th></th></tr>
  ${d.map(r=>`<tr><td class="mono">${esc((r.date||'').slice(0,10))}</td><td>${esc(r.name)}</td><td>${esc(r.game)}</td><td>${esc(label('tracks',r.trackId))}</td><td>${esc(label('cars',r.carId))}</td><td>P${esc(r.startPos||'—')} → P${esc(r.finishPos||'—')}</td><td>${esc(r.lapsDone||'—')}</td><td class="mono">${esc(r.bestLap||'—')}</td><td>${esc(r.incidents||0)}</td><td>${esc(r.pitStops||0)}</td><td><button class="btn ghost sm" onclick="openForm('races','${r.id}')">Edit</button></td></tr>`).join('')}</table></div>`},
 championships(){let h=listView('championships',[['Championship',c=>esc(c.name)],['Category',c=>esc(c.category)],['Dates',c=>esc(c.startDate||'')+' → '+esc(c.endDate||'')],['Races',c=>champStandings(c).races],['Points',c=>'<b>'+champStandings(c).points+'</b>'],['Wins',c=>champStandings(c).wins],['Podiums',c=>champStandings(c).podiums]]);
  h+='<p class="sec">Points are calculated from races you link to each championship, using its own points table + pole/fastest-lap bonuses. Assign races via Race → Championship.</p>';return h},
 performance(){const s=stats(),laps=db.laps.map(l=>lapSec(l.time)).filter(x=>x!=null),fin=done().map(r=>num(r.finishPos)).filter(x=>x!=null);
  if(!done().length&&!laps.length)return emptyState('performance data','races')+'<p class="sec">Metrics are calculated only from races and lap times you record. Nothing is estimated or invented.</p>';
  const pct=n=>s.races?(100*n/s.races).toFixed(1)+'%':'—';
  const rows=[['Best lap (recorded)',laps.length?fmtLap(Math.min(...laps)):'Unavailable'],['Average lap',laps.length?fmtLap(avg(laps)):'Unavailable'],['Median lap',laps.length?fmtLap(median(laps)):'Unavailable'],['Lap consistency (σ)',laps.length>1?sd(laps).toFixed(3)+'s':'Unavailable'],['Win %',pct(s.wins)],['Podium %',pct(s.podiums)],['DNF %',pct(s.dnf)],['Incident rate / race',s.races?(s.incidents/s.races).toFixed(2):'—'],['Avg finish',s.avgFin==null?'—':'P'+s.avgFin.toFixed(1)],['Total laps',s.laps],['Driving time',s.minutes+' min']];
  const maxF=Math.max(...fin,1);
  return `<div class="grid2"><div class="card"><h2>Driver Performance Lab</h2><table>${rows.map(r=>`<tr><td class="sec">${r[0]}</td><td class="mono"><b>${r[1]}</b></td></tr>`).join('')}</table><p class="muted" style="font-size:11px">Calculated from your manually entered data only. No live telemetry is claimed.</p></div>
  <div class="card"><h2>Finishing Positions</h2>${fin.map((f,i)=>`<div class="sec" style="font-size:12px">Race ${i+1} — P${f}</div><div class="bar"><i style="width:${100*(1-(f-1)/maxF)}%"></i></div>`).join('')||'<p class="sec">No finishing positions recorded.</p>'}</div></div>`},
 laps(){let h=listView('laps',[['Date',l=>esc(l.date)],['Track',l=>esc(label('tracks',l.trackId))],['Car',l=>esc(label('cars',l.carId))],['Lap',l=>esc(l.lap)],['Time',l=>'<span class="mono">'+esc(l.time)+'</span>'],['Source',l=>`<span class="badge ${l.source==='imported'?'cyan':'amber'}">${esc(l.source)}</span>`]]);
  const t=db.laps.map(l=>lapSec(l.time)).filter(x=>x!=null);
  if(t.length)h+=`<div class="card"><h2>Analysis</h2><p class="sec">Best <b class="mono">${fmtLap(Math.min(...t))}</b> · Average <b class="mono">${fmtLap(avg(t))}</b> · Slowest <b class="mono">${fmtLap(Math.max(...t))}</b> · Variation <b class="mono">${(Math.max(...t)-Math.min(...t)).toFixed(3)}s</b></p>${t.map(x=>`<div class="bar"><i style="width:${100*Math.min(...t)/x}%"></i></div>`).join('')}</div>`;
  return h},
 tracks(){let h=listView('tracks',[['Track',t=>(t.favorite?'★ ':'')+esc(t.name)],['Country',t=>esc(t.country)],['Layout',t=>esc(t.layout)],['Type',t=>esc(t.type)],['Races',t=>db.races.filter(r=>r.trackId===t.id).length],['Best Lap',t=>{const ls=db.laps.filter(l=>l.trackId===t.id).map(l=>lapSec(l.time)).filter(x=>x!=null);return ls.length?fmtLap(Math.min(...ls)):'—'}]]);
  if(db.tracks.length)h+=`<div class="grid2">${db.tracks.map(t=>`<div class="card"><h2>${esc(t.name)}</h2><p class="sec">${esc(t.notes||'No notes yet.')}</p><p class="sec"><b>Mastery notes:</b> ${esc(t.cornerNotes||'—')}<br><b>Goals:</b> ${esc(t.goals||'—')}</p></div>`).join('')}</div>`;
  return h},
 cars(){let h=listView('cars',[['Car',c=>(c.favorite?'★ ':'')+esc(display('cars',c))],['Class',c=>esc(c.class)],['Category',c=>esc(c.category)],['Drivetrain',c=>esc(c.drivetrain)],['Races',c=>db.races.filter(r=>r.carId===c.id).length]]);
  h+='<h2 style="margin:18px 0 10px">Setup Sheets</h2>'+listView('setups',[['Setup',s=>esc(s.name)],['Car',s=>esc(label('cars',s.carId))],['Track',s=>esc(label('tracks',s.trackId))],['Version',s=>esc(s.version)]]);
  return h},
 racecraft(){const d=done();if(!d.length)return emptyState('racecraft data','races');
  const sum=k=>d.reduce((a,r)=>a+(num(r[k])||0),0);
  const rows=[['Overtakes','overtakes'],['Successful defenses','defenses'],['Incidents','incidents'],['Off-track','offTrack'],['Spins','spins'],['Collisions','collisions'],['Pit stops','pitStops']];
  const max=Math.max(...rows.map(r=>sum(r[1])),1);
  return `<div class="card"><h2>Racecraft Analytics</h2><p class="sec">From ${d.length} recorded race(s). DNFs: ${stats().dnf}</p>${rows.map(r=>`<div class="sec" style="font-size:12px">${r[0]} — <b>${sum(r[1])}</b></div><div class="bar"><i style="width:${100*sum(r[1])/max}%"></i></div>`).join('')}</div>`},
 training(){const topics=['Braking technique','Trail braking','Racing line','Apex control','Throttle control','Corner exits','Consistency','Racecraft','Overtaking','Defensive driving','Endurance driving','Mental preparation'];
  return `<div class="grid3">${topics.map(t=>`<div class="card"><h2>${t}</h2><p class="sec">Set a personal goal, practice in short focused stints, record lap times, and review consistency before chasing outright pace.</p></div>`).join('')}</div><h2 style="margin:16px 0 10px">My Training Goals</h2>`+
  listView('training',[['Topic',t=>esc(t.topic)],['Goal',t=>esc(t.goal)],['Progress',t=>esc(t.progress||0)+'%'],['Status',t=>esc(t.status)]])},
 hardware(){return '<p class="sec">Wheel, controller, keyboard or custom — every input type is supported equally. No unfair comparisons.</p>'+listView('hardware',[['Profile',h=>esc(h.name)],['Device',h=>esc(h.device)],['Input',h=>esc(h.inputType)]])},
 endurance(){return '<p class="sec">Plans are strategy notes — clearly separate from recorded results. No automatic AI driver swaps are claimed.</p>'+listView('endurance',[['Event',e=>esc(e.name)],['Date',e=>esc(e.date)],['Duration',e=>esc(e.durationH||'—')+'h'],['Track',e=>esc(label('tracks',e.trackId))]])},
 profile(){const p=db.profile,s=stats();
  return `<div class="card"><h2>Driver Profile</h2><form id="prof"><div class="formgrid">
  ${[['name','Driver name'],['number','Driver number'],['country','Country'],['simulator','Preferred simulator'],['category','Favorite category']].map(f=>`<div class="field"><label>${f[1]}</label><input name="${f[0]}" value="${esc(p[f[0]]||'')}"></div>`).join('')}
  <div class="field"><label>Profile visibility</label><select name="visibility"><option ${p.visibility==='private'?'selected':''}>private</option><option ${p.visibility==='public'?'selected':''}>public</option></select></div>
  <div class="field"><label>Biography</label><textarea name="bio">${esc(p.bio||'')}</textarea></div>
  <div class="field"><label>Racing goals</label><textarea name="goals">${esc(p.goals||'')}</textarea></div></div>
  <button class="btn">Save Profile</button></form>
  <p class="sec">Career: ${s.races} races · ${s.wins} wins · ${s.podiums} podiums · ${s.laps} laps</p></div>`},
 settings(){return `<div class="grid2">
  <div class="card"><h2>Cloud Sync (Supabase)</h2>
  ${cfg.url?`<p class="sec">Configured: <span class="mono">${esc(cfg.url)}</span><br>Status: <b>${esc(syncState)}</b>${session?'<br>Signed in as '+esc(session.user?.email||''):''}</p>`:'<p class="sec"><b>Local mode.</b> Data is saved in this browser only. Add your Supabase project below to enable real cross-device sync — see README setup guide. Sync is never faked.</p>'}
  <div class="field"><label>Supabase URL</label><input id="sburl" value="${esc(cfg.url||'')}" placeholder="https://xxxx.supabase.co"></div>
  <div class="field"><label>Anon / publishable key (never service_role)</label><input id="sbkey" value="${esc(cfg.key||'')}"></div>
  <button class="btn ghost" onclick="saveCfg()">Save Config</button>
  <div class="field" style="margin-top:14px"><label>Email</label><input id="email" type="email"></div>
  <div class="field"><label>Password</label><input id="pass" type="password"></div>
  <button class="btn" onclick="auth('signup')">Register</button> <button class="btn ghost" onclick="auth('login')">Login</button> <button class="btn ghost" onclick="auth('reset')">Password Reset</button> <button class="btn ghost" onclick="logout()">Logout</button>
  <div style="margin-top:14px"><button class="btn" onclick="syncPush()">⬆ Sync Push</button> <button class="btn ghost" onclick="syncPull()">⬇ Sync Pull</button></div></div>
  <div class="card"><h2>Data Management</h2>
  <p class="sec">Backup reminder: export JSON regularly — local data lives in this browser until cloud sync is configured.</p>
  <button class="btn" onclick="exportJSON()">Export JSON</button> <button class="btn ghost" onclick="exportCSV()">Export Races CSV</button>
  <div class="field" style="margin-top:14px"><label>Import JSON backup</label><input type="file" accept=".json" onchange="importJSON(this)"></div>
  <div class="field"><label>Timezone</label><input id="tz" value="${esc(db.settings.timezone)}"></div>
  <button class="btn ghost" onclick="db.settings.timezone=document.getElementById('tz').value;save();toast('Settings saved')">Save Settings</button>
  <hr style="border-color:var(--border)"><button class="btn danger" onclick="resetAll()">Reset All Data</button></div></div>`}
};
function calMove(n){calCursor=new Date(calCursor.getFullYear(),calCursor.getMonth()+n,1);render()}
function render(){route=(location.hash||'#dashboard').slice(1);if(!V[route])route='dashboard';renderTop();$('#view').innerHTML=V[route]();
 const pf=$('#prof');if(pf)pf.onsubmit=e=>{e.preventDefault();const fd=new FormData(pf);for(const k of['name','number','country','simulator','category','visibility','bio','goals'])db.profile[k]=fd.get(k);save();toast('Profile saved');render()}}
window.addEventListener('hashchange',()=>{window._q='';render()});

/* ---------- data export/import ---------- */
function download(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click()}
function exportJSON(){download('apexium-backup.json',JSON.stringify(db,null,2),'application/json');toast('Backup exported')}
function exportCSV(){const cols=['date','name','game','session','status','startPos','finishPos','lapsDone','bestLap','incidents','pitStops'];
 download('apexium-races.csv',cols.join(',')+'\n'+db.races.map(r=>cols.map(c=>'"'+String(r[c]??'').replace(/"/g,'""')+'"').join(',')).join('\n'),'text/csv')}
function importJSON(inp){const f=inp.files[0];if(!f)return;f.text().then(t=>{try{const d=JSON.parse(t);
 if(!d||typeof d!=='object'||!Array.isArray(d.races)||!Array.isArray(d.tracks))throw 0;
 if(!confirm('Replace current data with this backup?'))return;
 const e=empty();for(const k in e)if(d[k]!==undefined)e[k]=d[k];db=e;save();toast('Backup imported');render();
 }catch(e){toast('Invalid backup file — nothing changed')}})}
function resetAll(){if(!confirm('Delete ALL your APEXIUM data? Export a backup first.'))return;if(!confirm('Really sure?'))return;db=empty();save();toast('Workspace reset to empty');render()}

/* ---------- Supabase (real REST; no fake sync) ---------- */
function saveCfg(){if($('#sbkey').value.trim().startsWith('sb_secret')){toast('Secret key not allowed — use publishable key');return}cfg={url:$('#sburl').value.trim().replace(/\/$/,''),key:$('#sbkey').value.trim()};localStorage.setItem(CFGKEY,JSON.stringify(cfg));syncState=cfg.url?'Configured — not synced yet':'Local mode';toast('Config saved');render()}
async function sb(path,opts={}){if(!cfg.url||!cfg.key)throw new Error('Configure Supabase first');
 const r=await fetch(cfg.url+path,{...opts,headers:{apikey:cfg.key,'Content-Type':'application/json',...(session?{Authorization:'Bearer '+session.access_token}:{}),...(opts.headers||{})}});
 const t=await r.text();let j;try{j=JSON.parse(t)}catch(e){j=t}
 if(!r.ok)throw new Error(j.msg||j.message||j.error_description||('HTTP '+r.status));return j}
async function auth(kind){try{saveCfgSilent();
 if(kind==='reset'){await sb('/auth/v1/recover',{method:'POST',body:JSON.stringify({email:$('#email').value})});toast('Password reset email sent');return}
 const j=await sb('/auth/v1/'+(kind==='signup'?'signup':'token?grant_type=password'),{method:'POST',body:JSON.stringify({email:$('#email').value,password:$('#pass').value})});
 if(j.access_token){session=j;localStorage.setItem('apexium_pro_session',JSON.stringify(j));syncState='Signed in — not synced yet';toast('Signed in')}
 else toast('Registered — check email to confirm, then login');
 render()}catch(e){toast('Auth failed: '+e.message)}}
function saveCfgSilent(){const u=$('#sburl'),k=$('#sbkey');if(u&&k){cfg={url:u.value.trim().replace(/\/$/,''),key:k.value.trim()};localStorage.setItem(CFGKEY,JSON.stringify(cfg))}}
function logout(){session=null;localStorage.removeItem('apexium_pro_session');syncState='Signed out';render()}
async function syncPush(){try{if(!session)throw new Error('Login first');syncState='Syncing…';renderTop();
 await sb('/rest/v1/apexium_workspaces',{method:'POST',headers:{Prefer:'resolution=merge-duplicates'},body:JSON.stringify({user_id:session.user.id,data:db,updated_at:new Date().toISOString()})});
 syncState='Synced ✓ '+new Date().toLocaleTimeString();toast('Synced to cloud')}catch(e){syncState='Sync failed: '+e.message;toast(syncState)}render()}
async function syncPull(){try{if(!session)throw new Error('Login first');syncState='Syncing…';renderTop();
 const rows=await sb('/rest/v1/apexium_workspaces?select=data,updated_at&user_id=eq.'+session.user.id);
 if(!rows.length){syncState='No cloud data yet — push first';toast(syncState);render();return}
 if(!confirm('Replace local data with cloud copy ('+rows[0].updated_at+')?')){syncState='Pull cancelled';render();return}
 const e=empty();for(const k in e)if(rows[0].data[k]!==undefined)e[k]=rows[0].data[k];db=e;save();
 syncState='Synced ✓ '+new Date().toLocaleTimeString();toast('Cloud data loaded')}catch(e){syncState='Sync failed: '+e.message;toast(syncState)}render()}
window.addEventListener('online',()=>{if(cfg.url)syncState='Online — press Sync'});
window.addEventListener('offline',()=>{syncState='Offline';renderTop()});
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
render();
