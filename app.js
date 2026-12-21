'use strict'
const $=q=>document.querySelector(q)
const node=(tag,text='',cls='')=>{let e=document.createElement(tag);e.className=cls;e.textContent=text;return e}
const local=location.hostname==='127.0.0.1'||location.protocol==='file:'
const url=local?'/match.json':'https://stephan-privat.tail19e876.ts.net:8443/match.json'
const sections=['Commands','Odds','Match stats','Leaderboard','Results']
const guide={
'RavenCoins':[['coins','Your balance'],['daily','Daily bonus'],['bets','Your tickets and returns'],['richlist','Leading viewers']],
'Before kick-off':[['odds','Match odds'],['markets','Goals and both teams to score'],['markets 2','More match markets'],['markets 3','Cards, shots and assists'],['markets 4','Set pieces and possession'],['scores','Correct scores'],['season','Promotion and title'],['markets verify','How tickets settle']],
'During the game':[['liveodds','Live odds and availability'],['livestats','Live match totals'],['liveplayers','Player leaders'],['liveplayers h9','Live stats for home player 9'],['liveodds stats','Live stat lines'],['liveodds scores','Live score predictions'],['liveodds 2-1','Check a particular score']],
'Players':[['scorer h','First scorer · home'],['scorer a','First scorer · away'],['anytime h','Anytime · home'],['anytime a','Anytime · away'],['markets two','Two or more goals'],['assists h','Home assist picks'],['assists a','Away assist picks'],['playerform h9','Player history · home player 9']],
'Match notes':[['form','Last five league games'],['teamform','Club history'],['leagueform','League averages'],['news','Career news'],['pundit','Ask Munnin'],['model','Forecast history'],['model stats','Stat accuracy'],['matchcentre','Get the link to this page']],
'More stats':[['cards','Cards'],['shots','Attempts and shots on target'],['corners','Corners'],['freekicks','Free kicks'],['offsides','Offsides'],['possession','Possession']]}
const markets={
'Match result':{'1':'Home win',x:'Draw','2':'Away win'},
'Next goal':{nexth:'Home to score next',nexta:'Away to score next',nomore:'No more goals'},
'Total goals':{o15:'Over 1.5',u15:'Under 1.5',over:'Over 2.5',under:'Under 2.5',o35:'Over 3.5',u35:'Under 3.5',odd:'Odd number',even:'Even number'},
'Both teams to score':{yes:'Yes',no:'No'},
'Double chance':{'1x':'Home or draw',x2:'Draw or away','12':'Either team wins'},
'Draw refunded':{dnb1:'Home',dnb2:'Away'},
'Clean sheet':{csh:'Home',csa:'Away'},
'Shots':{so15:'16+ shots',su15:'0–15 shots',to8:'9+ on target',tu8:'0–8 on target'},
'Cards':{yellow:'At least one yellow',noyellow:'No yellow cards',red:'At least one red',nored:'No red cards'},
'Assist total':{ao1:'2+ assists',au1:'0–1 assists'},
'Set pieces':{co2:'3+ corners',cu2:'0–2 corners',fo6:'7+ free kicks',fu6:'0–6 free kicks',offo1:'2+ offsides',offu1:'0–1 offsides'},
'Possession':{posh:'Home ahead',posa:'Away ahead'},
'Season':{promotion:'Promotion',title:'Title'}}
let data={},tab='Commands',busy=false,timer,selected='',lastState='',opened=new Map()
const fmt=x=>Number(x).toLocaleString('en-GB')
function age(){return Date.now()/1000-data.updated}
function state(){
 if(!data.updated)return 'Off air'
 if(data.status==='offline')return 'Offline'
 if(age()>10||age()<-8)return 'Delayed'
 if(data.status==='settle')return 'Full time'
 if(data.status==='open')return data.deadline&&data.deadline<=Date.now()/1000?'Closed':'Pre-match'
 if(data.live?.score)return data.liveBet==='open'?'Live':'Live · '+(data.liveBet||'closed')
 return data.status==='waiting'?'Waiting':'Closed'
}
function allow(){return ['Pre-match','Live'].includes(state())}
async function copy(text){
 if(/^!(live)?bet /.test(text)&&(selected&&text===selected&&$('#copy').disabled||!allow()))return
 selected=text;$('#cmd').value=text
 let ok=false
 try{await navigator.clipboard.writeText(text);ok=true}catch{
  $('#cmd').focus();$('#cmd').select()
  try{ok=document.execCommand('copy')}catch{}
 }
 $('#copied').textContent=ok?'Copied':'Select & copy'
 $('#toast').textContent=ok?text+' copied · Paste in Twitch chat':"Select and copy the command above chat"
 $('#toast').hidden=false
 clearTimeout(timer);timer=setTimeout(()=>{$('#toast').hidden=true;$('#copied').textContent=''},2600)
}
$('#copy').onclick=()=>copy($('#cmd').value)
$('#cmd').onclick=e=>e.target.select()
for(const cmd of ['!coins','!bets','!odds','!liveodds']){
 const b=node('button',cmd);b.onclick=()=>copy(cmd);$('#quick').append(b)
}
$('#load').onclick=()=>{
 if(!location.hostname){window.open('https://www.twitch.tv/popout/stephoslash/chat?popout=','_blank','noopener');return}
 let f=node('iframe');f.title='StephoSlash Twitch chat'
 f.src='https://www.twitch.tv/embed/stephoslash/chat?darkpopout&parent='+encodeURIComponent(location.hostname)
 $('#chat').replaceChildren(f)
}
for(const t of sections){
 const b=node('button',t);b.onclick=()=>{tab=t;$('#search').value='';render()};$('#tabs').append(b)
}
function board(){
 const status=state()
 $('#league').textContent=[data.competition,data.day?'Day '+data.day:''].filter(Boolean).join('  ·  ')||'Match centre'
 $('#status').textContent=status
 $('#status').className=allow()?'fresh':''
 $('#match').replaceChildren()
 const score=data.final||data.live?.score
 for(const [i,t] of (data.teams||[]).entries()){
   const c=node('div',t.name,'club '+(i?'away':'home')),marks=node('div','','marks')
   for(const v of t.form||'')marks.append(node('i',v,v))
   c.append(marks);$('#match').append(c)
   if(!i){
    const mid=node('div',score?score.join(' – '):'VS');mid.id='score'
    if(data.final)mid.append(node('small','FT'))
    else if(data.live?.score)mid.append(node('small',data.live.minute+'′'))
    $('#match').append(mid)
   }
 }
 $('#stamp').textContent=data.updated?'Last update · '+new Date(data.updated*1000).toLocaleString([], {dateStyle:'short',timeStyle:'medium'}):'Commands available · No match data yet'
 if(/^!(live)?bet /.test($('#cmd').value)&&(!allow()||lastState!==status)){
    $('#cmd').value='!odds';selected='';$('#copied').textContent=''
 }
 lastState=status
}
function groups(){
 const live=state()==='Live',odds=live?data.liveOdds||{}:{...data.odds,...data.outrights}
 const sets=structuredClone(markets)
 for(const [prefix,title] of [['','First scorer'],['any','Anytime scorer'],['two','Two or more goals'],['ast','Player assists']]){
  sets[title]=prefix?{}:{none:'No goals'}
  for(const [c,name] of Object.entries(data.players||{}))if(/^[ha]\d{1,2}$/.test(c))sets[title][prefix+c]=(c[0]==='h'?'Home · ':'Away · ')+name
 }
 sets['Exact score']=Object.fromEntries(Object.keys(odds).filter(x=>/^\d+-\d+$/.test(x)).sort((a,b)=>odds[a]-odds[b]).map(x=>[x,x]))
 const stake=Number($('#stake').value)
 return Object.entries(sets).map(([title,picks])=>[title==='Season'?title+' · '+data.club:title,Object.entries(picks).filter(([k])=>Number.isFinite(odds[k])).map(([k,label])=>[(live?'livebet ':'bet ')+stake+' '+k,label,odds[k]])])
}
function textBlock(title,body){
 let e=node('div','','block');e.append(node('h3',title));if(body)e.append(node('p',body));$('#view').append(e);return e
}
function stats(title,cols,rows,note,sides=[]){
 const box=textBlock(title,note),wrap=node('div','','scroll'),table=node('table')
 for(const [i,values] of [cols,...rows].entries()){
   const tr=node('tr','',['home','away'][sides[i-1]]||'')
   for(const v of values)tr.append(node(i?'td':'th',v))
   table.append(tr)
 }
 wrap.append(table);box.append(wrap)
}
function render(){
 board()
 for(const b of $('#tabs').children)b.setAttribute('aria-pressed',String(tab===b.textContent))
 const holder=$('#view')
 for(const el of holder.querySelectorAll('details'))if(!el.dataset.filtered)opened.set(el.dataset.key,el.open)
 holder.replaceChildren()
 const odds=tab==='Odds',commands=tab==='Commands',q=$('#search').value.trim().toLowerCase()
 $('.tools').hidden=!odds&&!commands;$('#stakeLabel').hidden=!odds
 const info=$('#info')
 info.textContent=''
 if(commands||odds){
  const valid=$('#stake').validity.valid&&$('#stake').value!==''
  info.textContent=commands?'Tap a command to copy it. Use !bet 25 1 for a home win or !livebet 25 nexth for the next home goal.':!allow()?'Reference prices only. Live selections are unavailable. Check !odds or !liveodds in chat.':!valid?'Choose a whole number from 1 to 250.':'Prices can change before you send. The bot in chat confirms your price and stake.'
  for(const [title,items] of odds?groups():Object.entries(guide)){
   const list=items.filter(([code])=>code!=="season"||!data.sandbox).filter(([code,name])=>(title+' !'+code+' '+name).toLowerCase().includes(q))
   if(!list.length)continue
   const e=node('details'),head=node('summary',title)
   head.append(node('small',list.length))
   e.dataset.key=tab+title
   if(q)e.dataset.filtered='1'
   e.open=Boolean(q)|| (opened.get(tab+title)??(holder.childElementCount<2))
   e.append(head)
   for(const [cmd,label,v] of list){
     const b=node('button','','line')
     b.append(node('span',label),node('code','!'+cmd))
     if(odds)b.append(node('b',v.toFixed(2)))
     b.disabled=odds&&(!allow()||!valid)
     b.onclick=()=>copy('!'+cmd)
     e.append(b)
   }
   holder.append(e)
  }
  if(!holder.children.length)textBlock(q?'No matches':'Waiting for a fixture',q?'Try a different search.':'You can still browse chat commands.')
 }else if(tab==='Match stats'){
  const names={shots:'Shots',target:'On target',passes:'Passes',corners:'Corners',freekicks:'Free kicks',offsides:'Offsides',yellow:'Yellow cards',red:'Red cards',assists:'Assists',possession:'Home possession (%)'}
  const rows=Object.entries(data.stats||{}).map(([k,v])=>[names[k]||k,v])
  if(rows.length)stats(data.final?'Final totals':'Match totals',['Statistic','Total'],rows,'Combined team totals unless specified.')
  else info.textContent='Verified match totals appear when available. Pre-match notes are shown below.'
  if(age()<=10&&data.playerStats?.length){
   for(const side of [0,1]){
    const names=data.playerStats.filter(p=>p.side===side)
    if(names.length)stats(data.teams[side].name+' · Live players',['Player','G','A','Shots','On target','Passes','YC','RC','OG'],
     names.map(p=>[(p.code?p.code+' · ':'')+p.name,p.goals,p.assists,p.shots,p.target,p.passes,p.yellow,p.red,p.own]),
     'Active players · Goals, assists, attempts, passes, cards and own goals')
   }
  }else if(data.live?.score)textBlock('Player stats pending','Waiting for a verified FL27 update.')
  for(const d of data.preview||[])stats(d.title,d.columns,d.rows,d.note,d.sides)
 }else if(tab==='Leaderboard'){
  info.textContent='Top 10 · Current RavenCoin balances'
  if(age()>10||!data.leaders?.length)textBlock('No ranked viewers yet','Use !coins during the stream to join the table.')
  else stats('RavenCoins',['Viewer','Balance'],data.leaders.map((x,i)=>['#'+(i+1)+'   '+x.name,fmt(x.coins)]))
 }else{
  const prev=data.previous
  if(prev?.teams){
   const el=textBlock('Last settled match',prev.teams[0]+' '+prev.score.join('–')+' '+prev.teams[1])
   for(const t of [(prev.scorers||[]).join(' · '),(prev.facts||[]).join(' · '),prev.total+' tickets · '+prev.wins+' won · '+prev.refunds+' returned · '+fmt(prev.paid)+' coins paid out'])if(t)el.append(node('p',t))
  }
  if(data.results?.length)stats('Recent league results',['Day','Full time'],data.results.map(x=>[x.day,x.result]))
  else if(!prev?.teams)textBlock('No results yet','Results appear after the tracker reads a completed fixture.')
 }
}
$('#search').oninput=render;$('#stake').oninput=render
async function refresh(){
 if(busy||!url)return
 busy=true
 try{
  const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(4000)})
  if(!r.ok)throw Error('Feed unavailable')
  const d=await r.json()
  if(d.schema===1&&Number.isFinite(d.updated)&&(!data.updated||d.updated>=data.updated)){
    const same=JSON.stringify({...d,updated:0})===JSON.stringify({...data,updated:0})
    if(d.fixture!==data.fixture){
      if(/^!(live)?bet /.test($('#cmd').value)){$('#cmd').value='!odds';selected='';$('#copied').textContent=''}
      $('#search').value=''
      opened.clear()
    }
    data=d
    if(same&&lastState===state())board()
    else render()
  }
 }catch{if(!data.updated)$('#stamp').textContent='Waiting for live coverage · Commands still work'}
 finally{busy=false}
}
$('#refresh').onclick=refresh
render();refresh()
setInterval(()=>{if(!document.hidden)refresh()},2000)
setInterval(()=>{if(age()>10&&(data.leaders?.length||data.playerStats?.length)){data.leaders=[];data.playerStats=[];render()}
 else if(!local&&age()>25&&data.updated){data={};render()}
 else if(lastState!==state())render()},1000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})


