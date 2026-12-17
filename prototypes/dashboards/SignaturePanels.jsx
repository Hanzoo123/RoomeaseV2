import { useState } from 'react'
import { ArrowUpRight, ArrowRight, Check, CircleCheck, KeyRound, MapPin, Moon, Sun, Wallet, ReceiptText, CalendarDays, Droplets } from 'lucide-react'
import room from '../../public/images/pages/rooms-day-night.webp'

const tasks = ['Confirm reservation','Review house rules','Arrange key pickup','Pack a valid ID']

export function ArrivalTracker({ done, setDone, action }) {
  const checked = done.length
  const percent = 100 * checked / tasks.length
  return <section className="cl-progress sig-tracker">
    <div className="sig-progress-title">
      <div>
        <h2>Move-in progress</h2>
        <p aria-live="polite">{checked===tasks.length?'All set for December 22.':checked+' of '+tasks.length+' steps complete'}</p>
      </div>
      <div className="cl-ring">
        <svg viewBox="0 0 110 110" aria-hidden="true">
          <circle cx="55" cy="55" r="48" stroke="#373f53"/>
          <circle cx="55" cy="55" r="48" stroke="#6081f5" strokeLinecap="round" pathLength="100" strokeDasharray={percent+' 100'}/>
        </svg>
        <b>{percent}%</b>
      </div>
    </div>
    <div className="sig-tasks">
      {tasks.map((task,i)=><button key={task} aria-pressed={done.includes(i)}
        onClick={()=>setDone(done.includes(i)?done.filter(n=>n!==i):[...done,i])}>
        <i>{done.includes(i)&&<Check size={13}/>}</i>{task}
      </button>)}
    </div>
    <button onClick={action}>Message Rosa <ArrowRight size={15}/></button>
  </section>
}

export function Suite({show}) {
  const [night, setNight]=useState(false)
  return <section className="cl-hero sig-suite">
    <img className={night?'sig-night':''} alt="" src={room}/>
    <div className="cl-between">
      <span><CircleCheck size={15}/> Approved</span>
      <button className="sig-light" aria-label={night?'Show daytime':'Show evening'} aria-pressed={night} onClick={()=>setNight(!night)}>
        <Sun/><Moon/>
      </button>
    </div>
    <button className="sig-open" onClick={show}>
      <div>
        <small><KeyRound size={14}/>Room 201 · Private room</small>
        <h2>City View Residences</h2>
        <p><MapPin size={15}/>Baybay City Center</p>
      </div>
      <ArrowUpRight size={20}/>
    </button>
  </section>
}

const peso=amount=>'₱'+amount.toLocaleString('en-US')
export function MoveInCosts({open}) {
  return <section className="cl-panel sig-costs">
    <div className="cl-between">
      <h2>Due at move-in</h2><small>December 22</small>
    </div>
    <div className="sig-total">{peso(7000)}</div>
    <div className="sig-breakdown">
      <div><Wallet/>First month’s rent<b>{peso(3500)}</b></div>
      <div><ReceiptText/>Refundable deposit<b>{peso(3500)}</b></div>
      <div><Droplets/>Water<b>Included</b></div>
    </div>
    <button className="cl-link" onClick={()=>open('Move-in details',[
      'City View Residences · Room 201',
      'Move-in|December 22, 2026','Key pickup|Confirm with Rosa','Bring|A valid ID',
      'Due on arrival|₱7,000','Water|Included in rent','Electricity|Billed separately',
      'Quiet hours|10 PM – 6 AM','Visitor hours|9 AM – 7 PM',
    ])}>Utilities and house rules <ArrowRight size={15}/></button>
  </section>
}

// Monthly rent is based on occupied beds in the Classic sample portfolio.
const beds=[10,16,8,6]
const months=[
  {label:'December',occupied:[8,15,6,5],paid:[7,14,6,4]},
  {label:'November',occupied:[7,14,6,5],paid:[7,14,6,5]},
]
export function RentSummary({homes,open}){
  const [month,setMonth]=useState(0)
  const {label,occupied,paid}=months[month]
  const rates=homes.map(([, ,rent])=>Number(rent.replace(/[^0-9]/g,'')))
  const sumRent=counts=>counts.reduce((total,count,i)=>total+count*rates[i],0)
  const total=sumRent(occupied),collected=sumRent(paid)
  const count=values=>values.reduce((a,b)=>a+b,0)
  const paidCount=count(paid)
  const outstanding=count(occupied)-paidCount
  const breakdown=()=>open(label+' rent',[
    'Rent received by property',
    ...homes.map(([name],i)=>name+'|'+peso(paid[i]*rates[i])+' of '+peso(occupied[i]*rates[i])),
    'Outstanding|'+peso(total-collected),
  ])
  return <section className="cl-panel sig-rent">
    <div className="cl-between">
      <h2>Rent collected</h2>
      <label><CalendarDays size={15}/><select aria-label="Rent month" value={month} onChange={e=>setMonth(Number(e.target.value))}>
        {months.map((m,i)=><option key={m.label} value={i}>{m.label}</option>)}
      </select></label>
    </div>
    <div className="sig-total">{peso(collected)} <span>of {peso(total)}</span></div>
    <div className="sig-bar"><i style={{width:collected/total*100+'%'}}/></div>
    <div className="cl-between"><p>{Number((collected*100/total).toFixed(1))}% collected</p><p>{peso(total-collected)} due</p></div>
    <div className="sig-payments">
      <div><i/>{paidCount} paid</div><div><i/>{outstanding} outstanding</div>
    </div>
    <button className="cl-link" onClick={breakdown}>View breakdown <ArrowRight size={15}/></button>
  </section>
}

export function Portfolio({homes,displayHome,rooms}){
  return <section className="sig-portfolio" ref={rooms}>
    <div className="cl-between"><h2>My listings</h2><p>34 of 40 beds occupied</p></div>
    <div className="cl-properties">
      {homes.map(([name,area,rent,,,photo],i)=>{
        const taken=months[0].occupied[i]
        const free=beds[i]-taken
        return <button key={name} onClick={()=>displayHome(i)}>
          <div><img src={photo} alt=""/><span>{free} {free===1?'bed':'beds'} open</span></div>
          <strong>{name}</strong>
          <p>{area} · {rent}/mo</p>
          <div className="sig-bar"><i style={{width:taken/beds[i]*100+'%'}}/></div>
          <p>{taken} of {beds[i]} beds occupied</p>
        </button>
      })}
    </div>
  </section>
}
