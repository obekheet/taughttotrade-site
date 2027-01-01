(()=>{
const $=id=>document.getElementById(id),val=id=>+$(id).value,mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null,med=a=>{let b=a.slice().sort((a,b)=>a-b);return b.length?(b[Math.floor(b.length/2)]+b[Math.floor((b.length-1)/2)])/2:null},fmt=x=>Number.isFinite(x)?x.toFixed(2)+'%':'—',pct=(x,y)=>100*(x/y-1)
function corr(a,b){let x=mean(a),y=mean(b),u=0,v=0,w=0;a.forEach((n,i)=>{u+=(n-x)*(b[i]-y);v+=(n-x)**2;w+=(b[i]-y)**2});return v*w?u/Math.sqrt(v*w):null}
function table(id,head,rows){$(id).innerHTML='<table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td class="'+(String(x).endsWith('%')?(parseFloat(x)<0?'dn':parseFloat(x)>0?'up':''):'')+'">'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+(!rows.length?'<p>No matching rows.</p>':'')}
function csv(rows,name){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.map(r=>r.join(',')).join('\n')],{type:'text/csv'}));a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
let seed=287,random=()=>((seed=seed*16807%2147483647)/2147483647-.5),demo=[['Date','INDEX','NORTH','SOUTH','EAST','WEST','CENTRAL']],p=[100,100,100,100,100,100]
for(let d=new Date('2021-01-01');d<new Date('2026-01-01');d.setUTCDate(d.getUTCDate()+1)){
if([0,6].includes(d.getUTCDay()))continue
let f=random()*.035;p=p.map((x,i)=>x*(1.00015+[1,.85,-.4,.35,0,.6][i]*f+(i?random()*.034:0)))
demo.push([d.toISOString().slice(0,10),...p.map(x=>x.toFixed(3))])}
let names,D,P,source,results
function init(rows,isDemo){
const [header,...data]=rows,h=header.slice(1)
if(h.length<2||h.length>501||new Set(h).size!==h.length||h.some(x=>!(/^[A-Z0-9][A-Z0-9._-]{0,19}$/).test(x))||data.length<6||data.length>15000)throw Error('Use 6–15,000 rows and 2–501 unique price columns with simple ticker names.')
data.forEach(([date,...r],i)=>{if(!/^\d{4}-\d\d-\d\d$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||(i&&date<=data[i-1][0])||r.length!==h.length||r.some(x=>!(+x>0&&+x<1e14)))throw Error('Check date order, column count and positive prices on line '+(i+2))})
names=h;D=data.map(r=>r[0]);P=h.map((_,j)=>data.map(r=>+r[j+1]));source=isDemo?'Synthetic demo · fictional weekdays':'Local file · user supplied'
$('date').innerHTML=D.map((d,i)=>'<option value="'+i+'">'+d+'</option>').slice(5).reverse().join('')
$('base').innerHTML=$('asset').innerHTML=h.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')
$('error').textContent=$('watch').value=$('status').textContent='';$('screen').selectedIndex=0;render()
}
function render(){
let t=val('date')
for(let o of $('days').options)o.disabled=+o.value>t
if(val('days')>t)$('days').value='5'
let n=val('days'),m=$('screen').selectedIndex,symbols=$('watch').value.toUpperCase().split(/[, ]+/).filter(Boolean)
$('source').textContent=source+' · '+D[t]+' · Benchmark '+names[0]
let ret=(a,j=t,k=n)=>j>=k?pct(a[j],a[j-k]):null,rs=P.map(a=>a.slice(t-n+1,t+1).map((x,i)=>pct(x,a[t-n+i]))),down=rs[0].flatMap((x,i)=>x<0?[i]:[])
function ranks(j){let a=P.map((p,i)=>[i,ret(p,j)]).slice(1).sort((a,b)=>b[1]-a[1]);let ranks=[],rank=1;a.forEach(([i,x],k)=>{if(k&&x!==a[k-1][1])rank=k+1;ranks[i]=x==null?null:rank});return ranks}
let R=ranks(t),W=ranks(t-5),M=ranks(t-21),bench=ret(P[0]),all=P.slice(1).map((a,j)=>{
let i=j+1,z=down.map(k=>rs[i][k]),x=ret(a),c=corr(rs[0],rs[i]),u=z.filter(x=>x>0).length
return {i,x,c,u,av:mean(z),keep:[true,x>Math.max(0,bench),z.length>=8&&u>z.length/2&&mean(z)>0,x>0&&c!==null&&Math.abs(c)<.3,W[i]!=null&&W[i]>R[i],[5,21,30,63].every(k=>ret(a,t,k)>0),W[i]!=null&&W[i]<R[i]][m]}})
let leaders=all.filter(q=>R[q.i]===1).map(q=>names[q.i]),moves=all.filter(q=>W[q.i]!=null&&W[q.i]>R[q.i]).sort((u,v)=>(W[v.i]-R[v.i])-(W[u.i]-R[u.i])),top=moves[0]?.i
$('brief').textContent=leaders.join(', ')+' led over '+n+' sessions. '+all.filter(q=>ret(P[q.i],t,1)>0).length+' of '+all.length+' assets rose in the last session.'+(top?' '+names[top]+' climbed from rank '+W[top]+' to '+R[top]+' in five sessions.':'')+' '+all.filter(q=>q.av>0).length+' had a positive average on benchmark down days'+(down.length?' ('+down.length+' observations).':'. No down days in this window.')
let selected=all.filter(a=>a.keep&&(!symbols.length||symbols.includes(names[a.i]))).sort((a,b)=>R[a.i]-R[b.i])
$('breadth').innerHTML=[[names[0],fmt(bench)],['Positive',all.filter(a=>a.x>0).length+' / '+all.length],['Beat benchmark',all.filter(a=>a.x>bench).length+' / '+all.length],['Down days',down.length+' / '+n]].map(([l,x])=>'<div>'+l+'<strong>'+x+'</strong></div>').join('')
let head=['Symbol','Rank','5d ago','21d ago','Return','Gap (pp)','Corr.','Up on red','Mean on red'],rows=selected.map(({i,x,c,u,av})=>[names[i],R[i],W[i]??'—',M[i]??'—',fmt(x),(x-bench).toFixed(2),c?.toFixed(2)??'—',u+'/'+down.length,fmt(av)])
results=[head,...rows];table('rankings',head,rows)
table('participation',['Through','Up 1d','Above 20','Above 50','Above 200','Highs','Lows'],[t,t-5,t-21].filter(j=>j>=1).map(j=>[D[j],P.slice(1).filter(a=>a[j]>a[j-1]).length,...[20,50,200,252,-252].map(k=>j+1<Math.abs(k)?'—':P.slice(1).filter(a=>{let w=a.slice(j+1-Math.abs(k),j+1);return k===252?a[j]===Math.max(...w):k<0?a[j]===Math.min(...w):a[j]>mean(w)}).length)]))
table('matrix',['Symbol','r vs '+names[val('base')]],rs.map((a,i)=>[names[i],corr(a,rs[val('base')])?.toFixed(3)??'—']).filter((_,i)=>i!==val('base')).sort((a,b)=>parseFloat(b[1])-parseFloat(a[1])))
let a=P[val('asset')],s=val('streak'),g=val('trend'),f=val('forward'),events=[],base=[],months=Array.from({length:12},()=>[]),end
for(let j=0;j<=t;j++){
if(j<t&&D[j].slice(0,7)!==D[j+1].slice(0,7)){
if(end!=null&&(+D[j].slice(0,4)*12+ +D[j].slice(5,7))-(+D[end].slice(0,4)*12+ +D[end].slice(5,7))===1)months[+D[j].slice(5,7)-1].push(pct(a[j],a[end]))
end=j}
if(j+f>t)continue
let x=ret(a,j+f,f);base.push(x)
if(j>=s&&a.slice(j-s+1,j+1).every((v,i)=>v<a[j-s+i])&&(!g||j>=g-1&&a[j]>mean(a.slice(j-g+1,j+1))))events.push([D[j],D[j+f],x,pct(Math.min(...a.slice(j,j+f+1)),a[j])])
}
function metrics(x){return [x.length,fmt(med(x)),fmt(mean(x)),fmt(x.length?100*x.filter(v=>v>0).length/x.length:null),fmt(Math.min(...x)),fmt(Math.max(...x))]}
const fields=['Count','Median','Mean','Positive','Worst','Best']
table('stats',['Sample',...fields],[['Matches',...metrics(events.map(r=>r[2]))],['All dates',...metrics(base)]])
table('events',['Start','End','Return','Worst vs start'],events.map(([d,e,x,y])=>[d,e,fmt(x),fmt(y)]))
table('months',['Month',...fields],months.map((x,i)=>['Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[i],...metrics(x)]))
}
$('file').onchange=async e=>{let file=e.target.files[0];if(!file)return;try{if(file.size>15000000)throw Error('Maximum size is 15 MB.');init((await file.text()).trim().toUpperCase().split(/\r?\n/).map(l=>l.split(',').map(x=>x.trim().replace(/^"|"$/g,''))),false)}catch(err){$('error').textContent=err.message+'. Previous data retained.'}e.target.value=''}
$('example').onclick=()=>csv(demo,'synthetic-prices');$('demo').onclick=()=>init(demo,true);$('export').onclick=()=>csv(results,(source.startsWith('Synthetic')?'demo-':'screen-')+D[val('date')])
let fields=['days','screen','watch','streak','trend','forward']
$('save').onclick=()=>{try{localStorage.setItem('ttFilters',JSON.stringify(fields.map(id=>$(id).value)));$('status').textContent='Saved on this device. Prices excluded.'}catch{$('status').textContent='Storage unavailable.'}}
$('load').onclick=()=>{try{let x=JSON.parse(localStorage.getItem('ttFilters'));fields.forEach((id,i)=>$(id).value=x[i]);render();$('status').textContent='Filters restored.'}catch{$('status').textContent='No saved filters available.'}}
document.querySelectorAll('.desk select').forEach(e=>e.onchange=render);$('watch').oninput=render;init(demo,true)
})()
