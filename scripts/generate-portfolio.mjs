import { readFileSync, writeFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Globe, Box, Palette, Gamepad2, BookOpen, FileText, Trophy, Mail, Linkedin, MessageCircle } from 'lucide-react';

const read = name => JSON.parse(readFileSync('src/data/' + name + '.json', 'utf8'));
const { penName, fullName, skillGroups, contacts } = read('profile');
const settings = read('settings');
const awards = read('achievements').filter(a => settings.achievements[a.category]);
const cyan = '#59eaff', pink = '#ff8fd9', purple = '#b2a0ff', mint = '#47f5cb', gold = '#ffd274';
const fields = {
  website: ['Website', Globe, cyan, 'websites'],
  '3d': ['Model 3D', Box, purple, 'models3d'],
  '2d': ['Ilustrasi 2D', Palette, pink, 'artworks2d'],
  game: ['Game', Gamepad2, mint, 'games'],
  novel: ['Novel', BookOpen, gold, 'novels'],
  dokumen: ['Administrasi', FileText, '#78afff'],
};
const gallery = Object.entries(fields).filter(([key]) => settings.showcase[key])
  .map(([, [name, icon, color, file]]) => [name, icon, color, read(file)]);
const repeat = (n, fn) => Array.from({length: n}, (_, i) => fn(i)).join('');
const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;');
const label = (x,y,s,size,color='#f1fbff',weight=600,attr='') =>
  `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="${weight}" ${attr}>${escape(s)}</text>\n`;
const icon = (x,y,Icon,color,size=26) => renderToStaticMarkup(createElement(Icon,{x,y,size,color,strokeWidth:1.7}));
const rect = (x,y,w,h,fill,stroke='none',r=14) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>\n`;

let body = `<defs>
  <linearGradient id="sky" x2="1" y2=".45"><stop stop-color="#091839"/><stop offset=".6" stop-color="#0b3384"/><stop offset="1" stop-color="#391c86"/></linearGradient>
  <linearGradient id="neon"><stop stop-color="#38ffe5"/><stop offset=".46" stop-color="#39b5ff"/><stop offset="1" stop-color="#ff75e9"/></linearGradient>
  <radialGradient id="planet" cx=".25" cy=".18" r=".85"><stop stop-color="#76fbff"/><stop offset=".34" stop-color="#298bff"/><stop offset=".7" stop-color="#4432c4"/><stop offset=".94" stop-color="#1c1662"/><stop offset="1" stop-color="#db7bff"/></radialGradient>
  <filter id="blur"><feGaussianBlur stdDeviation="12"/></filter>
</defs>
<style>
@media(prefers-reduced-motion:no-preference){
  .orbit { animation: orbit 12s linear infinite }
  .star { animation: pulse 2.6s ease-in-out alternate infinite }
}
@keyframes orbit { to { stroke-dashoffset: -900 } }
@keyframes pulse { to { opacity:.2 } }
</style>
${rect(0,0,1040,316,'url(#sky)')}
${repeat(105,i=>`<circle class="${i%3?'':'star'}" cx="${(i*197)%1040}" cy="${(i*i*17)%295}" r="${i%4===0?1.6:.8}" fill="#b4edff" opacity=".68"/>`)}
<g transform="translate(799 147) rotate(-21)">
  <circle r="116" fill="#556bff" filter="url(#blur)"/>
  <ellipse rx="205" ry="53" stroke="url(#neon)" stroke-width="8" fill="none"/>
  <circle r="106" fill="url(#planet)"/>
  <path d="M-205 0 A205 53 0 0 0 205 0" fill="none" stroke="url(#neon)" stroke-width="8"/>
  <ellipse class="orbit" rx="221" ry="68" stroke="#c3faff" stroke-width="2" stroke-dasharray="60 10 4 16" fill="none"/>
  <circle cx="-162" cy="-75" r="14" fill="url(#planet)"/>
  <circle cx="154" cy="95" r="7" fill="#ff92da"/>
</g>
${repeat(18,i=>`<path d="M-40 ${265+i*4} Q195 ${208+i*6} 463 ${269+i*4} T1100 ${251+i*5}" fill="none" stroke="url(#neon)" opacity=".54"/>`)}
${label(47,58,'PORTOFOLIO   /   '+fullName.toUpperCase(),18,cyan,700,'letter-spacing="3"')}
${label(42,161,penName,105,'#ffffff',800,'letter-spacing="-5"')}
${label(49,209,'Web Developer   /   3D & 2D Artist',24)}
${label(49,242,'Game Developer   /   Novelis',24)}
`;
let y = 338;
const stats = [...gallery, ['Pencapaian',Trophy,purple,awards]];
const step = 988/stats.length;
stats.forEach(([name,Icon,color,items],i)=>{
  const x = 26+i*step;
  body += rect(x,y,step-10,92,'#0a2146','#204574') + icon(x+16,y+15,Icon,color,30)
    + label(x+59,y+41,String(items.length).padStart(2,'0'),32,color,800)
    + label(x+17,y+73,name,18);
});
y+=145;
function heading(name) {
  body += label(32,y,name,29,'#ddf7ff',800,'letter-spacing="2"') + rect(326,y-12,680,2,'url(#neon)');
  y+=26;
}
heading('KEAHLIAN');
const skills = skillGroups.filter(g=>!settings.hiddenGroups?.includes(g.id));
skills.forEach((g,i)=>{
  const [name, Icon, color] = fields[g.categoryKey];
  const x=32+(i%3)*328, top=y+Math.floor(i/3)*129;
  const tags=g.skills.filter(s=>!settings.hiddenSkills?.[g.id]?.includes(s)).slice(0,2);
  body+=rect(x,top,317,118,'#0b2041','#1b4269')+icon(x+16,top+15,Icon,color)
    +label(x+53,top+36,name,22,color,700);
  tags.forEach((s,j)=>body+=label(x+17,top+70+j*26,s.split(' (')[0],17,'#c4dcfa',400));
});
y+=Math.ceil(skills.length/3)*129+47;
heading('KOLEKSI KARYA');
for(const [name,Icon,color,items] of gallery){
  body+=icon(32,y,Icon,color)+label(72,y+21,name,22,color);
  y+=42;
  const width=(976-(items.length-1)*14)/items.length;
  const height=name==='Novel'?248:169;
  items.forEach((item,i)=>{
    const x=32+i*(width+14), id='art'+y+'_'+i;
    const title=(item.name||item.title).split(' — ')[0];
    const art=readFileSync('public/'+(item.thumbnail||item.cover),'utf8')
      .replace(/id="([^"]+)"/g, 'id="'+id+'-$1"').replaceAll('url(#','url(#'+id+'-')
      .replace('<svg ',`<svg x="${x}" y="${y}" width="${width}" height="${height}" `);
    body+=rect(x,y,width,height+50,'#0d244b','#21558a')
      + `<clipPath id="${id}">${rect(x,y,width,height,'white')}</clipPath><g clip-path="url(#${id})">${art}</g>`
      + label(x+width/2,y+height+31,title,17,'#f1f7ff',600,'text-anchor="middle"');
  });
  y+=height+75;
}
y+=27;
heading('PENCAPAIAN');
for(const award of awards){
  const [,Icon,color]=fields[award.category];
  body+=rect(32,y,976,49,'#0c2041','none',8)+icon(49,y+13,Icon,color,23)
    +label(89,y+32,award.year,19,color)+label(164,y+32,award.title,19);
  y+=55;
}
y+=16;
body+=rect(32,y,976,2,'url(#neon)');
[[Mail,contacts.email,40,cyan],[MessageCircle,contacts.whatsappDisplay,445,mint],[Linkedin,contacts.linkedinName,755,purple]]
  .forEach(([Icon,value,x,color])=>body+=icon(x,y+30,Icon,color)+label(x+38,y+51,value,19,color));
y+=88;
writeFileSync('portfolio.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1040 ${y}" overflow="hidden" font-family="Arial, sans-serif">
<title>${escape(fullName)} — ${escape(penName)}</title>
${rect(0,0,1040,y,'#05132c')}${body}</svg>\n`);

