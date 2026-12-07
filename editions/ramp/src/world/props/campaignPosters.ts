import {rampMark} from '../../boardFinish.ts';

const ink='#161915', paper='#f4f0df', citron='#e4f222';
type Point = readonly [number, number];
type Brush = CanvasRenderingContext2D;

function polygon(g:Brush, points:readonly Point[], color:string) {
  g.fillStyle=color;g.beginPath();
  const [first,...rest]=points;
  g.moveTo(...first);
  for(const point of rest)g.lineTo(...point);
  g.fill();
}

function line(g:Brush,points:readonly Point[],color:string,width:number) {
  g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(...points[0]);
  for(const point of points.slice(1))g.lineTo(...point);
  g.stroke();
}

function disc(g:Brush,x:number,y:number,r:number,color:string) {
  g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
}

function lettering(g:Brush,words:string,x:number,baseline:number,font:string,color:string) {
  g.fillStyle=color;g.font=font;g.fillText(words,x,baseline);
}

function mark(g:Brush,x:number,y:number,scale:number,color:string) {
  for(const path of rampMark)polygon(g,path.map(p=>[x+p.x*scale,y+p.y*scale]),color);
}

// The NYC subway campaign, recast as a station diagram.
function transit(g:Brush) {
  g.fillStyle=citron;g.fillRect(0,0,1024,448);
  for(const [offset,color] of [[0,ink],[32,'#66804e'],[64,paper]] as const) {
    line(g,[[645+offset,-20],[645+offset,95],[780+offset,230],[780+offset,322],[940+offset,482]],color,19);
  }
  for(const [x,y] of [[645,61],[711,161],[780,287],[844,386]]) {
    disc(g,x,y,12,ink);disc(g,x,y,6,paper);
  }
  lettering(g,'Modern finance',42,154,'bold 78px Helvetica, Arial, sans-serif',ink);
  lettering(g,'runs on Ramp.',42,239,'bold 78px Helvetica, Arial, sans-serif',ink);
  g.fillStyle=ink;g.fillRect(46,345,496,3);
  mark(g,48,365,.62,ink);
  lettering(g,'NEW YORK CITY',110,392,'bold 20px monospace',ink);
}

// The ampersand and yellow wrecking ball from the hand-painted Treasury wall in Manhattan.
function treasury(g:Brush) {
  g.fillStyle=paper;g.fillRect(0,0,1024,448);
  for(let row=0;row<15;row++) {
    g.fillStyle='rgba(139,119,92,.18)';g.fillRect(0,row*32,1024,1);
    for(let x=(row%2)*43;x<1024;x+=86)g.fillRect(x,row*32,1,32);
  }
  const fracture:Point[]=[[366,221],[402,192],[399,145],[444,149],[466,102],[495,126],[546,95],
    [566,128],[615,122],[607,161],[649,184],[620,213],[645,245],[602,253],[608,292],
    [564,289],[544,333],[508,313],[480,341],[455,300],[408,299],[420,265]];
  polygon(g,fracture.map(([x,y])=>[x+7,y+8]),'#aa947c');
  polygon(g,fracture,ink);
  lettering(g,'&',445,280,'bold 169px Georgia, serif',citron);
  lettering(g,'High',33,180,'bold 81px Helvetica, Arial, sans-serif',ink);
  lettering(g,'returns',33,259,'bold 81px Helvetica, Arial, sans-serif',ink);
  lettering(g,'High',660,180,'bold 81px Helvetica, Arial, sans-serif',ink);
  lettering(g,'liquidity',660,259,'bold 81px Helvetica, Arial, sans-serif',ink);
  line(g,[[1006,-4],[919,72]],ink,7);disc(g,905,82,46,ink);disc(g,902,80,42,citron);
  mark(g,888,67,.43,ink);
  g.fillStyle=ink;g.fillRect(0,364,1024,84);
  lettering(g,'Ramp Treasury',35,418,'bold 38px Helvetica, Arial, sans-serif',paper);
  mark(g,936,379,.72,citron);
}

// A closing-bell trading screen. The case number is a small detail from the series' safe house.
function tradingFloor(g:Brush) {
  const monitor='#192d31',grid='#34504c', ticker='#b9de79';
  g.fillStyle=monitor;g.fillRect(0,0,1024,448);
  for(let y=38;y<368;y+=40)line(g,[[580,y],[992,y]],grid,2);
  for(let x=585;x<=991;x+=50)line(g,[[x,45],[x,358]],grid,2);
  const prices=[236,216,232,187,209,177,149,160,167,127,151,120,96,110,86];
  prices.forEach((y,i)=>{
    const x=590+i*28,close=prices[i+1]??68, color=y>close?ticker:'#ef8864';
    line(g,[[x,Math.min(y,close)-14],[x,Math.max(y,close)+15]],color,3);
    g.fillStyle=color;g.fillRect(x-6,Math.min(y,close),12,Math.max(5,Math.abs(y-close)));
  });
  // An upward price line ends in a little kicked-up deck.
  line(g,[[580,335],[619,329],[647,337],[695,298],[728,310],[770,283],[810,289],[881,235],[920,235],[950,201],[979,194]],paper,5);
  lettering(g,'TONY',34,168,'italic bold 143px Helvetica, Arial, sans-serif',paper);
  lettering(g,'STOCK',34,292,'italic bold 143px Helvetica, Arial, sans-serif',paper);
  lettering(g,'PRO TRADER',43,345,'bold 39px monospace',ticker);
  g.fillStyle=ticker;g.fillRect(0,377,1024,71);
  mark(g,34,389,.62,monitor);
  lettering(g,'CLOSING BELL   //   NEW YORK',103,426,'bold 28px monospace',monitor);
  lettering(g,'CASE FILE 900',797,422,'bold 22px monospace',monitor);
}

export const campaignPosters=[transit,treasury,tradingFloor] as const;
