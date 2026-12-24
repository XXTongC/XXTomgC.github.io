// All graph coordinates and calculations use milliseconds, except filterSamples (seconds).
const num = x => Number(x.toFixed(2)).toString();
const ms = x => num(x) + ' ms';
const value = id => Number(get(id).value);
const cycles = x => Math.ceil(x - 1e-9); // Include an exact hit on the refresh boundary.
const slot = (t, label, style) =>
  '<div class="slot '+style+'">'+ms(t)+'<b>'+label+'</b></div>';

function experiment(id, draw) {
  const section = get(id);
  const buttons = section.querySelectorAll('[data-values]');
  function update() {
    section.querySelectorAll('input').forEach(input => {
      input.labels[0].querySelector('output').value = input.value + input.dataset.unit;
    });
    buttons.forEach(button => {
      const entries = Object.entries(JSON.parse(button.dataset.values));
      button.setAttribute('aria-pressed', entries.every(([key,n]) => value(key) === n));
    });
    draw();
  }
  buttons.forEach(button => button.onclick = () => {
    for (const [key,n] of Object.entries(JSON.parse(button.dataset.values))) get(key).value = n;
    update();
  });
  section.addEventListener('input',update);
  update();
}

const navy = '#12334b', green = '#006d65', amber = '#ae410f', blue = '#22579c';
const colors = ['#c4eee3','#d6e8fc','#ffe3c9','#e9e0fb','#d7e8ed'];
function label(x,y,s,color=navy,align='middle',size=16) {
  return '<text x="'+x+'" y="'+y+'" text-anchor="'+align+'" fill="'+color+'" font-size="'+size+'">'+s+'</text>';
}
function line(x,y,u,v,color='#d6e3ea',dash='',width=1) {
  return '<line x1="'+x+'" x2="'+u+'" y1="'+y+'" y2="'+v+'" stroke="'+color+'" stroke-width="'+width+'" stroke-dasharray="'+dash+'"/>';
}
function box(x,y,w,h,fill,title='') {
  return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="4" fill="'+fill+'"><title>'+title+'</title></rect>';
}

// Rows hold ordered [start, duration, label, color] records. Blank time is idle.
function timeline(id, end, rows, marks=[], ticks=5) {
  const x = t => 87 + 596*t/end;
  const bottom = 17 + rows.length*46;
  let svg = '';
  for(let i=0;i<=ticks;i++) {
    const t=end*i/ticks;
    svg+=line(x(t),10,x(t),bottom)+label(x(t),bottom+20,num(t)+(i===ticks?' ms':''));
  }
  rows.forEach(([name,spans],i) => {
    const y=18+i*46;
    svg+=label(75,y+21,name,navy,'end');
    for(const [start,duration,word,fill] of spans) {
      const w=x(duration)-x(0);
      if(w<=0) continue;
      svg+=box(x(start),y,Math.max(.5,w-1),32,fill,word+' · '+ms(start)+' → '+ms(start+duration));
      if(w>word.length*12+5) svg+=label(x(start)+w/2,y+22,word);
    }
  });
  for(const [time,color] of marks) svg+=line(x(time),6,x(time),bottom,color,'5 3',2);
  get(id).innerHTML=svg;
}

function fifo(count,T,cost) {
  // F0 is on screen. The image from F(i-count) is free when its successor flips.
  const frames=[{start:0,end:0,tick:0}];
  for(let i=1;i<=8;i++) {
    const free=frames[Math.max(0,i-count+1)].tick*T;
    const start=Math.max(frames[i-1].end,free);
    const end=start+cost;
    frames.push({start,end,tick:Math.max(frames[i-1].tick+1,cycles(end/T))});
  }
  let html='',current=0;
  for(let tick=1;tick<=8;tick++) {
    const fresh=frames[current+1].tick===tick;
    if(fresh) current++;
    html+=slot(tick*T,'F'+current,fresh?'ready':'rep');
  }
  return {frames,html,repeats:8-current};
}
experiment('swap', () => {
  const T=1000/value('refresh'), cost=value('renderMs');
  const a=fifo(2,T,cost), b=fifo(3,T,cost);
  const f=a.frames[1], u=a.frames[2], v=b.frames[2];
  get('double').innerHTML=a.html;
  get('triple').innerHTML=b.html;
  get('swapStats').innerHTML=stat('刷新周期',ms(T))+stat('双缓冲重复',a.repeats+' 次')+stat('三缓冲重复',b.repeats+' 次');
  const gain=(u.tick-v.tick)*T;
  get('swapText').innerHTML='<p><strong>先找 F1。</strong>两边都在 '+ms(f.end)+' 画好，在 '+ms(f.tick*T)+' 翻转。'+
    (f.tick>1?'前 '+(f.tick-1)+' 次刷新只能继续读 F0。':'第一轮刷新就能换图。')+'</p>'+
    '<p><strong>再看 F2。</strong>双缓冲到 '+ms(u.start)+' 才有地方画，'+ms(u.end)+' 就绪，'+ms(u.tick*T)+' 显示。三缓冲可以在 '+ms(v.start)+' 动笔，'+ms(v.end)+' 就绪，'+ms(v.tick*T)+' 显示。'+
    (gain>0?'这次提前了 '+ms(gain)+'。'+(b.repeats<a.repeats?'八次刷新里共多看到 '+(a.repeats-b.repeats)+' 张新图。':'在前八次刷新里，两边显示的新图总数仍然相同。'):
    '两边赶上同一个刷新点。三缓冲的 F2 在呈现前排队 '+ms(v.tick*T-v.end)+'。'+
    (u.start===v.start?'两边连开工时间也相同，第三张图暂时派不上用场。':'比双缓冲多等 '+ms(u.start-v.start)+'。'))+'</p>';
});

experiment('pipeline', () => {
  const names=['GT','RT','RHI','GPU'];
  const costs=names.map(name=>value(name.toLowerCase()+'Ms'));
  const ends=costs.map(()=>0), rows=names.map(n=>[n,[]]);
  let wait='';
  for(let n=0;n<5;n++) {
    // The frame starts at its own GT tick. Earlier GT ticks belong to other frames.
    let ready=ends[0], waits=[];
    costs.forEach((cost,i) => {
      const start=Math.max(ready,ends[i]);
      if(start>ready) waits.push(names[i]+' 前等 '+ms(start-ready));
      rows[i][1].push([start,cost,'F'+n,colors[n]]);
      ready=ends[i]=start+cost;
    });
    if(n===4) wait=waits.join('，');
  }
  const total=costs.reduce((a,b)=>a+b), step=Math.max(...costs);
  const bottleneck=names.filter((name,i)=>costs[i]===step).join('、');
  const last=ends[3], age=last-4*costs[0];
  timeline('stages',Math.ceil(last/5)*5,rows);
  get('stageStats').innerHTML=stat('F0 走完全程',ms(total))+stat('稳态间隔',ms(step))+stat('F4 走完全程',ms(age));
  get('stageText').innerHTML='<p><strong>顺着 F0 的颜色读。</strong>'+costs.join(' + ')+' = '+ms(total)+'。最慢的 '+bottleneck+' 每帧用 '+ms(step)+'，于是稳态吞吐量约为 '+num(1000/step)+' FPS。</p>'+
    '<p><strong>换到 F4。</strong>GT 在 '+ms(4*costs[0])+' 开始，GPU 在 '+ms(last)+' 结束。'+
    (wait?wait+'。从开工到完成，F4 比 F0 多用了 '+ms(age-total)+'。如果让 GT 继续提前跑，这段等待还会增长。':
    '各段一就绪就能开工，后面的阶段都跟得上 GT。')+'从 F3 到 F4 的完成间隔仍是 '+ms(step)+'。</p>'+
    '<p>只把 GPU 耗时减半，稳态间隔'+(step>Math.max(...costs.slice(0,3))?
      '会降到 '+ms(Math.max(...costs.slice(0,3),costs[3]/2))+'。':'仍是 '+ms(step)+'，因为 '+names.slice(0,3).filter((_,i)=>costs[i]===step).join('、')+' 也需要这么久。')+'</p>';
});

experiment('sample', () => {
  const s=value('sampleAt'), w=value('workMs'), pos=value('scanRow')/100;
  const missed=s<25;
  const read=s+(missed?20:0), due=missed?60:40;
  const ready=read+w, flip=Math.max(due,20*cycles(ready/20));
  const visible=flip+20*pos;
  const jobs=[[s,w,missed?'旧状态':'含输入',missed?colors[4]:colors[0]]];
  if(missed) jobs.push([read,w,'含输入',colors[0]]);
  const axisEnd=visible>80?100:80;
  timeline('samplePlot',axisEnd,[
    ['采样后',jobs],['等翻转',[[ready,flip-ready,'等待',colors[2]]]],
    ['扫描',[[flip,visible-flip,'到目标行',colors[1]]]]
  ],[[25,green],[40,amber],[flip,blue]],axisEnd/20);
  get('sampleStats').innerHTML=stat('首次读到输入',ms(read))+stat('目标行扫描',ms(visible))+stat('输入到该行',ms(visible-25));
  get('sampleText').innerHTML='<p><strong>'+(missed?'这一轮错过了输入。':'这一轮读到了输入。')+'</strong>事件在第 25 ms 可用，首次采样在第 '+s+' ms。'+
    (missed?'要到 '+ms(read)+' 的下一次采样才会带上它，这一帧原定在 60 ms 显示。':'从事件到采样等了 '+ms(s-25)+'。')+'</p>'+
    '<p>含输入的图在 '+ms(read)+' + '+ms(w)+' = '+ms(ready)+' 就绪，'+
    (ready>due?'晚了 '+ms(ready-due)+'，只能顺延一个周期':ready===due?'恰好赶上，没有余量':'还剩 '+ms(due-ready))+
    '。从 '+ms(flip)+' 开始扫描，再过 '+ms(20*pos)+' 扫到目标行。'+
    (25+w<=40?'想赶上 40 ms，采样要落在 25 到 '+ms(40-w)+' 之间。':'即使输入一到就采样，也得缩短 '+ms(w-15)+' 的工作才能赶上 40 ms。')+'</p>';
});

experiment('motion', () => {
  const a=value('simSwing'), b=value('displaySwing');
  const odd=1000*(10-a)/(10-b), even=1000*(10+a)/(10+b);
  const x=t=>60+t*10, y=s=>206-s*3;
  let svg='';
  for(let t=0;t<=60;t+=10) {
    svg+=line(x(t),22,x(t),206)+line(60,y(t),660,y(t));
    svg+=label(x(t),232,t+(t===60?' ms':''))+label(48,y(t)+6,t,navy,'end');
  }
  svg+=label(18,17,'cm')+line(x(0),y(0),x(60),y(60),amber,'6 5',2);
  let t=0,d=0;
  for(let i=0;i<=6;i++) {
    if(i>0) {
      const sign=i%2?-1:1;
      const dt=10+sign*b, dx=10+sign*a;
      svg+=line(x(t),y(d),x(t+dt),y(d+dx),green,'',3);
      t+=dt; d+=dx;
    }
    svg+='<circle cx="'+x(t)+'" cy="'+y(d)+'" r="5" fill="'+green+'"/>';
    if(i%2) svg+=label(x(t),y(d)+(a>=b?24:-14),d+' cm',green);
  }
  get('motionPlot').innerHTML=svg;
  get('motionStats').innerHTML=stat('第一段位移',(10-a)+' cm')+stat('第二段位移',(10+a)+' cm')+stat('全程均速','1000 cm/s');
  get('motionText').innerHTML='<p>第一段用 '+ms(10-b)+' 走 '+(10-a)+' cm，第二段用 '+ms(10+b)+' 走 '+(10+a)+' cm。换算到每秒，速度依次是 <strong>'+num(odd)+' 和 '+num(even)+' cm/s</strong>。</p>'+
    '<p>'+(a===b?'两段的时间与位移正好成比例。'+(a?'刷新间隔仍在变化，但点都落在匀速线上。':'两只钟都在等间隔前进。'):
    '第一个点比匀速位置'+(a>b?'落后':'超前')+' '+Math.abs(a-b)+' cm，状态年龄相应'+(a>b?'增加':'减少')+' '+ms(Math.abs(a-b))+'。到第 20 ms，偏差又归零。')+
    '六段合计走了 60 cm，用时 60 ms。'+
    (a!==b && b!==0?'直接平均两个速度会得到 '+num((odd+even)/2)+' cm/s。两段用时不同，要用总位移除以总用时。':'用总位移除以总用时，均速仍是 1000 cm/s。')+'</p>';
});

experiment('lab1', () => {
  const k=value('reserve'), h=value('stop'), c=value('rebuild'), T=1000/value('rate');
  const R=value('phase') || T;
  const first=h+c, due=R+k*T, gap=due-first;
  const repeats=Math.max(0,cycles(-gap/T)), need=Math.max(0,cycles((first-R)/T));
  const flip=due+repeats*T;
  let html='';
  for(let i=0;i<Math.max(8,k+repeats+2);i++) {
    const old=i<k, late=i<k+repeats;
    html+=slot(R+i*T,old?'储备':late?'重复':'新图',old?'':late?'rep':i===k+repeats?'ready focus':'ready');
  }
  get('track').innerHTML=html;
  get('stats').innerHTML=stat('首张新图就绪',ms(first))+stat('首个空位',ms(due))+stat('重复旧图',repeats+' 次');
  get('says').innerHTML='<p>从停顿开始算，下一次刷新还剩 '+ms(R)+'。'+k+' 张储备把截止点推到 '+num(R)+' + '+k+' × '+num(T)+' ≈ <strong>'+ms(due)+'</strong>。恢复图在 '+h+' + '+c+' = '+ms(first)+' 就绪。'+
    (repeats?'晚了 '+ms(-gap)+'，从 '+ms(due)+' 开始重复，到 '+ms(flip)+' 才有新图。':
    (Math.abs(gap)<1e-8?'恰好赶上，余量为零。':'还剩 '+ms(gap)+'，可以在 '+ms(flip)+' 换上新图。'))+'</p>'+
    '<p>要一次也不重复，至少需要 <strong>'+need+' 张</strong>按时交付的储备。'+
    (due<c?'当前即使取消停顿，生成新图也来不及。':'保持当前储备，停顿最多能持续 '+ms(due-c)+'。')+
    (need>k?'还差 '+(need-k)+' 张。':'再多一张会把这张恢复图的翻转推迟 '+ms(T)+'。')+'</p>';
});

function filterSamples(peak,shorts) {
  // The plugin compares double inputs in seconds against single-precision settings.
  const T=1/60, mitigation=Math.fround(.07), passthrough=Math.fround(.1);
  const times=Array(10).fill(T), results=[];
  const total=()=>times.reduce((a,b)=>a+b,0);
  let remaining=0;
  for(let f=0;f<24;f++) {
    const input=f===0 ? peak/1000 : f<=shorts ? .002 : T;
    let output=input, mode='直通';
    if(input>=passthrough) {
      remaining=10;
    } else {
      output=times.shift();
      times.push(input);
      if(input>=mitigation) remaining=10;
      if(remaining>0) {
        mode='缓解';
        times.fill(total()/times.length);
        remaining--;
      } else {
        mode='吸收';
        for(let i=times.length-2;i>=0;i--) {
          const neighbor=times[i+1];
          if(times[i]<=neighbor) continue;
          let j=i+1, sum=times[i];
          while(j<times.length && times[j]<=neighbor) sum+=times[j++];
          times.fill(sum/(j-i),i,j);
        }
      }
    }
    results.push({x:input*1000,y:output*1000,samples:times.map(t=>t*1000),
      m:remaining,mode,total:total()*1000});
  }
  return results;
}

const roundX = i => 52 + i*27.6;
function drawFilter(r,selected) {
  const top=Math.max(60,Math.ceil(r[0].x/40)*40);
  const Y=n=>204-178*n/top;
  let svg=box(roundX(selected)-11,12,22,196,'#e3f3ef');
  for(let i=0;i<=4;i++) {
    const v=top*i/4;
    svg+=line(47,Y(v),706,Y(v))+label(38,Y(v)+5,v,navy,'end');
  }
  for(const i of [0,3,7,11,15,19,23]) svg+=label(roundX(i),228,i+1);
  svg+=line(roundX(selected),12,roundX(selected),207,navy,'3 4');
  for(const key of ['x','y']) {
    const c=key==='y'?green:amber;
    svg+='<polyline fill="none" points="'+r.map((b,i)=>roundX(i)+','+Y(b[key])).join(' ')+'" stroke="'+c+'" stroke-width="3" '+(key==='x'?'stroke-dasharray="7 5"':'')+'/>';
    r.forEach((v,i)=>svg+='<circle cx="'+roundX(i)+'" cy="'+Y(v[key])+'" r="'+(i===selected?5:3)+'" fill="'+c+'"><title>第 '+(i+1)+' 轮 · '+fmt(v[key])+' ms</title></circle>');
  }
  get('dtplot').innerHTML=svg;
  const plot=get('dtplot').parentElement;
  const cursor=roundX(selected)*get('dtplot').clientWidth/720;
  if(cursor<plot.scrollLeft+12 || cursor>plot.scrollLeft+plot.clientWidth-12) {
    plot.scrollLeft=cursor-plot.clientWidth/2;
  }
}
get('dtplot').addEventListener('click',e=>{
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(get('dtplot').getScreenCTM().inverse());
  get('round').value=Math.round((p.x-roundX(0))/27.6)+1;
  get('round').dispatchEvent(new Event('input',{bubbles:true}));
});
experiment('lab2', () => {
  const peak=value('peak'), count=value('shorts'), n=value('round')-1;
  const r=filterSamples(peak,count), row=r[n], samples=row.samples;
  const baseline=1000/60;
  drawFilter(r,n);
  get('dvalues').innerHTML=stat('首轮模式',r[0].mode)+stat('首轮输出',fmt(r[0].y)+' ms')+stat('次轮输出',fmt(r[1].y)+' ms');
  get('windowCells').innerHTML=samples.map((v,i)=>'<span><small>'+(i===0?'队首':i===9?'队尾':i+1)+'</small>'+fmt(v)+'</span>').join('');
  const mode=row.mode==='直通'?'这次直接返回输入，十项都不动。':
    row.mode==='缓解'?'从原窗口总和中扣掉旧队首，再加上本轮输入。每项变为 ('+
      fmt(n?r[n-1].total:10*baseline)+' − '+fmt(row.y)+' + '+fmt(row.x)+') ÷ 10 ≈ '+fmt(samples[0])+' ms。':
    '先取旧队首，再从队尾向前检查相邻样本。'+
      (Math.abs(samples[9]-row.x)>.00001?'新样本参与了局部平均，队尾从 '+fmt(row.x)+' 变为 '+fmt(samples[9])+' ms。':'新样本仍留在队尾，数值没变。');
  const delta=row.total-10*baseline;
  const balance=Math.abs(delta)<.0005?'累计输入和输出相等（精确到 0.001 ms）。':
    '累计输出比输入'+(delta>0?'少':'多')+' '+fmt(Math.abs(delta))+' ms。窗口总和也相应'+(delta>0?'增加':'减少')+'了这么多。';
  get('windowDetail').innerHTML='<p><strong>第 '+(n+1)+' 轮 · '+row.mode+'</strong>　输入 '+fmt(row.x)+' ms，本轮输出 <strong>'+fmt(row.y)+' ms</strong>，更新后队首是 <strong>'+fmt(samples[0])+' ms</strong>。'+mode+'</p>'+
    '<p>还剩 '+row.m+' 次整窗缓解。'+balance+
    (n<23?'下一轮输入 '+fmt(r[n+1].x)+' ms，将读出 '+fmt(r[n+1].y)+' ms。':'这是图中的最后一轮。')+'</p>';
  const max=Math.max(...r.map(a=>a.y)), index=r.findIndex(a=>a.y===max);
  get('ddetail').textContent='这 24 轮里，输出最高为 '+fmt(max)+' ms，首次出现在第 '+(index+1)+' 轮。'+
    (peak===70||peak===100?'阈值按源码的单精度常量比较，整数 '+peak+' ms 略低于对应阈值。把尖峰调大 1 ms 再看首轮模式。':
    r[0].mode==='直通'?'尖峰原样输出。把轮次移到第 2 轮，检查整窗平均的结果。':
    '这次把输入峰值压低了 '+fmt(peak-max)+' ms。调节短帧个数，观察峰值何时出现。')+
    '第 24 轮结束时，累计输入减输出为 '+fmt(r[23].total-10*baseline)+' ms。';
});

experiment('queues', () => {
  const base=value('baseMs'), ao=value('aoMs'), light=value('lightMs');
  const g=2+base+3, c=5+ao, join=Math.max(g,c), end=join+light+2;
  const graphics=[[0,2,'深度',colors[4]],[2,base,'Base',colors[1]],[2+base,3,'阴影',colors[1]],
    [g,join-g,'等',colors[2]],[join,light,'光照',colors[0]],[join+light,2,'后期',colors[0]]];
  const compute=[[0,5,'灯光剔除',colors[3]],[5,ao,'AO',colors[3]],[c,join-c,'等',colors[2]]];
  timeline('joinPlot',Math.ceil(end/5)*5,[['图形',graphics],['计算',compute]],[[join,green]]);
  get('queueStats').innerHTML=stat('图形分支',ms(g))+stat('计算分支',ms(c))+stat('汇合后',ms(light+2));
  const diff=Math.abs(g-c), cut= Math.min(3,Math.max(base,ao)-1);
  get('queueText').innerHTML='<p><strong>'+(g===c?'两条分支同时完成':(g>c?'图形':'计算')+'分支晚到 '+ms(diff))+'。</strong>光照必须等到第 '+ms(join)+' 才能开始。整帧用时 max('+g+', '+c+') + '+light+' + 2 = <strong>'+ms(end)+'</strong>，'+
    (end===19?'和原题一样长。':'比原题'+(end>19?'多':'少')+ms(Math.abs(end-19))+'。')+'</p>'+
    '<p>'+(diff?'如果把 '+(g>c?'BasePass':'AO')+' 再缩短 '+ms(cut)+'，整帧能省 '+ms(Math.min(cut,diff))+'。'+
    (cut>diff?'其余 '+ms(cut-diff)+' 会花在等另一条队列上。':'单独优化较早结束的分支，汇合时刻不会动。'):
    '单独缩短任意一条分支，另一条仍会把光照留在原地。')+
    (light>1?'光照在汇合之后，缩短 1 ms 就能让终点提前 1 ms。':'光照已经调到实验的最短值。')+'</p>';
});
