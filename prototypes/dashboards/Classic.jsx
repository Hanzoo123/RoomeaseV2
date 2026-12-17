import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight, ArrowUpRight, BedDouble, Bell, Building2, CalendarCheck, CalendarDays, ChartNoAxesCombined,
  ChevronDown, ChevronRight, CircleCheck, Clock3, Download, Heart, House, Inbox, LayoutDashboard,
  MapPin, Menu, MessageSquare, Search, Settings2, Users, X,
} from 'lucide-react'
import logo from '../../public/favicon.svg'
import sunrise from '../../public/images/home/single-room.webp'
import city from '../../public/images/home/private-room.webp'
import green from '../../public/images/home/double-sharing.webp'
import baybay from '../../public/images/room-types/single-room.webp'
import { Emblem, Veranda } from './Maison'
import { ArrivalTracker, Suite, MoveInCosts, RentSummary, Portfolio } from './SignaturePanels'
import './classic.css'
import './signature.css'

const homes = [
  ['Sunrise Boarding House', 'Poblacion', '₱3,000', 'Juan Dela Cruz', '3 days', sunrise, 'Single room'],
  ['City View Residences', 'Baybay City Center', '₱3,500', 'Rosa Villanueva', '2 days', city, 'Private room'],
  ['Green Haven', 'Near VSU', '₱2,800', 'Ramon Bautista', '8 hours', green, 'Double sharing'],
  ['Baybay Central Lodge', 'San Isidro', '₱3,200', 'Ana Garcia', '2 hours', baybay, 'Single room'],
]
const requests = [
  ['Ava Mendoza', 'Room 204', 'Dec 18', 'Pending', 0],
  ['Juan Rivera', 'Room 102', 'Dec 20', 'Pending', 3],
  ['Ali Flores', 'Room 103', 'Dec 21', 'Pending', 2],
  ['Mia Santos', 'Room 201', 'Dec 22', 'Approved', 1],
]
const profiles = {
  admin: {
    name: 'Alex Reyes', sub: 'Four listings need your review. One has waited more than two days.',
    stats: [['Live listings','186','12 this month',Building2],['Boarders','2,184','9.4% this month',Users],
      ['Landlords','142','6 this month',House],['In review','4','1 overdue',Clock3]],
    tasks: [['New listing submitted','Green Haven · 8 hours ago'],['Missing room photos','Sunrise Boarding House · 3 days ago'],['Address updated','City View Residences · 2 days ago']],
    nav: [[Building2,'Listings',4],[Users,'Accounts'],[Inbox,'Inbox',3],[ChartNoAxesCombined,'Reports']],
    goal: ['Listing reviews',90,'36 reviewed','4 remaining','Sunrise is overdue','Waiting for review for 3 days','Review listing'],
    sidebar:['Review progress','36 of 40 listings reviewed this week.'],
    sections: ['Overview','Review queue','Activity'],
  },
  landlord: {
    name: 'Nico Cruz', sub: 'Three requests need a reply. Your next move-in is on December 22.',
    stats: [['Live listings','4','All approved',Building2],['Open beds','6','Across 4 rooms',BedDouble],
      ['Typical reply','2 hr','Within a day',MessageSquare],['Requests','3','1 waiting 2 days',Clock3]],
    tasks: [['Mia Santos','Move-in · Dec 22'],['Room 204','Ava sent a request'],['City View Residences','Listing approved · Dec 12']],
    nav: [[Building2,'My listings',4],[CalendarDays,'Reservations',3],[BedDouble,'Availability'],[MessageSquare,'Messages'],[ChartNoAxesCombined,'Analytics']],
    goal: ['Bed occupancy',85,'34 occupied','6 available','Oldest request','Ava has waited 2 days','View request'],
    sidebar:['Occupancy','34 of 40 beds occupied across 4 houses.'],
    sections:['Overview','Requests','Updates'],
  },
  boarder: {
    name:'Mia Santos', sub:'Your room at City View is approved. Plan your move for December 22.',
    stats:[['Saved rooms','2','On your shortlist',Heart],['Reservations','1','Approved',CalendarCheck],
      ['Monthly rent','₱3,500','Water included',House],['Move-in','Dec 22','In 7 days',CalendarDays]],
    tasks:[['Reservation approved','City View · Room 201'],['Rosa Villanueva','Please bring a valid ID.'],['Room available','Green Haven · Near VSU']],
    nav:[[Search,'Browse rooms'],[Heart,'Favorites',2],[CalendarDays,'Reservations',1],[BedDouble,'My room'],[MessageSquare,'Messages']],
    goal:['Move-in progress',50,'2 complete','2 remaining','Check in with Rosa','Confirm a time to pick up your key.','View conversation'],
    sidebar:['Move-in progress','2 of 4 steps done for your new room.'],
    sections:['Overview','Discover','Updates'],
  },
}
const ranges = {
  '12M': ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
  '6M': ['Jul','Aug','Sep','Oct','Nov','Dec'],
  '30D': ['Nov 16','20','24','28','Dec 2','6','10','15'],
}
const series = {
  admin: [[1146,1235,1408,1462,1576,1609,1772,1961,1968,2104,2133,2326],[2088,2104,2118,2133,2167,2206,2247,2326]],
  landlord: [[7,11,10,14,18,16,21,26,22,25,26,32],[1,2,5,3,4,7,4,6]],
}
function Tabs({items,value,set,label}) {
  return <div className="cl-tabs" role="group" aria-label={label}>
    {items.map(item=><button key={item} aria-pressed={value===item} onClick={()=>set(item)}>{item}</button>)}
  </div>
}
function Trend({role,signature}){
  const [range,setRange]=useState('12M')
  const [hover,inspect]=useState(null)
  const labels=ranges[range]
  const values=series[role][range==='30D'?1:0].slice(-labels.length)
  const high=Math.max(...values), low=Math.min(...values)
  const points=values.map((n,i)=>[i*500/(values.length-1),134-112*(n-low)/(high-low)])
  const line=points.reduce((path,[x,y],i)=>{
    if(!i) return 'M'+x+','+y
    const [px,py]=points[i-1],mid=(px+x)/2
    return path+' C'+mid+' '+py+','+mid+' '+y+','+x+' '+y
  },'')
  const admin=role==='admin'
  const groups=admin?[['Poblacion',38],['Near VSU',29],['San Isidro',19],['City Center',14]]:
    [['City View',40],['Sunrise',25],['Green Haven',20],['Central Lodge',15]]
  const index=Math.min(hover??values.length-1,values.length-1)
  return <section className="cl-panel cl-trend">
    <div className="cl-between">
      <div><h2>{admin?'Community growth':signature?'Reservation trends':'Reservation requests'}</h2><p>{admin?'Boarder and landlord accounts':signature?(range==='30D'?'Requests by date across four properties':'Monthly requests across four properties'):'Across all four properties'}</p></div>
      <Tabs items={Object.keys(ranges)} value={range} label="Chart period" set={r=>{inspect(null);setRange(r)}}/>
    </div>
    <div className="cl-plot">
      <div><div className="cl-amount"><b>{values[index].toLocaleString('en-US')}</b>
        <span>{hover!==null?labels[index]:admin?'+193 this month':range==='30D'?'Latest period':'+6 this month'}</span></div>
        <div className="cl-chart" onPointerLeave={()=>inspect(null)} onPointerMove={e=>{
          const box=e.currentTarget.getBoundingClientRect()
          inspect(Math.max(0,Math.min(values.length-1,Math.round((values.length-1)*(e.clientX-box.left)/box.width))))
        }}>
          <svg viewBox="0 0 500 150" preserveAspectRatio="none" role="img" aria-label={labels.map((l,i)=>l+' '+values[i]).join(', ')}>
            <defs><linearGradient id="classic-fill" x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="#6664ff" stopOpacity=".25"/><stop offset="1" stopColor="#6664ff" stopOpacity=".01"/>
            </linearGradient></defs>
            {[22,62,102,142].map(y=><path key={y} d={'M0 '+y+'H500'} stroke="#edece7"/>)}
            <path d={line+' L500 150H0Z'} fill="url(#classic-fill)"/>
            <path d={line} stroke="#635efe" vectorEffect="non-scaling-stroke" strokeWidth="2.5" fill="none"/>
          </svg>
          <i style={{left:points[index][0]/5+'%',top:points[index][1]/1.5+'%'}}/>
        </div>
        <div className="cl-axis">{labels.filter((_,i)=>!i||i===labels.length-1||i%Math.ceil(labels.length/4)===0&&i<labels.length-2).map(l=><span key={l}>{l}</span>)}</div>
      </div>
      <div className="cl-share"><small>{admin?'Live listings by area':'Beds by property'}</small>
        {groups.map(([name,pct],i)=><div key={name}><i style={{background:['#635efe','#10af92','#f69554','#9575cd'][i]}}/>{name}<b>{pct}%</b></div>)}
      </div>
    </div>
  </section>
}

function Progress({data,action}){
  const [title,percent,done,left,name,hint,cta]=data.goal
  return <section className="cl-progress">
    <h2>{title}</h2><p>{data.sidebar[1]}</p>
    <div className="cl-between">
      <div className="cl-ring"><svg viewBox="0 0 110 110">
        <circle cx="55" cy="55" r="48" stroke="#373f53"/>
        <circle cx="55" cy="55" r="48" stroke="#6081f5" strokeLinecap="round" pathLength="100" strokeDasharray={percent+' 100'}/>
      </svg><b>{percent}%</b></div>
      <div>{[done,left].map(v=><div className="cl-num" key={v}><b>{v.split(' ')[0]}</b>{v.split(' ')[1]}</div>)}</div>
    </div>
    <div className="cl-alert"><Clock3 size={17}/><div><b>{name}</b><p>{hint}</p></div></div>
    <button onClick={action}>{cta}<ArrowRight size={14}/></button>
  </section>
}

function exportOverview(data){
  const csv = data.stats.map(([metric,note,hint])=>[metric,note,hint].map(s=>'"'+s+'"').join(',')).join('\r\n')
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob(['\ufeffMetric,Value,Note\r\n'+csv],{type:'text/csv;charset=utf-8;'}))
  link.download='RoomEase-sample-overview.csv'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}

export default function Classic({role,open,signature=false}){
  const admin=role==='admin', boarder=role==='boarder'
  const data=profiles[role]
  const [filter,setFilter]=useState('All')
  const [saved,save]=useState([0,2])
  const [done,setDone]=useState([0,1])
  const progress=signature&&boarder?done.length*25:data.goal[1]
  const [menu,setMenu]=useState(false)
  const [q,query]=useState('')
  const [compactSearch,setCompactSearch]=useState(()=>window.matchMedia('(max-width: 760px)').matches)
  useEffect(()=>{
    const media=window.matchMedia('(max-width: 760px)')
    const resize=()=>setCompactSearch(media.matches)
    media.addEventListener('change',resize)
    return ()=>media.removeEventListener('change',resize)
  },[])
  const search=useRef(null)
  const menuButton=useRef(null), closeMenu=useRef(null)
  useEffect(()=>{if(menu) closeMenu.current?.focus()},[menu])
  const sections=useRef(null), updates=useRef(null), rooms=useRef(null)
  const scroll=ref=>{setMenu(false);ref.current.scrollIntoView({block:'start'})}
  const displayHome=i=>{
    const [name,area,rent,host,age,photo,type]=homes[i]
    open(name,[area+' · Baybay City','Room type|'+type,'Monthly rent|'+rent,
      ...(role==='landlord'?['Open beds|'+[2,1,2,1][i]]:['Landlord|'+host]),
      ...(admin?['Waiting|'+age,'Review check|'+['Photos needed','Ready','Ready','Check map pin'][i]]:[])],photo)
  }
  const showRequest=i=>{
    const [name,room,date,status,property]=requests[i]
    const home=homes[property]
    open(name,[home[0],room+' · '+home[6],'Move-in|'+date+', 2026','Rent|'+home[2],'Status|'+status],home[5])
  }
  const messages=()=>open(admin?'Inbox':'Messages',admin
    ? ['Juan Dela Cruz|How do I update my room photos?', 'Mia Santos|Can I edit my move-in date?', 'Ana Garcia|I moved the map pin. Is it correct now?']
    : boarder ? ['Rosa Villanueva|Please bring a valid ID.', 'Ramon Bautista|One bed just opened up.', 'Juan Dela Cruz|Water is included in the rent.']
    : ['Ava Mendoza|Is there space for a desk?', 'Mia Santos|Can I collect the key at 10 AM?', 'Ali Flores|Is there a laundry area?'])
  const profile=()=>open(data.name,['Workspace|'+role,'Location|Baybay City',signature?'Dashboard|Classic × Maison':'Dashboard|Classic'])
  const next=()=>admin?displayHome(0):boarder?open('Rosa Villanueva',['City View Residences · Room 201','Rosa · 9:10 AM|Your reservation is approved! Please bring a valid ID when you collect the key.','Mia · 9:16 AM|Thank you! Can I come by on December 22 at 10 AM?']):showRequest(0)
  const navigate=label=>{
    setMenu(false)
    if(label==='Dashboard') return window.scrollTo(0,0)
    if(['Listings','Reservations','Browse rooms','Favorites'].includes(label)){
      if(boarder&&label==='Reservations')return displayReservation()
      setFilter(label==='Favorites'?'Saved':'All')
      return scroll(sections)
    }
    if(label==='My room')return displayReservation()
    if(['My listings','Availability'].includes(label))return scroll(rooms)
    if(['Inbox','Messages'].includes(label))return messages()
    if(signature&&label==='Analytics')return open('Property analytics',['December 2026','Occupancy|85%','Beds in use|34 of 40','Reservation requests|32','Since November|6 more requests','Typical reply|2 hours'])
    if(label==='Accounts')return open('Accounts',['Boarders|2,184','Landlords|142','Total accounts|2,326'])
    open(label,data.stats.map(([key,value])=>key+'|'+value))
  }
  function displayReservation(){
    open('Room 201',['City View Residences · Baybay City Center','Reservation|Approved','Move-in|December 22, 2026','Monthly rent|₱3,500','Landlord|Rosa Villanueva',...(signature?['Refundable deposit|₱3,500','Due at move-in|₱7,000']:[]),'Bring a valid ID when collecting the key.'],city)
  }
  useEffect(()=>{
    const onKey=e=>{
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){
        e.preventDefault(); search.current.focus()
      }
      if(e.key==='Escape'){if(menu)menuButton.current?.focus();setMenu(false);query('')}
    }
    window.addEventListener('keydown',onKey)
    return ()=>window.removeEventListener('keydown',onKey)
  },[menu])
  const results=homes.map(([name,area,,,,,type],i)=>[name,area+' · '+type,()=>displayHome(i)])
  if(role==='landlord')requests.forEach(([name,room],i)=>results.push([name,room,()=>showRequest(i)]))
  const matches=results.filter(([name,info])=>(name+' '+info).toLowerCase().includes(q.toLowerCase().trim()))
  const stats=data.stats.map(([label,value,hint,Icon],i)=>[label,boarder&&i===0?saved.length:value,hint,Icon])
  const filters=admin?['All','Overdue','Flagged']:boarder?['All','Saved','Under ₱3,500']:['All','Pending','Approved']
  const rows=(admin||boarder?homes:requests).map((_,i)=>i).filter(i=>{
    if(filter==='All')return true
    if(admin)return filter==='Overdue'?i===0:i===0||i===3
    if(boarder)return filter==='Saved'?saved.includes(i):i!==1
    return requests[i][3]===filter
  })
  return <div className={signature?'classic signature sig-'+role:'classic'}>
    {menu&&<button className="cl-mask" aria-label="Close navigation" onClick={()=>setMenu(false)}/>}
    <aside className={menu?'cl-open':''}>
      <div className="cl-brand">{signature?<Emblem/>:<img src={logo} alt=""/>}<div>RoomEase<small>{role} portal</small></div>
        <button className="cl-mobile" aria-label="Close sidebar" ref={closeMenu} onClick={()=>setMenu(false)}><X/></button></div>
      <small>Workspace</small>
      <nav>{[[LayoutDashboard,'Dashboard'],...data.nav].map(([Icon,label,count])=>
        <button key={label} onClick={()=>navigate(label)}><Icon/>{label}{count!==undefined&&<span>{label==='Favorites'?saved.length:count}</span>}</button>
      )}</nav>
      <small>This week</small>
      <div className="cl-mini"><div className="cl-between"><b>{data.sidebar[0]}</b><span>{progress}%</span></div>
        <div><i style={{width:progress+'%'}}/></div>{signature&&boarder?done.length+' of 4 steps done for your new room.':data.sidebar[1]}
      </div>
      {signature&&<Veranda/>}
      <button className="cl-settings" onClick={profile}><Settings2/>Account details</button>
      <button className="cl-account" onClick={profile}><b>{data.name.split(' ').map(n=>n[0])}</b>
        <div>{data.name}<p>{role==='admin'?'Administrator':role}</p></div><ChevronDown/></button>
    </aside>
    <div className="cl-work">
      <header><button className="cl-mobile" aria-label="Open navigation" ref={menuButton} aria-expanded={menu} onClick={()=>setMenu(true)}><Menu/></button>
        <div className="cl-search" onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))query('')}}>
          <Search size={15}/>
          <input ref={search} aria-label="Search dashboard" value={q} placeholder={compactSearch?'Search…':role==='landlord'?'Search houses, boarders…':'Search houses, areas, rooms…'} onChange={e=>query(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&matches.length){matches[0][2]();query('')}}}/>
          {q?<button aria-label="Clear search" onClick={()=>query('')}><X size={15}/></button>:<kbd>⌘ K</kbd>}
          {q&&<div className="cl-results">{matches.length?matches.map(([name,info,action])=>
            <button key={name} onClick={()=>{query('');action()}}>{name}<p>{info}</p></button>):'No matches found.'}</div>}
        </div>
        {signature&&<div className="sig-location"><MapPin size={15}/>Baybay City</div>}
        <button className="cl-bell" aria-label="View notifications" onClick={()=>open('Notifications',data.tasks.map(t=>t.join('|')))}><Bell size={18}/><span>3</span></button>
        <button className="cl-primary" onClick={()=>boarder?navigate('Browse rooms'):exportOverview(data)}>
          {boarder?<Search size={15}/>:<Download size={15}/>}{boarder?'Find rooms':'Export report'}</button>
      </header>
      <main>
        <div className="cl-greeting">
          <div>{!signature&&<p>{role[0].toUpperCase()+role.slice(1)} <ChevronRight size={12}/> Dashboard</p>}
            <small>{signature&&<CalendarDays size={14}/>}Tuesday, December 15</small>
            <h1>Good morning, {signature?<em>{data.name.split(' ')[0]}.</em>:data.name.split(' ')[0]+'.'}</h1><p>{data.sub}</p></div>
          <Tabs label="Sections" items={data.sections} value="Overview" set={s=>s===data.sections[0]?window.scrollTo(0,0):scroll(s===data.sections[1]?sections:updates)}/>
        </div>
        <div className="cl-stats">{stats.map(([label,value,hint,Icon],i)=>
          <div className={'cl-panel'+(signature&&label==='Monthly rent'?' sig-money':'')} key={label}><div className="cl-between">{label}<Icon size={16}/></div>
          <b>{value}</b><p className={boarder?'':i===3?'cl-warn':'cl-positive'}>{(admin||i===3)&&(i===3?<Clock3 size={12}/>:<ArrowUpRight size={14}/>)}{hint}</p></div>
        )}</div>
        <div className="cl-grid">
          {signature&&boarder?<Suite show={displayReservation}/>:boarder?<button className="cl-hero" onClick={displayReservation}>
            <img src={city} alt=""/><span><CircleCheck size={14}/>Approved</span>
            <div><small>Room 201 · Dec 22</small><h2>City View Residences</h2><p><MapPin size={15}/> Baybay City Center</p></div>
            <ArrowUpRight/>
          </button>:<Trend role={role} signature={signature}/>}
          {signature&&boarder?<ArrivalTracker done={done} setDone={setDone} action={next}/>:<Progress data={data} action={next}/>}
          {signature&&role==='landlord'&&<RentSummary homes={homes} open={open}/>}
          <section className="cl-panel cl-queue" ref={sections}>
            <div className="cl-between"><h2>{admin?'Listing review queue':boarder?'Explore rooms':'Reservation requests'}</h2>
              <Tabs label="Filter list" items={filters} value={filter} set={setFilter}/></div>
            {boarder?<div className="cl-rooms">
              {rows.map(i=><div key={i}><button onClick={()=>displayHome(i)}>
                <img src={homes[i][5]} alt=""/><b>{homes[i][0]}</b>
                {signature?<><p>{homes[i][1]} · {homes[i][6]}</p><p className="sig-rates"><strong>{homes[i][2]}</strong> / month</p></>:<p>{homes[i][1]} · {homes[i][2]}/mo</p>}</button>
                <button aria-label={'Save '+homes[i][0]} aria-pressed={saved.includes(i)} onClick={()=>save(saved.includes(i)?saved.filter(n=>n!==i):[...saved,i])}><Heart size={16} fill={saved.includes(i)?'currentColor':'none'}/></button>
              </div>)}
              {!rows.length&&<p>Use the heart on a room to save it here.</p>}
            </div>:<>
              <div className="cl-row cl-labels">{(admin?['Property','Landlord','Waiting','Status']:['Boarder','Room','Move-in','Status']).map(t=><span key={t}>{t}</span>)}</div>
              {rows.map(i=>{
                const [name,area,,owner,time,photo]=homes[admin?i:requests[i][4]]
                const [guest,room,date,status]=requests[i]
                const flag=admin?['Overdue','Ready','Ready','Flagged'][i]:status
                return <button key={i} className="cl-row" onClick={()=>admin?displayHome(i):showRequest(i)}>
                  <div>{admin?<img src={photo} alt=""/>:<span>{guest.split(' ').map(n=>n[0])}</span>}
                    <div>{admin?name:guest}<p>{admin?area:name}</p>{signature&&<p className="sig-row-detail">{room} <span>· {date}</span></p>}</div></div>
                  <span>{admin?owner:room}</span><span>{admin?time:date}</span>
                  <span className={'cl-flag cl-'+flag}>{flag}</span><ChevronRight size={14}/>
                </button>})}
            </>}
          </section>
          {signature&&boarder&&<MoveInCosts open={open}/>}
          <section className="cl-panel cl-updates" ref={updates}><h2>{admin?'Review activity':'Recent updates'}</h2>
            <p>{admin?'Latest changes to your queue':'Your last three updates'}</p>
            {data.tasks.map(([name,info],i)=>{
              const Icon=[CircleCheck,MessageSquare,CalendarDays][i]
              return <button key={name} onClick={()=>admin?displayHome([2,0,1][i]):boarder?[displayReservation,next,()=>displayHome(2)][i]():[()=>showRequest(3),()=>showRequest(0),()=>displayHome(1)][i]()}>
                <span><Icon size={16}/></span><div>{name}<p>{info}</p></div><ChevronRight size={14}/></button>
            })}
            <button className="cl-link" onClick={messages}>View {admin?'inbox':'messages'}<ArrowRight size={15}/></button>
          </section>
        </div>
        {signature&&role==='landlord'&&<Portfolio homes={homes} displayHome={displayHome} rooms={rooms}/>}
        {!signature&&role==='landlord'&&<section className="cl-panel" ref={rooms}><h2>My listings</h2>
          <div className="cl-properties">{homes.map(([name,area,,,,photo],i)=><button key={name} onClick={()=>displayHome(i)}>
            <img src={photo} alt=""/>{name}<p>{area} · {[2,1,2,1][i]} {[0,2].includes(i)?'beds':'bed'} open</p>
          </button>)}</div></section>}
      </main>
    </div>
  </div>
}
