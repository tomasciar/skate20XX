/** Hand-painted elevations and street graphics occupy the last row of the city's shared atlas. */
type Paint = CanvasRenderingContext2D;
type Point=[number,number];

function rect(g:Paint, x:number, y:number, w:number, h:number, color:string) {
  g.fillStyle=color;g.fillRect(x,y,w,h);
}

function line(g:Paint, points:Point[], color:string, weight:number) {
  g.beginPath();g.moveTo(...points[0]!);
  for(const [x,y] of points.slice(1))g.lineTo(x,y);
  g.strokeStyle=color;g.lineWidth=weight;g.stroke();
}

function polygon(g:Paint, points:Point[], color:string) {
  g.beginPath();g.moveTo(...points[0]!);
  for(const [x,y] of points.slice(1))g.lineTo(x,y);
  g.fillStyle=color;g.fill();
}

function circle(g:Paint,x:number,y:number,r:number,color:string) {
  g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
}

function lettering(g:Paint,words:string,x:number,y:number,font:string,ink:string) {
  g.font=font;g.textBaseline='middle';g.textAlign='center';g.fillStyle=ink;g.fillText(words,x,y);
}

function paintLoft(g:Paint,rng:()=>number) {
  rect(g,0,0,512,512,'#c3b9a2');
  for(let row=0;row<4;row++) {
    const y=12+row*117;
    for(let bay=0;bay<4;bay++) {
      const x=11+bay*125;
      rect(g,x,y,111,99,'#625c55');
      rect(g,x+5,y+4,101,90,'#273c40');
      for(let pane=0;pane<3;pane++) {
        const px=x+8+pane*33;
        rect(g,px,y+8,29,77,rng()<.24?'#c3ac81':'#799292');
        rect(g,px,y+8,29,18+rng()*32,'#a8aba0');
        rect(g,px,y+38,29,4,'#374b4a');
        rect(g,px,y+66,29,3,'#40524e');
      }
      rect(g,x+2,y+100,109,4,'#7d8071');
      rect(g,x-4,y+3,5,99,'#efe0be');
      rect(g,x-5,y+94,9,11,'#ded5b9');
    }
    rect(g,0,y+104,512,3,'#f3e3c2');rect(g,0,y+108,512,5,'#8c9183');
  }
  rect(g,0,480,512,32,'#526662');
  for(let x=0;x<512;x+=42)rect(g,x,489,37,18,'#304843');
}

function paintHall(g:Paint,rng:()=>number) {
  rect(g,0,0,512,512,'#974e3c');
  for(let row=0;row<32;row++)for(let col=-1;col<14;col++) {
    rect(g,col*43+row%2*20,row*15,41,13,rng()<.5?'#ad6248':'#9b5844');
  }
  for(let bay=0;bay<4;bay++) {
    const x=14+bay*126;
    circle(g,x+54,121,55,'#d39263');
    circle(g,x+54,122,45,'#2b4748');
    rect(g,x+9,121,90,72,'#486b6b');
    for(let p=0;p<4;p++)rect(g,x+17+p*21,98,4,92,'#394a42');
    rect(g,x+10,145,87,5,'#b19067');
    rect(g,x+1,193,105,8,'#c28760');
    rect(g,x-3,265,113,235,'#3e4540');
    rect(g,x+3,272,100,217,'#6f786d');
    for(let slat=0;slat<16;slat++)rect(g,x+4,276+slat*13,98,3,'#4e625d');
  }
  rect(g,0,214,512,41,'#284c46');
  lettering(g,'E A S T   R I V E R   M A R K E T',256,237,'bold 21px sans-serif','#fff1c7');
}

function paintCinema(g:Paint) {
  rect(g,0,0,512,512,'#ad7964');
  for(let bay=0;bay<6;bay++) {
    const x=17+bay*83;
    rect(g,x-3,7,63,319,'#bd8c75');
    rect(g,x+4,29,49,260,'#56706c');rect(g,x+10,35,37,246,'#344a4b');
    for(let floor=0;floor<3;floor++) {
      rect(g,x+12,49+floor*78,33,57,'#849590');
      rect(g,x+27,47+floor*78,3,59,'#455d58');rect(g,x+12,72+floor*78,33,3,'#455d58');
    }
    for(let i=0;i<3;i++)rect(g,x+4+i*16,303+i%2*7,12,9,'#dfb08c');
    rect(g,x-2,361,61,141,'#56453c');rect(g,x+3,367,51,127,'#2c4544');
    rect(g,x+9,378,17,72,'#8d9c91');rect(g,x+31,378,17,72,'#8d9c91');
    rect(g,x+4,457,49,3,'#d4a265');
  }
  rect(g,0,332,512,17,'#785a4b');rect(g,0,335,512,3,'#f0c18a');
}

const ink='#253c40', cream='#fff0c9';
function paintStreetGraphics(g:Paint) {
  // The projecting cinema blade and its two-sided changeable letter board.
  rect(g,0,0,100,314,'#5a3236');rect(g,3,3,94,308,'#f8bd73');rect(g,8,8,84,298,'#9c4142');
  rect(g,14,12,3,288,'#ea9871');rect(g,83,12,3,288,'#ea9871');
  for(const [i,ch] of [...'METRO'].entries())lettering(g,ch,50,39+i*58,'bold 55px Georgia',cream);
  for(const [i,name] of ['MERCER ST','CANAL ST','ORCHARD ST'].entries()) {
    const y=318+i*28;
    rect(g,0,y,100,25,'#e6ead6');rect(g,1,y+1,98,23,'#32694f');
    lettering(g,name,50,y+13,'bold 14px sans-serif','#fff6d9');
  }
  rect(g,103,0,409,99,'#7c3e3d');rect(g,105,6,405,84,cream);
  for(let y=20;y<92;y+=18)rect(g,105,y,405,1,'#cfbea1');
  lettering(g,'35MM  •  DOUBLE FEATURE',308,33,'bold 25px sans-serif',ink);
  lettering(g,'LATE SHOW   FRI / SAT',308,66,'bold 24px sans-serif',ink);
  // Three-colour handball wall. A painted sun and water tower give the court a silhouette from the avenue.
  rect(g,104,106,408,220,'#387b80');
  circle(g,388,191,70,'#f3be6f');
  for(let i=0;i<5;i++)rect(g,104,215+i*5,408,2,'#387b80');
  polygon(g,[[104,220],[161,196],[193,196],[193,181],[228,181],[228,205],[259,205],[259,173],[290,173],[290,198],[315,198],[315,177],[338,177],[338,202],[368,202],[368,186],[403,186],[403,210],[458,210],[458,180],[485,180],[485,197],[512,197],[512,326],[104,326]],'#294e60');
  polygon(g,[[154,176],[178,164],[202,176]],'#294e60');rect(g,157,177,42,20,'#294e60');
  for(let x=160;x<200;x+=16)rect(g,x,192,3,16,'#294e60');
  lettering(g,'AVENUE',308,256,'italic bold 52px Georgia','#fad794');
  lettering(g,'H A N D B A L L    C L U B',308,292,'bold 17px sans-serif','#a9d0c1');
  // Enamel clock face with a fixed 10:08 dial.
  rect(g,0,403,100,109,'#4c716b');circle(g,50,457,45,'#b79b68');circle(g,50,457,40,cream);
  for(let i=0;i<12;i++) {
    const a=i*Math.PI/6,dx=Math.sin(a),dy=-Math.cos(a);
    line(g,[[50+dx*31,457+dy*31],[50+dx*36,457+dy*36]],ink,i%3===0?4:2);
  }
  line(g,[[34,445],[50,457],[72,439]],ink,4);circle(g,50,457,3,ink);
  // Broadsheets, magazines, comics and folded dailies behind the newsstand counter.
  rect(g,104,334,408,178,'#324c46');rect(g,109,339,398,35,'#e5d5ad');
  lettering(g,'METRO   •   NEWSSTAND',308,358,'bold 21px sans-serif',ink);
  for(let row=0;row<2;row++)for(let col=0;col<13;col++) {
    const px=112+col*30,py=379+row*54+(col%3)*2;
    rect(g,px,py,26,51,'#e1d3b2');
    rect(g,px+2,py+3,22,6,['#b44e3e','#30596c','#b88648'][col%3]!);
    rect(g,px+3,py+13,20,17,['#77979c','#a97960','#b1ac8e','#997e89'][(col+row)%4]!);
    for(let i=0;i<3;i++)rect(g,px+3,py+33+i*4,18-i%2*3,1.5,ink);
  }
}

export function paintNewYorkFrontage(g:Paint,cell:number,rng:()=>number) {
  if(cell===8)paintLoft(g,rng);
  if(cell===9)paintHall(g,rng);
  if(cell===10)paintCinema(g);
  if(cell===11)paintStreetGraphics(g);
}
