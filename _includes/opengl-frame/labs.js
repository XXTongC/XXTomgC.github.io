(()=>{
'use strict'
const $=id=>document.getElementById(id)
const c=['#007a69','#2463a8','#ad540b','#80529a']
const line=(x,y,u,v,color='#b4cbd6',w=1,d='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+color+'" stroke-width="'+w+'" stroke-dasharray="'+d+'"/>'
const box=(x,y,w,h,f,r=5)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+f+'"/>'
const dot=(x,y,r,f)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'"/>'
const txt=(x,y,s,k='',a='middle')=>'<text x="'+x+'" y="'+y+'" class="'+k+'" text-anchor="'+a+'">'+s+'</text>'
const show=(id,s,note)=>{$(id).innerHTML=s;$(id+'Note').textContent=note}
function controls(name,f){
  const el=$(name+'Ctrl')
  el.addEventListener('input',f)
  el.addEventListener('click',e=>{
    if(e.target.tagName!=='BUTTON')return
    el.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===e.target)))
    f()
  })
  f()
}
const selected=id=>Number($(id+'Ctrl').querySelector('[aria-pressed=true]').value)

controls('belt',()=>{
 const angle=Number($('yaw').value), shadow=$('cast').checked, a=angle*Math.PI/180
 const p=t=>[360+Math.cos(t)*343,202+Math.sin(t)*343]
 let s=box(0,0,720,394,'#102b43',0)+'<path d="M360 202 L'+p(a-.53).join(' ')+' L'+p(a+.53).join(' ')+'Z" fill="#186368" stroke="#66e7c4" stroke-width="2"/>'
 let visible=0
 for(let i=0;i<72;i++){
   const t=i*Math.PI/36, r=142+18*Math.sin(i*8.7), x=360+r*Math.cos(t), y=202+r*Math.sin(t)
   const pass=Math.cos(t-a)>=Math.cos(.53+Math.asin(5/r))
   if(pass)visible++
   s+=dot(x,y,5,pass?'#7df5d6':shadow?'#ffc468':'#75889c')
 }
 s+=dot(360,202,10,'#fff')+txt(360,239,'相机','white')
 s+=txt(24,34,'俯视图 · '+angle+'°','white','start')+txt(24,342,'视锥相交 '+visible,'white','start')+txt(24,371,'生成矩阵 '+(shadow?72:visible),'white','start')
 show('belt',s,shadow?'启用投影后，示例保留全部 72 份矩阵。相机看不见的橙色实例也可能挡住光。':'视锥外的 '+(72-visible)+' 颗在组装模型矩阵前被排除。这里用二维半径 5 的圆代表三维包围球。')
})
controls('ribbon',()=>{
 const f=selected('ribbon'), w=+$('width').value, row=[],L=[],R=[]
 const curve=t=>[65+t*590,150-50*Math.sin(5*t)+14*t]
 for(let i=0;i<=14;i++){
   const t=i/14,[x,y]=curve(t),m=(-250*Math.cos(t*5)+14)/590,d=w*(1-.78*t)/Math.hypot(1,m)
   row.push([x,y]); L.push([x-m*d,y+d]); R.push([x+m*d,y-d])
 }
 const poly=(q,fill,stroke,sz=1)=>'<polyline points="'+q.map(p=>p.join(',')).join(' ')+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sz+'"/>'
 let s=box(0,0,720,298,'#102b43',0)
 if(f===2){
   for(let i=14;i>0;i--){
     let path=''
     for(let j=0;j<14;j++){
       const end=Math.min(1,(14-j)/3,(j+1)/2)
       const side=k=>[0,1].map(u=>row[j+u].map((v,z)=>v+(L[j+u][z]-v)*k*i/14))
       path+=poly([...side(1),...side(-1).reverse()],'rgba(255,'+(i<5?224:140)+',76,'+(.21*(1-j/16)*end)+')','none')
     }s+=path
   }
   for(let j=0;j<24;j++){const [x,y]=curve((j*7%24)/30);s+=dot(x,y+Math.cos(j*7)*w*1.15,1+j%3,'#ffb76a')}
   for(let j=14;j>=1;j--)s+=dot(65,150,j*4,'rgba(255,173,76,.105)')
   s+=dot(65,150,15,'#fff1b3')
 }else{
   if(f===1){
    s+=poly([...L,...R.slice().reverse()],'#184d65','none')+poly(L,'none','#76eddd',2)+poly(R,'none','#76eddd',2)
    L.forEach((p,i)=>{s+=line(...p,...R[i],'#7dc9ed',1.4);if(i)s+=line(...p,...R[i-1],'#7dc9ed',1.2)})
   }
   s+=poly(row,'none','#ffbc64',2)+row.map(p=>dot(...p,4,'#ffcf86')).join('')
 }
 s+=txt(25,35,['① 历史中心点','② 逐点向两侧展开','③ 多层发光示意'][f],'white','start')+txt(29,275,'头部 · 新','white','start')+txt(685,275,'尾部 · 旧','white','end')
 show('ribbon',s,['每个点代表一次历史采样。改变宽度不会改变流星的轨迹。','15 个中心点变成 30 个边顶点，每段两个三角形，一层共 28 个。','亮芯、外缘和火星叠在一起。这里用多层色带解释能量分布，实际片元按公式连续计算。'][f])
})
const raw=[
 [192887300,193140600,199783300,207583900,199813500,212010600,212262400],
 [210531100,210776200,217496100,225459300,217499500,229628500,229766000],
 [228286000,228523000,235718200,243521500,235744900,247802600,247962400]]
controls('trace',()=>{
 const mode=selected('trace'),x=t=>86+(t-192000000)/58000000*602
 let s=''
 for(let i=0;i<=55;i+=5){
   s+=line(86+i*602/58,42,86+i*602/58,225,'#d5e4ea')+txt(86+i*602/58,30,i,'tick')
 }
 s+=txt(697,30,'ms','tick')
 ;['世界','索引','绘制','交换'].forEach((p,i)=>s+=txt(20,72+i*47,p,'','start'))
 const h=mode===0?[raw[1][2],raw[1][3]]:[raw[1][0],raw[1][1]]
 s+=box(x(h[0]),41,x(h[1])-x(h[0]),144,'#ffdf9d',0)
 raw.forEach((v,i)=>{
  for(let j=0;j<3;j++){
   let l=x(v[j*2]),w=x(v[j*2+1])-l,top=50+j*47
   s+=box(l,top,w,30,j===2?c[1]:c[0],Math.min(4,w/2))
   if(j>0)s+=txt(l+w/2,top+21,121+i,'white')
   else s+=txt(l+7,top+21,121+i,'tick','start')
  }
  s+=dot(x(v[6]),206,6,c[2])+txt(x(v[6]),237,121+i,'tick')
 })
 const d=raw[1],a=mode?raw[0]:raw[1],i=mode?0:2
 const overlap=Math.max(0,Math.min(d[i+1],a[5])-Math.max(d[i],a[4]))/1e6
 s+=txt(360,275,'第 122 帧'+(mode?'世界更新 × 第 121 帧绘制':'索引 × 第 122 帧绘制')+'　交集 '+overlap.toFixed(4)+' ms','accent')
 show('trace',s,mode?'细黄条只有 0.2451 ms。GT 已经动手更新下一帧，RT 此刻仍在处理 121。':'索引和绘制各自用时约 7.96 和 12.13 ms。黄色交集计一次，不能直接把两段相加。')
})
let heat=''
for(let i=0;i<17*31;i++){
 const a=Math.floor(i/31)/8-1,e=1-Math.abs(a),t=Math.min(1,Math.max(0,(i%31)/17-.4*a*a)),l=t*t*(3-2*t)*e*e*(3-2*e)
 if(l>0)heat+=box(384+(i%31)*9.7,58+Math.floor(i/31)*8,9.8,8.2,'rgba(255,198,108,'+l+')',0)
}
$('heat').innerHTML=heat
controls('slots',()=>{
 const step=+$('step').value
 const states=[
 ['41 写入','空闲','未占用','GT 冻结第 41 帧，尚未发布。'],
 ['41 绘制','42 写入','41 使用','RT 读槽 A，GT 可以构建槽 B。谁也不改对方正在读的版本。'],
 ['41 待收','42 已发布','41 等待','两张票都在途。即使交换已返回，GT 尚未收回 41，43 不能开始推进世界。'],
 ['43 可取','42 绘制','41 等待','GT 收回 41 后槽 A 可复用。第 41 帧的 GPU 工作可能仍在读上传页，42 另取空页。'],
 ['43 可取','42 绘制','可重用','观测到页对应的栅栏完成，设备所有者才允许覆盖这一页。']]
 const v=states[step]
 let s=txt(26,36,'时刻 '+(step+1)+' / 5','accent','start')
 ;['CPU 槽 A','CPU 槽 B','上传页 0'].forEach((a,i)=>{
 const x=26+i*230,free=/空闲|可取|未占用|可重用/.test(v[i])
 s+=box(x,59,208,107,free?'#e0f2ed':i===2?'#ffead0':'#dceafa',10)+txt(x+104,95,a,'sub')+txt(x+104,136,v[i],free?'accent':'')
 })
 s+=txt(360,207,step===2?'第三张票被阻塞':step===3?'槽空闲，页仍忙':step===4?'两种所有权均已归还':'CPU 与 GPU 各自持有数据','accent')
 show('slots',s,v[3])
})
controls('gate',()=>{
 const O=Number($('overlap').value),H=Number($('cost').value),m=O-2*H
 let s=''
 ;[O,H*2].forEach((v,i)=>{
  const y=44+i*68
  s+=txt(26,y+24,i?'2 × H⁺':'O','', 'start')+box(132,y,455,33,'#e3ebf0')+box(132,y,v*.65,33,c[i?2:0])+txt(692,y+23,v+' μs','tick','end')
 })
 s+=txt(358,192,'余量 '+m+' μs　'+(m>0?'这一项通过':'这一项未通过'),m>0?'accent':'')
 $('hLabel').textContent='H⁺ '+H+' μs'
 show('gate',s,'假设每帧数值相同，其他条件另查。'+(m===0?'恰好两倍，严格大于条件失败。':m>0?'还有正余量，仍需两个场景族、六轮复现和实机对照。':'消耗掉交接开销后，剩余空间不足以满足二倍条件。'))
})
const nav=[...document.querySelectorAll('aside a[href^="#"]')], sections=nav.map(a=>$(a.hash.slice(1)))
function update(){
 let i=0
 sections.forEach((el,j)=>{if(el.getBoundingClientRect().top<=112)i=j})
 nav.forEach((el,j)=>el.classList.toggle('on',i===j))
 $('pick').value=nav[i].hash
 $('bar').style.width=Math.min(100,100*scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))+'%'
}
$('pick').onchange=e=>location.hash=e.target.value
$('print').onclick=()=>window.print()
addEventListener('scroll',update,{passive:true})
addEventListener('resize',update)
addEventListener('load',update)
update()
const pop=$('pop')
document.querySelectorAll('.enlarge').forEach(b=>b.onclick=()=>{
 const copy=b.firstElementChild.cloneNode(true)
 copy.removeAttribute('id')
 $('zoom').replaceChildren(copy)
 pop.showModal()
 $('zoom').scrollLeft=0
})
$('close').onclick=()=>pop.close()
pop.onclick=e=>{if(e.target===pop)pop.close()}
})()
