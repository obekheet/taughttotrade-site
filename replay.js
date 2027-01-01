(()=>{
const $=id=>document.getElementById(id),t=$('time'),r=$('rule'),d=$('delay')
let timer
const prices=Array.from({length:72},(_,i)=>100+6*Math.sin((i-13)*Math.PI/10)+1.5*Math.sin(i*.8)+(i===17?5:0)+i*.07)
const bars=prices.map((c,i)=>{const o=prices[i-1]??c;return {o,c,h:Math.max(c,o)+(i===17?2:1),l:Math.min(c,o)-1}})
function draw(){
let n=+t.value,k=Math.min(15,Math.max(1,Math.floor(+d.value))),a=bars.slice(0,n),mode=r.value,state='neutral',f=a[0].c,latest=-1
const y=v=>285-(v-88)*9,x=i=>10+i*11
let s='<svg role="img" aria-label="Synthetic price replay through bar '+n+'" viewBox="0 0 810 310">'
for(let p=90;p<=115;p+=5)s+='<path stroke="#23304a" d="M0 '+y(p)+'h810"/>'
a.forEach(({o,c,h,l},i)=>{
let color=c>=o?'#79dfbe':'#fe9189',X=x(i)
s+='<path stroke="'+color+'" d="M'+X+' '+y(h)+'V'+y(l)+'"/><rect fill="'+color+'" x="'+(X-3)+'" width="6" y="'+y(Math.max(o,c))+'" height="'+Math.max(1,Math.abs(y(c)-y(o)))+'"/>'
if(mode==='range'){f=Math.max(c-k,Math.min(c+k,f));s+='<circle cx="'+X+'" cy="'+y(f)+'" r="3" fill="#ffbe57"/>'}
else if(mode==='ssl'&&i>=k-1){
const avg=b=>a.slice(i-k+1,i+1).reduce((z,w)=>z+w[b],0)/k
state=c>avg('h')?'up':c<avg('l')?'down':state
s+='<rect x="'+(X-5)+'" y="277" width="10" height="6" fill="'+({neutral:'#aaa',up:'#79dfbe',down:'#fe9189'})[state]+'"/>'}
else if(i>=2*k&&['zone','pivot'].includes(mode)&&a.slice(i-2*k,i+1).every((b,j)=>j===k||b.h<a[i-k].h)){
latest=i-k
let Y=y(a[latest].h)-10
s+='<circle fill="#ffbe57" cx="'+x(latest)+'" cy="'+Y+'" r="5"/><path d="M'+x(latest)+' '+Y+'h'+(11*k)+'" stroke="#889bbc" stroke-dasharray="3 3"/><rect x="'+(X-4)+'" y="'+(Y-4)+'" width="8" height="8" fill="#659aff"/>'
}})
if(mode==='zone'&&latest>=0)s+='<path stroke="#ffbe57" stroke-width="3" d="M'+x(latest+k)+' '+y(a[latest].h)+'H'+x(n-1)+'"/>'
$('plot').innerHTML=s+'<text x="10" y="302" fill="#dce6ff">BAR '+n+' / 72</text></svg>'
$('setting').firstElementChild.textContent=mode==='ssl'?'Average length':mode==='range'?'Distance in points':'Bars on each side'
$('finding').textContent='Bar '+n+' · Close '+a.at(-1).c.toFixed(2)+' · '+(mode==='range'?'Filtered value '+f.toFixed(2):mode==='ssl'?(n<k?'Waiting for enough bars':'State '+state):latest<0?'No confirmed pivot high yet.':'Latest high at bar '+(latest+1)+' confirmed at bar '+(latest+1+k)+', '+k+' bars later.')
}
function stop(){clearInterval(timer);timer=null;$('play').textContent='Play'}
function step(delta){t.value=+t.value+delta;draw();if(+t.value===72)stop()}
$('play').onclick=()=>{if(timer)return stop();if(+t.value===72)t.value=1;$('play').textContent='Pause';timer=setInterval(()=>step(1),550)}
$('prev').onclick=()=>{stop();step(-1)};$('next').onclick=()=>{stop();step(1)};$('restart').onclick=()=>{stop();t.value=1;draw()}
r.value=new URLSearchParams(location.search).get('rule')||'pivot';if(!r.value)r.value='pivot'
t.oninput=r.onchange=draw;d.onchange=()=>{d.value=Math.max(1,Math.min(15,Math.floor(+d.value)));draw()};draw()
})()
