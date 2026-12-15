// Optional, for regenerating the checked-in original illustrations with local Chromium.
import { mkdir } from 'node:fs/promises';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const out = 'examples/tidal-hours/art';
await mkdir(out, { recursive: true });
const browser = await chromium.launch();
const ink = '#101f36', paper = '#f6edce', warm = '#ff7147', ocean = '#326489', mist = '#93c8c0';
const box = (x,y,w,h,fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
const text = (x,y,label,size,fill=ink,weight=700,spacing=0,anchor='start') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Arial, sans-serif" font-weight="${weight}" font-size="${size}" letter-spacing="${spacing}" fill="${fill}">${label}</text>`;
const circle = (x,y,r,fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const rule = (y,fill=ink)=>box(52,y,896,2,fill);
const tracks = [['Mooring Lights','Glass Buoys','The Last Ferry'],['Soundings','Eastward Current','Apricot Sky']];
function sea(dawn=false) {
  const sky = dawn ? warm : ink, light = dawn ? paper : warm;
  let s = box(0,0,1000,620,sky);
  for (let i=1;i<37;i++) s+=circle((i*937)%1000, (i*i*229)%242, i%4===0 ? 2 : 1,paper);
  s+=circle(675,218,156,light);
  s+='<path d="M0 196L102 201 213 236 248 226 436 299 544 324 1000 257V355H0Z" fill="'+ocean+'"/>';
  s+='<path d="M0 275L147 296 210 282 392 340H0ZM600 342L785 299 887 254 1000 235V342Z" fill="'+mist+'"/>';
  s+=box(0,335,1000,285,ink);
  for(let i=0;i<34;i++){
    const y=340+Math.floor(i*4.6+i*i*.112);
    for(let j=0;j<6;j++){
      const x=(i*173+j*391)%1090-90;
      s+=box(x,y,30+(j*313+i*71)%112,1+i*.068,(i+j)%3===0?mist:ocean);
    }
    const w=198-i*4+42*Math.sin(i*3.2);
    s+=box(675-w/2+Math.sin(i*77)*36,y,w,Math.max(1,6-i*.14),light);
  }
  s+=box(0,334,481,11,ink)+box(90,255,10,102,ink)+box(370,211,12,143,ink);
  s+=box(354,209,45,7,paper)+box(368,184,16,24,warm)+circle(376,183,8,paper);
  return s;
}
async function render(name,height,content){
  const page=await browser.newPage({viewport:{width:1000,height}});
  await page.setContent('<style>body{margin:0}</style><svg xmlns="http://www.w3.org/2000/svg" width="1000" height="'+height+'">'+content+'</svg>');
  await page.screenshot({path:out+'/'+name+'.png'});
  await page.close();
}
try {
  await render('cover',1000,box(0,0,1000,1000,paper)+
    text(49,62,'DOT TAPE     /     FIELD SERIES',22,ink,700,3)+text(948,62,'01      ∙      C90',22,ink,700,3,'end')+rule(92)+
    text(42,254,'Tidal Hours',168,ink,700,-8)+
    '<g transform="translate(52 295) scale(.896)">'+sea()+'</g>'+rule(892)+
    text(52,954,'A     NIGHT CROSSING',24,ink,700,3)+text(948,954,'B     FIRST LIGHT',24,ink,700,3,'end'));
  await render('spine',120,box(0,0,1000,120,ink)+circle(54,60,24,warm)+text(104,81,'Tidal Hours',62,paper,700,-3)+text(948,70,'DT   /   01      C90',27,paper,700,3,'end'));
  for(const [i,side] of ['A','B'].entries()){
    const color=i?warm:mist;
    await render('label-'+side,320,box(0,0,1000,320,paper)+box(0,0,210,320,color)+
      text(32,236,side,195)+text(247,102,'Tidal Hours',84,ink,700,-4)+text(948,96,'45:00',32,ink,700,1,'end')+
      box(250,142,698,2,ink)+tracks[i].map((t,j)=>text(252,189+j*46,'0'+(j+1)+'      '+t,30)).join('')+
      circle(892,231,51,ink)+circle(892,231,29,color)+circle(892,231,9,paper));
  }
  await render('booklet',1000,box(0,0,1000,1000,paper)+'<g transform="translate(52 52) scale(.896)">'+sea(true)+'</g>'+
    text(50,706,'Between two shores',72,ink,700,-3)+
    text(52,779,'Night pulls away from the pier, one light at a time.',34,ink,400)+
    text(52,828,'Turn the tape when the last ferry leaves.',34,ink,400)+rule(887)+
    text(52,950,'TIDAL HOURS    /    STUDIO NOTES',21,ink,700,3)+text(948,950,'01',22,ink,700,3,'end'));
} finally { await browser.close(); }
