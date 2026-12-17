import React, { useState } from 'react'
import {
  ArrowUpRight, ArrowRight, ArrowUp, Bell, Building2, CalendarDays, Check, CheckCheck,
  ChevronRight, CircleHelp, ClipboardList, Compass, Heart, LayoutGrid,
  Mail, MapPin, MessageSquare, Settings2, ShieldCheck, Star, Users, House
} from 'lucide-react'
import logo from '../../public/favicon.svg'
import single from '../../public/images/home/single-room.webp'
import suite from '../../public/images/home/private-room.webp'
import double from '../../public/images/home/double-sharing.webp'
import loft from '../../public/images/room-types/single-room.webp'
import './orbit.css'

const rooms = [
  ['Sunrise Boarding House', 'Poblacion', '3,000', single, '4.7'],
  ['Green Haven Residences', 'Near VSU', '2,800', double, '4.8'],
  ['Baybay Central Lodging', 'City Center', '4,000', loft, '4.6'],
  ['City View Boarding House', 'Poblacion', '3,500', suite, '4.9'],
]
const accounts = { admin: 'Alex Reyes', boarder: 'Mia Santos', landlord: 'Nico Cruz' }
const requests = [
  ['Ada Rivera', '3 days', 'No rules', 'Jan 02'],
  ['Luis Garcia', '2 days', 'Ready', 'Jan 09'],
  ['Noel Perez', '6 hours', 'No map pin', 'Jan 10'],
  ['Anna Cortez', '2 hours', 'Ready', 'Jan 12'],
]
const messages = {
  admin: [
    ['Ivy Torres', 'Can you check my listing photos?', '7m'],
    ['Bea Cruz', 'How can I update my contact details?', '28m'],
    ['Ian Chen', 'The map pin seems to be off.', '1h'],
    ['Joel Reyes', 'Thanks for reviewing the changes!', '3h'],
  ],
  boarder: [
    ['Nico Cruz', 'The keys will be ready by 10 AM.', '7m'],
    ['Ana Ramos', 'Are you still looking for a room?', '28m'],
    ['Juana Lim', 'Yes, the rent includes water.', '1h'],
    ['Jose Salas', 'The last bed is taken. Sorry!', '3h'],
  ],
  landlord: [
    ['Mia Santos', 'Can I pick up the keys in the morning?', '7m'],
    ['Ada Rivera', 'I can bring my student ID on Friday.', '28m'],
    ['Victor Lim', 'Do you have a private room?', '1h'],
    ['Ella Santos', 'Thanks for getting back to me!', '3h'],
  ],
}
const initials = name => name.split(' ').map(n => n[0]).join('')
const labels = [
  ['Dec 09','Dec 10','Dec 11','Dec 12','Dec 13','Dec 14','Dec 15'],
  ['Nov 16','Nov 21','Nov 26','Dec 01','Dec 06','Dec 11','Dec 15'],
  ['Jan','Mar','May','Jul','Sep','Nov','Dec'],
]
const series = {
  admin: [
    ['Boarders', 2486, [71, 219, 952], Users],
    ['Live listings', 184, [6, 21, 86], Building2],
    ['Landlords', 126, [4, 15, 47], House],
  ],
  landlord: [
    ['Listing views', 864, [136, 338, 754], House],
    ['Requests', 52, [11, 22, 46], ClipboardList],
    ['Approvals', 39, [7, 16, 36], CheckCheck],
  ],
}
function Trend({role}) {
  const [range, setRange] = useState(1)
  const [index, setIndex] = useState(0)
  const [focus, setFocus] = useState(null)
  const [name, total, growth] = series[role][index]
  const step = growth[range]
  const points = [
    [0, .09, .36, .45, .67, .72, 1],
    [0,.03,.04,.14,.17,.19,.29,.32,.32,.33,.36,.38,.39,.39,.41,.46,.54,.67,.69,.71,.72,.74,.78,.79,.81,.83,.87,.94,.95,1],
    [0,.12,.14,.36,.4,.45,.64,.67,.73,.84,.88,1]
  ][range]
  const vals = points.map((p,i) => total - step + Math.round(step * (index === 1 ? p ** 1.5 : index === 2 ? (i / (points.length - 1)) ** .72 : p)))
  const coords = vals.map((value,i) => [i*600/(vals.length-1), 142 - (value-total+step)*126/step])
  let line = 'M0 142'
  for(let i=1;i<coords.length;i++) {
    const [x,y] = coords[i], [a,b] = coords[i-1]
    const mid = (a+x)/2
    line += ' C'+mid+' '+b+' '+mid+' '+y+' '+x+' '+y
  }
  const current = focus ?? Math.floor((vals.length-1)*.7)
  const [x,y] = coords[current]
  const day = range === 2 ? new Date(2026,current,1) : new Date(2026,11,16-vals.length+current)
  const date = day.toLocaleDateString('en-US', range===2 ? {month:'short'} : {month:'short', day:'numeric'})
  return <section className="ob-box ob-trend">
    <div className="ob-between"><h2>{role==='admin' ? 'Community growth' : 'Listing performance'}</h2>
      <div className="ob-tabs">{['7D','30D','1Y'].map((v,i) => <button key={v} aria-pressed={range === i} onClick={()=>{setFocus(null);setRange(i)}}>{v}</button>)}</div>
    </div>
    <div className="ob-stats">
      {series[role].map(([title,value,counts,Icon],i) => <button key={title} aria-pressed={index===i} onClick={()=>setIndex(i)}>
        <span><Icon size={15}/>{title}</span>
        <strong>{value.toLocaleString('en-US')}</strong><em><ArrowUp size={12}/>{counts[range]}</em>
      </button>)}
    </div>
    <div className="ob-graph" role="img" aria-label={name+' rose from '+(total-step)+' to '+total}
      onPointerMove={e=>{const r=e.currentTarget.getBoundingClientRect();setFocus(Math.round(Math.max(0,Math.min(1,(e.clientX-r.x)/r.width))*(vals.length-1)))}}
      onPointerLeave={()=>setFocus(null)}>
      <svg viewBox="0 0 600 162" preserveAspectRatio="none">
        <defs>
          <linearGradient id="ob-area" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#54efd3" stopOpacity=".27"/><stop offset="1" stopColor="#54efd3" stopOpacity="0"/>
          </linearGradient>
          <linearGradient id="ob-glow"><stop stopColor="#6ab6ff"/><stop offset=".62" stopColor="#6cf3db"/><stop offset="1" stopColor="#90ffd8"/></linearGradient>
        </defs>
        {[16,58,100,142].map(pos=><path d={'M0 '+pos+'h600'} key={pos} stroke="#ffffff17" strokeDasharray="4 5"/>)}
        <path fill="url(#ob-area)" d={line+'V162H0Z'}/>
        <path d={line} stroke="url(#ob-glow)" strokeWidth="2.6" vectorEffect="non-scaling-stroke" fill="none"/>
        <path d={'M'+x+' '+y+'V162'} stroke="#96f7dd" strokeDasharray="3 4" opacity=".6"/>
      </svg>
      <div className="ob-mark" style={{left:x/6+'%',top:y/1.62+'%'}}>
        <span style={{transform:'translateX('+(x<84 ? 0 : x>516 ? -100 : -50)+'%)'}}>{date}<b>{vals[current].toLocaleString('en-US')}</b></span>
      </div>
      <div className="ob-between ob-axis">{labels[range].map((v,i)=><span key={v} style={{left:([i/6, [0,5,10,15,20,25,29][i]/29,[0,2,4,6,8,10,11][i]/11][range]*100)+'%'}}>{v}</span>)}</div>
    </div>
  </section>
}

function Meter({admin, jump}) {
  return <section className="ob-box ob-meter">
    <div className="ob-between"><h2>{admin?'Review progress':'Occupancy'}</h2><span>{admin?'December':'Today'}</span></div>
    <div className="ob-dial">
      <svg viewBox="0 0 220 220" aria-hidden="true">
        {Array.from({length:80},(_,i)=><path key={i} transform={'rotate('+i*4.5+' 110 110)'} d="M110 12v14" strokeWidth="4" strokeLinecap="round" stroke={i>=70?'#313b48':i>=60?'#8badff':'#64ecd0'}/>)}
        <circle cx="110" cy="110" r="74" fill="none" stroke="#69ffd828"/>
      </svg>
      <strong>87.5<small>%</small></strong>
      <span>{admin?'Reviewed':'Beds taken'}</span>
    </div>
    <div className="ob-key">{(admin?['Approved','Sent back','Pending']:['Occupied','Reserved','Open']).map((v,i)=><div key={v}><i/>{v}<strong>{[24,4,4][i]}</strong></div>)}</div>
    <button className="ob-primary" onClick={jump}>{admin?'Review listings':'View availability'}<ArrowRight size={16}/></button>
  </section>
}

function Queue({admin, open}) {
  const [filter,setFilter] = useState(0)
  return <section className="ob-box ob-queue" id="ob-queue">
    <div className="ob-between">
      <h2>{admin?'Listing reviews':'Booking requests'} <small>4</small></h2>
      <div className="ob-tabs">{['All',admin?'Flagged':'Overdue'].map((v,i)=><button key={v} onClick={()=>setFilter(i)} aria-pressed={filter===i}>{v}</button>)}</div>
    </div>
    <div className="ob-row ob-muted"><span>{admin?'Property':'Boarder'}</span><span>{admin?'Landlord':'Move-in'}</span><span>Waiting</span><span>{admin?'Checks':'Status'}</span></div>
    {requests.map(([name,wait,state,date],i)=>{
      const [title,area,rent,photo] = rooms[i]
      const flagged = admin?state!=='Ready':i<2
      if(filter&&!flagged) return null
      return <button className="ob-row" key={name} onClick={()=>open(admin?title:name,[admin?'Landlord|'+name:'Listing|'+title,'Area|'+area,'Rent|₱'+rent+' / month',admin?'Review checks|'+state:'Move-in|'+date+', 2027','Waiting|'+wait],photo)}>
        <span><img src={photo} alt=""/><b>{admin?title:name}<small>{admin?area:title}</small></b></span>
        <span>{admin?name:date}</span><span>{wait}</span><span><em className={flagged?'ob-flag':''}>{admin?state:flagged?'Overdue':'Pending'}</em></span>
        <ChevronRight size={15}/>
      </button>
    })}
  </section>
}

function Inbox({role,open}) {
  const [unread,mark] = useState([0,1])
  return <section className="ob-box ob-inbox" id="ob-inbox">
    <div className="ob-between"><h2>{role==='admin'?'Inbox':'Messages'} {!!unread.length&&<small>{unread.length}</small>}</h2>
      <button className="ob-text" onClick={()=>mark([])} disabled={!unread.length}><CheckCheck size={16}/>{unread.length?'Mark all read':'All read'}</button>
    </div>
    {messages[role].map(([name,body,time],i)=><button className="ob-note" key={name} onClick={()=>{mark(unread.filter(n=>n!==i));open(name,[body,'Received|'+time+' ago'])}}>
      <span className="ob-avatar">{initials(name)}</span><b>{name}{unread.includes(i)&&<i aria-label="Unread"/>}<small>{body}</small></b><span>{time}</span></button>)}
  </section>
}

function Stay({open}) {
  const [tasks,setTasks] = useState([true,true,false,false])
  return <>
    <section className="ob-box ob-stay" style={{backgroundImage:'linear-gradient(90deg,#101821 0%,#101821ef 26%,#101821aa 61%,#10182115),url('+suite+')'}}>
      <span className="ob-stamp"><ShieldCheck size={16}/>Reservation approved</span>
      <h2>City View<br/>Boarding House</h2>
      <p><MapPin size={16}/>Poblacion, Baybay City</p>
      <div className="ob-trip">{[['Move-in','Dec 21, 2026'],['Room','03 · Private'],['Monthly rent','₱3,500']].map(([v,d])=><div key={v}>{v}<b>{d}</b></div>)}</div>
      <button className="ob-primary" onClick={()=>open('City View Boarding House',['Reservation|Approved','Room|03 · Private','Landlord|Nico Cruz','Move-in|Dec 21, 2026','Monthly rent|₱3,500'],suite)}>View reservation<ArrowUpRight size={16}/></button>
    </section>
    <section className="ob-box ob-tasks">
      <div className="ob-between"><h2>Move-in checklist</h2><span>{tasks.filter(Boolean).length} of 4</span></div>
      <div className="ob-progress">{tasks.map((v,i)=><div key={i} className={v?'ob-done':''}/>)}</div>
      {['Confirm reservation','Arrange key pickup','Prepare deposit','Pack ID and documents'].map((v,i)=>
        <button key={v} aria-pressed={tasks[i]} onClick={()=>setTasks(tasks.map((t,j)=>i===j?!t:t))}><span>{tasks[i]&&<Check size={13}/>}</span>{v}</button>)}
      <button className="ob-primary" onClick={()=>open('Nico Cruz',[messages.boarder[0][1],'Listing|City View Boarding House','Received|7m ago'])}><MessageSquare size={16}/>Landlord message</button>
    </section>
  </>
}

function Picks({open}) {
  const [saved,setSaved]=useState([1])
  const [only,setOnly]=useState(false)
  return <section className="ob-box ob-picks" id="ob-queue">
    <div className="ob-between"><h2>Rooms near you</h2><div className="ob-tabs">{['All','Saved · '+saved.length].map((v,i)=><button key={i} aria-pressed={!!i===only} onClick={()=>setOnly(!!i)}>{v}</button>)}</div></div>
    <div className="ob-properties">
      {rooms.slice(0,3).map(([title,area,rent,photo,rating],i)=>{
        const selected=saved.includes(i)
        if(only&&!selected) return null
        return <div key={title}>
          <button className="ob-property" onClick={()=>open(title,['Area|'+area,'Monthly rent|₱'+rent,'Rating|'+rating+' / 5'],photo)}>
            <img src={photo} alt=""/><b>{title}</b><span>{area}<Star size={13} fill="currentColor"/>{rating}</span>
            <span><strong>₱{rent}</strong> / month</span>
          </button>
          <button className="ob-fave" aria-label={'Save '+title} aria-pressed={selected} onClick={()=>setSaved(selected?saved.filter(x=>x!==i):[...saved,i])}><Heart size={16} fill={selected?'currentColor':'none'}/></button>
        </div>
      })}
    </div>
    {only&&!saved.length&&<p>No saved rooms yet. Select All to find one.</p>}
  </section>
}

export default function Orbit({role,open}) {
  const admin = role==='admin', boarder = role==='boarder'
  const name = accounts[role]
  const profile = ()=>open(name,['Role|'+role,'City|Baybay City'])
  const jump = id=>document.getElementById('ob-'+id)?.scrollIntoView({block:'start'})
  const nav = [
    [LayoutGrid,'Overview',()=>window.scrollTo(0,0)],
    [boarder?Compass:ClipboardList,admin?'Listing reviews':boarder?'Browse rooms':'Booking requests',()=>jump('queue')],
    [Mail,'Inbox',()=>jump('inbox')],
    [Settings2,'Profile',profile],
    [CircleHelp,'Help',()=>open('RoomEase help',[admin?'Review listing details and flag missing rules or locations.':boarder?'Select a heart to save a room. Use the checklist to prepare for your move.':'Start with overdue requests. Select a boarder to see the move-in date and rent.'])],
  ]
  return <div className="orbit" key={role}>
    <aside>
      <img src={logo} alt="RoomEase"/>
      {nav.map(([Icon,v,fn])=><button key={v} onClick={fn} aria-label={v}><Icon size={20}/><span>{v}</span></button>)}
    </aside>
    <main>
      <header className="ob-between">
        <div className="ob-brand">RoomEase<span>/</span><small>{role}</small></div>
        <div className="ob-tools"><span><MapPin size={15}/>Baybay City</span>
          <button aria-label="Notifications" onClick={()=>open('Notifications',messages[role].slice(0,2).map(([sender,body])=>sender+' · '+body))}><Bell size={18}/></button>
          <button onClick={profile} aria-label={name}><span className="ob-avatar">{initials(name)}</span>{name}</button>
        </div>
      </header>
      <div className="ob-page">
        <div className="ob-between ob-heading">
          <h1>{admin?'Platform overview':boarder?'Welcome back, Mia':'Rental overview'}<span>.</span></h1>
          <div><CalendarDays size={16}/>Tuesday, December 15, 2026</div>
        </div>
        <div className="ob-grid">
          {boarder?<><Stay open={open}/><Picks open={open}/></>:<>
            <Trend role={role}/>
            <Meter admin={admin} jump={()=>admin?jump('queue'):open('Bed availability',['Sunrise Boarding House|2 of 14 open','Green Haven Residences|1 of 8 open','Baybay Central Lodging|0 of 4 open','City View Boarding House|1 of 6 open'])}/>
            <Queue admin={admin} open={open}/>
          </>}
          <Inbox role={role} open={open}/>
        </div>
      </div>
    </main>
  </div>
}
