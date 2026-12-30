// Klassen: 'p:rrggbb' Blech/Kunststoff, 'g' Scheibe, 'h' Scheinwerfer, 't' Rücklicht, 'd' Bild (Schild, Blinker), 'w:rrggbb' Rad, 'x' weg. '+pod' klappt hoch
const lampF=(c)=>c[2]<-1.5,lampR=(c)=>c[2]>1.4;
export const CFG={
 hachi:{L:4.2,pod:[.36,.665,.55,.9,-2.06,-1.71],cls(m,c){
   if(m===17)return'w:5a6072';if(m===18)return'w:14161e';if(m===19)return'w:2a2d38';if(m===20)return'w:3a3f4e';if(m===15)return'x';if(m<5)return'x';
   if(m===9)return'g';if(m===16)return'd';if(m===6||m===8||m===7)return lampR(c)?'t':c[2]<-1.4?(c[1]>.58?'h':'d'):'d';if(m===13)return'p:c9cedb';if(m===14)return'p:8d97ad';
   if(m===10)return'p:eceef4';if(m===11)return'p:151823';return'p:10131b'}},
 kaze:{L:4.2,pod:[.46,.75,.58,.73,-1.87,-1.54],cls(m,c){if(m===13)return'w:14161e';if(m===14)return'w:a5835a';if(m===15)return'w:10121a';
   if(m===0)return'p:f5bd18';if(m===4)return c[1]>.72&&!(c[2]>1.62)?'g':c[2]>1.5?'t':'d';if(m===3||m===5)return'd';if(m===6||m===7)return't';if(m===8)return c[2]>1.4?'t':'d';if(m===9)return c[2]>1.4?'d':'x';if(m===2)return c[2]<-1.2?'d':c[1]>.75?'p:8d97ad':'p:b9c0cf';if(m===12||m===10)return'p:07080d';return'p:12141c'}},
 r32:{L:4.34,cls(m,c){if(m===2)return'w:6b7386';if(m===3)return'w:2a2e3a';if(m===22)return'w:14161e';if(m===23)return'w:99a2b6';if(m===4)return'p:1a1b21';
   if(m===8||m===11||m===12)return'x';if(m===15)return'p:0a0b11';if(m===16)return c[1]<.1?'x':'p:05060a';if(m===6)return c[1]>.72?'g':c[2]<0?'h':'t';if([0,1,7,21].includes(m))return't';if(m===18)return c[2]>1.4?'t':c[2]<-1.5?'h':'d';if(m===5)return c[2]>1.4?'t':c[2]<-1.4?'h':'p:99a2b6';if(m===9||m===10)return c[2]>1.4?'p:b9c0cf':'x';if(m===17||m===20)return'd';if(m===13)return'p:8d94a6';if(m===14)return'p:8d97ad';return'p:0c0d13'}},
 oni:{L:4.24,pod:[.4,.71,.46,.72,-1.99,-1.62],cls(m,c,n){if([38,45,48].includes(m))return'w:14161e';if([40,47,50].includes(m))return'w:c9ced9';if([39,46,49].includes(m))return'w:1a1d27';if([41,43,51].includes(m))return'w:3a3f4e';if([42,44,52].includes(m))return'w:5a6072';
   if([29,8,12,13,32,33].includes(m))return'x';if([0,11,14,28].includes(m))return'p:eef0f6';if(m===3||m===6)return'g';if(m===16)return'p:8d97ad';if(m===9)return'p:b4bbcb';if(m===7)return c[2]<-1.5?'d':'p:eef0f6';
   if(m>=19&&m<=27)return't';if(m===2)return'd';if(m===5)return c[2]>1.4?'t':'d';if(m>=35&&m<=37)return'h';if(m===17)return'd';return'p:0d0f16'}},
 yuki:{L:4.28,cls(m,c,rgb){if(m===0)return'w:14161e';if(m===1)return'w:d8a637';if(m===2)return'p:2a5fd6';if(m===3)return c[2]>1.6?'t':c[2]<-1.5?'h':'g';if(m>=4&&m<=12)return'x';
   if(c[2]>1.6&&c[1]>.58&&c[1]<.8&&Math.abs(c[0])>.38)return't';if(c[2]<-1.75&&c[1]>.55&&c[1]<.76&&Math.abs(c[0])>.42&&rgb[0]+rgb[1]+rgb[2]>.25)return'h';if(c[1]<.62&&(c[2]<-1.6||c[2]>1.75)&&(Math.abs(c[0])<.32||rgb[0]>.3))return'd';return rgb[0]+rgb[1]+rgb[2]>1.6?'p:8d94a6':'p:0d0f16'}},
 miata:{L:3.96,tris:8500,pod:[.36,.68,.55,.8,-1.78,-1.4],open:true,cls(m,c){if(m===9)return'w:c3c9d8';if(m===10)return'w:14161e';if(m===11)return'w:3a3f4e';if(m===0)return'p:cf2420';if(m===4)return'g';if(m===5)return'p:0b0d13';if(m===2)return c[2]>1.4?'t':'d';if(m===7||m===8)return'x';if(m===3)return'p:c3c9d8';if(m===1)return'p:1d202b';return'p:0a0c12'}},
 kei:{L:3.4,fine:1,tris:7500,cls(m,c,rgb){const l=rgb[0]+rgb[1]+rgb[2],a=Math.abs(c[0]);for(const z of [-.896,1.144])if(a>.52&&Math.hypot(c[2]-z,c[1]-.28)<.3)return Math.hypot(c[2]-z,c[1]-.28)>.205?(l>1.5&&a>.68?'p:3f74c8':'w:14161e'):l>1.3?'w:c9ced9':'w:2a2e3a';
   if(m===1)return c[1]>.95?'g':c[2]>1.2?'t':rgb[0]>rgb[2]*1.6?'d':'h';if(c[2]<-1.45&&a<.72&&c[1]<.7&&l<1.6)return'd';if(c[2]>1.4&&a<.2&&c[1]>.4&&c[1]<.62)return'd';if(rgb[0]>rgb[2]*2&&rgb[0]>.5)return c[2]<0?'d':'t';
   return l>1.05&&!(a<.6&&c[1]<.5&&c[2]>-1.2)&&!(a<.52&&c[1]<.6&&Math.abs(c[2])<1.4)?'p:3f74c8':'p:12141d'}},
 king:{L:3.44,flip:1,cls(m,c,rgb){if(m===0)return'w:14161e';if(m===1)return'w:c9cfdc';if([4,5,6].includes(m))return'w:3a3f4e';if([15,16,17,18,19].includes(m))return'x';if(m===7||m===9)return'p:9fd4fd';if(m===3)return'g';if(m===8)return'p:2b2e39';if(m===13||m===14)return'p:10121a';if(m===2)return'd';if(m===12)return'd';
   if(m===10)return c[2]>1.2?'t':c[2]<-1.2&&c[1]>.4?'h':'d';if(m===11)return c[2]<-1.3?'h':c[2]>1.2?'t':'p:8d97ad';return'p:10121a'}},
 // b: Grenzen des zusammenhängenden Stücks [x0,x1,y0,y1,z0,z1], x ohne Vorzeichen (weiter innen, weiter aussen). Stossstangen, Schilder und Lampen sind eigene Stücke
 kaefer:{L:4.03,fine:1,tint:1,wheel:1,cls(m,c,rgb,al,b){const a=Math.abs(c[0]),l=rgb[0]+rgb[1]+rgb[2],z=c[2]<0?-1.265:1.088,q=Math.hypot(c[2]-z,c[1]-.325),big=Math.hypot(b[1]-b[0],b[3]-b[2],b[5]-b[4])>.9&&b[5]-b[4]>.3;
   if(a>.45&&q<.335)return q>.215?'w:14161e':rgb[0]>rgb[2]*1.08?'w:e6ddc8':'w:c9ced9';
   if(!big){const lamp=b[0]>.36&&b[1]<.64&&b[2]>.47&&b[3]<.73;if(lamp&&b[5]<-1.5)return'h';if(lamp&&b[4]>1.42)return't';if(b[1]<.17&&(b[5]<-1.95||(b[4]>1.64&&b[2]>.58&&b[3]<.75)))return'd';if(b[5]<-1.75||(b[4]>1.6&&b[3]<.63))return'p:b9c0cf'}
   if(m===3&&al<.35&&c[1]>.8)return'g';if(big)return l<.9&&rgb[0]<rgb[2]*1.45&&(c[1]>.88||c[1]<.33)?'p:12141d':'p:e6ddc8';
   return l<1.25&&rgb[0]<rgb[2]*1.45?'p:12141d':rgb[0]<rgb[2]*1.03?'p:b9c0cf':'p:e6ddc8'}},
 delo:{L:4.32,wheel:3,cls(m,c){const z=c[2]<0?-1.242:1.193,y=c[2]<0?.308:.346;if(m===28||m===31)return'w:14161e';if([1,3,9,10].includes(m)&&Math.abs(c[0])>.6&&Math.hypot(c[2]-z,c[1]-y)<.262)return'w:b7bfcf';
   if([0,6,7,8].includes(m))return'x';if(m===9)return'p:aab3c4';if(m===10||m===27||m===5)return'p:12151e';if(m===18)return'g';if(m===4||m===29)return'h';if(m===11||m===30)return'd';if(m>=12&&m<=14)return't';if(m===15||m===16)return'd';if(m===17)return'p:8d97ad';if(m===19)return'p:1b1f2a';if(m===20)return'p:e2701c';if(m===21)return'p:e6eaf2';if(m===22)return'p:2b2f3c';if(m===23)return'p:a8323c';if(m===25)return'p:2f7a3a';if(m===26)return'p:2c5fb8';return'p:c4ccda'}},
 // von Hand gebaut (streife.mjs), hier nur, damit pack.mjs es mitnimmt
 streife:{wheel:1},
};
