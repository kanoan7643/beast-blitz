// Original pixel icons. The atlas coordinates are square source windows in game pixels.
const glyphs = {
  save:'<path d="M4 3h13l4 4v14H3V3z M8 3v6h8V3 M7 21v-8h10v8"/>',
  book:'<path d="M12 6Q8 3 2 5v15q6-2 10 0 4-2 10 0V5q-6-2-10 1v14M6 9h2m-2 4h2m8-4h2m-2 4h2"/>',
  train:'<path d="M2 10v4M5 6v12M8 8v8m0-4h8m0-4v8m3-10v12m3-8v4" stroke-width="2.7"/>',
  music:'<path d="M6 16V6l13-3v10M6 10l13-3"/><circle cx="4" cy="18" r="2.6" fill="currentColor"/><circle cx="17" cy="15" r="2.6" fill="currentColor"/>',
  sun:'<circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  shield:'<path d="M12 2 3 5v6q0 7 9 11 9-4 9-11V5zM12 6v11"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M15 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="m16 10 5 5m0-5-5 5"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.3 9a2.75 2.75 0 1 1 4 2.45C12 12 12 13 12 13.4M12 16.6v.1"/>',
  lcd: '<rect x="2" y="4" width="20" height="15" rx="2"/><path d="M6 8h12M6 11.5h12M6 15h12" stroke-width="1.6"/>',
  wifi: '<path d="M2 8q10-9 20 0m-17 4q7-7 14 0m-11 4q4-4 8 0" stroke-width="2.6"/><circle cx="12" cy="19" r="1" fill="currentColor"/>',
  bot: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M10 1h4v3h-1v2h6v2h2v3h2v6h-2v2h-2v2H5v-2H3v-2H1v-6h2V8h2V6h6V4h-1z M6 10v6h12v-6z M8 12h3v3H8zm5 0h3v3h-3z"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V3H3v13h2"/>',
  share: '<path d="M12 15V3m-5 5 5-5 5 5M5 12H3v9h18v-9h-2"/>',
  check:'<path d="m4 12 5 5L20 6" stroke-width="3.6"/>',
  right:'<path d="m8 5 7 7-7 7" stroke-width="3"/>',
  return:'<path d="m9 5-6 6 6 6M3 11h12q6 0 6 7"/>',
  again:'<path d="M4 9a8 8 0 1 1 1 8M4 3v6h6"/>',
  sword:'<path fill="currentColor" stroke="none" d="M2 2h5l13 13-4 4L2 6zm20 0v5l-6 5-4-4 5-6zM8 12l4 4-6 6H2v-4zm7 9 6-7 1 2-2 3 2 2-2 2-3-3z"/>',
  fire:'<path stroke="none" fill="currentColor" d="M10 1q6 3 6 10l3-4c5 8 1 16-7 16S1 16 6 9l1 4q4-5 3-12z"/><path stroke="none" fill="#ffe278" d="M12 12q7 8 0 11-6-2 0-11z"/>',
  ice:'<path d="M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4m10 14-1-4 4-1M4 14l4 1-1 4M17 5l-1 4 4 1" stroke-width="1.8"/>',
  leaf:'<path fill="currentColor" stroke="none" d="M4 17C-1 3 14 6 21 2c3 20-11 20-15 17l-3 3-1-2 14-11z"/>',
  bolt:'<path fill="currentColor" stroke="none" d="M12 1H21l-7 9h6L6 24l4-11H4z"/>',
  fruit:'<g stroke="none" shape-rendering="crispEdges"><path fill="#611c50" d="M4 8h16v2h2v7h-2v3h-3v2H7v-2H4v-3H2v-7h2z"/><path fill="#fc415a" d="M4 8h7v2h2V8h7v8h-2v3H6v-3H4z"/><path fill="#ff8565" d="M5 8h5v6H5z"/><path fill="#fff3c1" d="M6 10h3v3H6z"/><path fill="#8aef60" d="M12 6h2V3h6v2h-2v2h-6z"/><path fill="#d88c55" d="M8 2h3v3h2v5h-2V6H8z"/></g>',
  crown:'<path fill="currentColor" d="M3 6l5 5 4-7 4 7 5-5-2 11H5zM6 20h12"/>',
  home:'<path d="m2 11 10-8 10 8M5 10v11h5v-7h4v7h5V10"/>',
  heart:'<path stroke="none" fill="currentColor" d="M2 5h2V3h6v2h4V3h6v2h2v8h-2v2h-2v2h-2v2h-2v2h-4v-2H8v-2H6v-2H4v-2H2z"/>',
};
export const icon = key => '<svg aria-hidden="true" viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+glyphs[key]+'</svg>';
const regions = [
  [[-6,4,590],[621,3,627],[8,629,612],[595,598,661]],
  [[24,10,597],[639,28,583],[31,634,580],[616,628,636]],
  [[-4,-6,626],[624,0,623],[0,622,628],[620,621,636]],
];
const cache=[];
export function atlas(stage) {
  if (!cache[stage]) {
    const im = new Image();
    im.src='assets/'+['rookie','wild','royal'][stage]+'.webp';
    cache[stage]=im.decode().then(()=>im);
  }
  return cache[stage];
}

export const sprite = (id,stage,extra='') => '<canvas class="sprite '+extra+'" data-id="'+id+'" data-stage="'+stage+'" aria-hidden="true"></canvas>';
export async function paint(canvas, lcd=false) {
  const id=+canvas.dataset.id, stage=+canvas.dataset.stage;
  const rev=canvas.rev=(canvas.rev||0)+1;
  const im = await atlas(stage);
  if (rev !== canvas.rev) return;
  const size = lcd ? 76 : 500;
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  const [x,y,w]=regions[stage][id];
  ctx.scale(size/w,size/w);
  ctx.translate(-x,-y);
  // Interlocking wing and fist silhouettes share a gutter in the first atlas.
  if (stage===0 && id>=2) {
    ctx.beginPath();
    const outline = id===2 ?
      [[0,625],[589,625],[589,892],[625,906],[625,1254],[0,1254]] :
      [[590,620],[1254,620],[1254,1254],[625,1254],[625,899],[590,892]];
    outline.forEach(([x,y])=>ctx.lineTo(x,y));
    ctx.clip();
  }
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(im,0,0);
  if (!lcd) return;
  const pixels=ctx.getImageData(0,0,size,size);
  const p=pixels.data;
  const palette=[[22,36,27],[63,77,50],[109,128,80],[163,180,114],[208,218,157]];
  for(let i=0;i<p.length;i+=4) {
    const v=.32*p[i]+.54*p[i+1]+.14*p[i+2];
    const n=(i>>2), d=((n+(n>>2))%2)*12;
    const color=palette[v<65+d?0:v<116+d?1:v<158+d?2:v<211+d?3:4];
    p[i]=color[0]; p[i+1]=color[1]; p[i+2]=color[2]; p[i+3]=p[i+3]<112?0:255;
  }
  ctx.putImageData(pixels,0,0);
}
export function drawAll(parent=document,lcd=false) {
  return Promise.all([...parent.querySelectorAll('canvas.sprite')].map(c=>paint(c,lcd)));
}
