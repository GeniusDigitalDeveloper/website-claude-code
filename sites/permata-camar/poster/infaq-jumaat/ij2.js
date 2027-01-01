(()=>{let o=window.__o;
if(sq){const a0='-10 420',a1='250 345 640 462 1090 362',b0='-10 655',b1='420 585 760 690 1090 610';
 o=o.slice(0,o.indexOf('<defs><clipPath id="c">'));
 o+=`<path d="M0 640H1080V1080H0Z" fill="#fff"/><path d="M0 640H1080V1080H0Z" fill="url(#pl)"/><defs><clipPath id="c"><path d="M${a0}C${a1}L1090 610C760 690 420 585 -10 655Z"/></clipPath></defs><g clip-path="url(#c)"><image href="pejabat.jpg" x="-30" y="268" width="1140" height="641" preserveAspectRatio="xMidYMid slice"/></g>`
 +reben([a0,a1],['1090 382','640 486 250 363 -10 432'])+reben([b0,b1],['1090 634','760 712 420 611 -10 672'])
 +`<path d="M-10 1006C260 968 620 1030 1090 984V1090H-10Z" fill="url(#zm)"/><path d="M-10 1006C260 968 620 1030 1090 984V1090H-10Z" fill="url(#pt)" opacity=".55"/>`+reben(['-10 996','260 958 620 1020 1090 974'],['1090 989','620 1036 260 974 -10 1008']);
}else{
 const P='M1120 -10C1010 180 1150 420 1040 700C1010 800 1060 900 1100 1000H1930V-10Z';
 o+=`<path d="M0 0H190C140 70 60 110 0 230Z" fill="url(#zm)"/><path d="M0 0H190C140 70 60 110 0 230Z" fill="url(#pt)"/>`+reben(['190 0','140 70 60 110 0 230'],['0 264','78 132 168 86 232 0'],'g2')
 +`<defs><clipPath id="c"><path d="${P}"/></clipPath></defs><rect width="1120" height="1080" fill="url(#pl)"/><g clip-path="url(#c)"><rect x="1000" width="920" height="1080" fill="url(#zm)"/><image href="pejabat.jpg" x="1000" y="-50" width="1180" height="664" preserveAspectRatio="xMidYMid slice"/><path d="M980 560C1250 500 1600 640 1930 540V1080H980Z" fill="url(#zm)"/><path d="M980 560C1250 500 1600 640 1930 540V1080H980Z" fill="url(#pt)"/>${reben(['980 548','1250 488 1600 628 1930 528'],['1930 548','1600 654 1250 512 980 566'])}</g>`
 +reben(['1120 -10','1010 180 1150 420 1040 700C1010 800 1060 900 1100 1010'],['1122 1010','1086 900 1040 800 1068 700C1180 420 1042 180 1160 -10'],'g2')
 +`<path d="M-10 972C500 930 1200 1000 1930 946V1090H-10Z" fill="url(#zm)"/><path d="M-10 972C500 930 1200 1000 1930 946V1090H-10Z" fill="url(#pt)" opacity=".55"/>`+reben(['-10 960','500 918 1200 988 1930 934'],['1930 952','1200 1008 500 938 -10 976']);
}
// percikan cahaya emas halus
let z=7;const rnd=()=>(z=(z*16807)%2147483647)/2147483647;for(let i=0;i<(sq?46:60);i++){const x=rnd()*(sq?1080:1020),y=sq?rnd()*400:60+rnd()*820,r=1+rnd()*3.2;o+=`<circle cx="${x}" cy="${y}" r="${r}" fill="#eab63a" opacity="${.18+rnd()*.5}" filter="url(#bl)"/>`}
s.innerHTML=o;
const F='Oleo Script Swash Caps',T=(l,dx,dy,e)=>`<text transform="translate(${dx} ${dy})" font-family="${F}" font-weight="700" font-size="${l.f}" text-anchor="middle" ${e}>${l.p?`<textPath href="#${l.p}" startOffset="50%">${l.t}</textPath>`:`<tspan x="${l.x}" y="${l.y}">${l.t}</tspan>`}</text>`;
const huruf=(ls,out,dp)=>{const A=(dx,dy,e)=>ls.map(l=>T(l,dx,dy,typeof e==='function'?e(l):e)).join(''),st=(c,w)=>`fill="${c}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"`;let g=`<g filter="url(#sf)" opacity=".5">${A(dp*.4,dp+8,st('#03301f',out))}</g>`;
 g+=A(0,0,st('#f0c24b',out+9));for(let i=dp;i>0;i--)g+=A(i*.35,i,st(i>dp*.6?'#033a27':'#07553a',out));g+=A(0,0,st('#0b6a49',out));g+=A(0,0,l=>st(l.g?'#fff5cf':'#d7efe0',4));return g+`<g filter="url(#bv)">${A(0,0,l=>`fill="url(#${l.g?'gg':'wg'})"`)}</g>`};
tx.innerHTML=`<defs><path id="p1" d="M0 300Q540 262 1080 300"/><path id="p2" d="M60 388Q530 332 1000 388"/><path id="p3" d="M60 542Q530 486 1000 542"/>
<linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset=".35" stop-color="#fff"/><stop offset=".9" stop-color="#d9f2e4"/></linearGradient>
<linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset=".2" stop-color="#fff3b8"/><stop offset=".45" stop-color="#ffd257"/><stop offset=".6" stop-color="#eda31d"/><stop offset=".66" stop-color="#ffdc78"/><stop offset=".9" stop-color="#e8961a"/></linearGradient>
<filter id="sf" x="-10%" y="-20%" width="120%" height="160%"><feGaussianBlur stdDeviation="8"/></filter>
<filter id="bv" x="-5%" y="-10%" width="110%" height="120%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="2.4" result="b"/><feSpecularLighting in="b" surfaceScale="4" specularConstant=".7" specularExponent="26" lighting-color="#fffbe6" result="l"><feDistantLight azimuth="235" elevation="38"/></feSpecularLighting><feComposite in="l" in2="SourceAlpha" operator="in" result="m"/><feComposite in="SourceGraphic" in2="m" operator="arithmetic" k1="0" k2="1" k3=".8" k4="0"/></filter></defs>`
+(sq?huruf([{p:'p1',f:122,t:'<tspan>Sedekah Jumaat</tspan>',g:1}],15,11):huruf([{p:'p2',f:190,t:'Sedekah'},{p:'p3',f:190,t:'Jumaat',g:1}],18,13));
document.fonts.load(`700 90px "${F}"`).then(()=>Promise.all(['700 20px Poppins','italic 600 20px Lora'].map(f=>document.fonts.load(f)))).then(()=>Promise.all([...document.images].map(i=>i.decode()))).then(()=>{document.body.dataset.ok=1});
})();
