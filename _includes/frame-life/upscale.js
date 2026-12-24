const patch=get('pixelGrid');
function moveSample(event) {
  const rect=patch.getBoundingClientRect();
  // The range inputs clamp and snap to the same 5% steps as the keyboard controls.
  get('pixelX').value=(event.clientX-rect.left)*100/rect.width;
  get('pixelY').value=(event.clientY-rect.top)*100/rect.height;
  get('pixelY').dispatchEvent(new Event('input',{bubbles:true}));
}
patch.onpointerdown=event=>{
  if(!event.isPrimary || event.button!==0) return;
  patch.setPointerCapture(event.pointerId);
  moveSample(event);
};
patch.onpointermove=event=>{
  if(patch.hasPointerCapture(event.pointerId)) moveSample(event);
};

// The two selectors describe target view sizes, not physical allocations or GPU times.
experiment('upscale', () => {
  const height=value('sceneHeight'), middle=value('postHeight');
  const width=h=>Math.round(h*16/9);
  const size=h=>width(h)+' × '+h;
  const area=h=>num(width(h)*h/10000)+' 万';
  const direct=middle===2160;
  const ratio=2160*2160/(middle*middle);
  get('resolutionStats').innerHTML=stat('A · 场景与景深',size(height))+
    stat('B · TSR 输出',size(middle))+stat('C · 屏幕 UI',size(2160));
  const tasks=['场景着色与景深','TSR 输出与后处理','UI 与后缓冲'];
  get('areaBars').innerHTML=[height,middle,2160].map((h,i)=>
    '<div><span>'+tasks[i]+'</span><span class="bar"><i style="width:'+
    (width(h)*h/(3840*2160)*100)+'%"></i></span><b>'+area(h)+'</b></div>').join('');
  const primary=num(height/middle*100), secondary=num(middle/2160*100);
  get('scaleReport').innerHTML='<p>按高度算，主比例为 <strong>'+primary+'%</strong>，二次比例为 <strong>'+
    secondary+'%</strong>。'+height+' ÷ '+middle+' × '+middle+' ÷ 2160 ≈ '+num(height/2160*100)+'%。'+
    (height===1080?'场景长宽各为最终画面的一半，像素数只占四分之一。':
    '相对 1080p，场景少算约 '+num(100*(1-width(height)*height/(1920*1080)))+'% 的像素。')+'</p>'+
    '<p>'+(direct?
      'TSR 已经输出 4K，可以跳过二次升采样。若某个后处理逐像素跑满整幅图，它要处理的像素数是 1440p 的 2.25 倍。':
      'TSR 先交出 '+middle+'p。若改成直接重建到 4K，同一个全尺寸后处理要读写约 '+num(ratio)+' 倍的像素。现在省下的这部分工作，要和新增的空间放大成本放在一起比较。')+
    '两条路径最后都在 4K 画准星。</p>';

  // One linear channel sampled inside a 2 × 2 patch, independent of the view size.
  const x=value('pixelX')/100,y=value('pixelY')/100;
  const samples=[.2,.6,.4,1];
  const weights=[(1-x)*(1-y),x*(1-y),(1-x)*y,x*y];
  const top=(1-x)*samples[0]+x*samples[1],bottom=(1-x)*samples[2]+x*samples[3];
  // Round half-up at the displayed precision, e.g. 0.5874999999999999 → 0.588.
  const filtered=Math.round(((1-y)*top+y*bottom+Number.EPSILON)*1000)/1000;
  const nearest=samples[(y>=.5?2:0)+(x>=.5?1:0)];
  get('sampleWeights').innerHTML=weights.map((weight,i)=>
    '<span>'+['左上','右上','左下','右下'][i]+'　'+samples[i]+'<b>'+num(100*weight)+'%</b></span>').join('');
  const cursor=patch.firstElementChild;
  cursor.style.left=x*100+'%';
  cursor.style.top=y*100+'%';
  patch.setAttribute('aria-label','采样点距左 '+num(x*100)+'%，距上 '+num(y*100)+'%');
  get('pixelReport').innerHTML='<p>上排插值得 '+fmt(top)+'，下排得 '+fmt(bottom)+'。再沿竖直方向算，'+
    fmt(top)+' × '+fmt(1-y)+' + '+fmt(bottom)+' × '+fmt(y)+' ≈ <strong id="combinedValue">'+fmt(filtered)+'</strong>。'+
    '改用最近邻会取 '+nearest+'。'+(x===.5||y===.5?'本例遇到等距时选右侧或下侧。':'')+'</p>'+
    '<p>'+(weights.some(w=>w===1)?'P 与原样本重合，两种滤波在这里给出同一个结果。':
      '当前有 '+weights.filter(w=>w>0).length+' 个样本参与。移动 P 时，双线性结果连续变化，最近邻只在跨过中线时换值。')+
    '这里没有读取上一帧。</p>';
});
