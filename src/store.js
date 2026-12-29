import {create} from 'zustand';
export const reagents=[
 {symbol:'Ac',name:'Кислота',role:'Бас',type:'sawtooth',pan:-.24,fx:'Фильтр / драйв'},
 {symbol:'Lq',name:'Жидкость',role:'Мелодия',type:'sine',pan:-.55,fx:'Фильтр / эхо'},
 {symbol:'Mt',name:'Металл',role:'Ударные',type:'fm',pan:.32,fx:'Фильтр / драйв'},
 {symbol:'Gs',name:'Газ',role:'Шум',type:'noise',pan:.58,fx:'Фильтр / тремоло'},
 {symbol:'Cr',name:'Кристалл',role:'Арпеджио',type:'fm',pan:-.4,fx:'Фильтр / эхо'},
 {symbol:'Pl',name:'Плазма',role:'Пульс',type:'square',pan:.22,fx:'Фильтр / тремоло'}
];
export const notes=[
 ['C2','C2','G2','Eb2','C2','Bb2','G2','Eb2'],
 ['C4','Eb4','G4','Bb4','C5','G4','Eb4','G4'],
 ['C3','G3','C3','Bb2','C3','G3','Eb3','G3'],
 Array(8).fill('noise'),
 ['G4','Bb4','C5','Eb5','G5','Eb5','C5','Bb4'],
 ['C3','G3','Bb2','Eb3','C3','G3','Bb2','Eb3']
];
export const defaultSteps=['10111011','10101010','10010010','01010101','11111111','10101010'].map(s=>[...s].map(n=>n==='1'));
const config={amounts:[0,0,0,0,0,0],bpm:112,echo:20,heat:45,pressure:25,agitation:15,master:65,catalyst:false};
const clamp=(v,min=0,max=100)=>Math.min(max,Math.max(min,Number(v)||0));
const cloneSteps=()=>defaultSteps.map(r=>[...r]);
export const presets=[
 {name:'Коррозия',amounts:[80,0,55,0,0,20],heat:75,pressure:65,agitation:25,catalyst:true},
 {name:'Кристаллизация',amounts:[0,70,0,0,55,0],heat:45,pressure:15,agitation:10,catalyst:true},
 {name:'Испарение',amounts:[0,45,0,70,0,0],heat:25,pressure:15,agitation:30,catalyst:true},
 {name:'Ионизация',amounts:[35,0,0,40,0,65],heat:65,pressure:50,agitation:60,catalyst:true}
];
export const stages=[
 {name:'Растворение',bars:4,amounts:[0,55,0,12,25,0],heat:28,pressure:12,agitation:12,catalyst:false},
 {name:'Нагрев',bars:4,amounts:[55,45,25,25,40,0],heat:55,pressure:35,agitation:30,catalyst:false},
 {name:'Реакция',bars:4,amounts:[70,25,55,40,48,35],heat:82,pressure:68,agitation:60,catalyst:true},
 {name:'Охлаждение',bars:4,amounts:[0,35,0,10,30,0],heat:23,pressure:10,agitation:10,catalyst:false}
];
export function reaction(s){const [a,l,m,g,c,p]=s.amounts;if(!s.amounts.some(Boolean))return 'Покой';if(!s.catalyst)return 'Смешивание';if(a>=20&&m>=20)return 'Коррозия';if(l>=20&&c>=20)return 'Кристаллизация';if(g>=20&&p>=20)return 'Ионизация';if(l>=20&&g>=20)return 'Испарение';return 'Активная смесь'}
export const formula=a=>a.map((v,i)=>v?reagents[i].symbol+'₀₁₂₃₄₅'[Math.ceil(v/20)]:'').join('')||'—';
const sanitize=p=>({amounts:p.amounts.map(v=>clamp(v)),heat:clamp(p.heat),pressure:clamp(p.pressure),agitation:clamp(p.agitation),catalyst:!!p.catalyst,...(p.steps?.length===6&&p.steps.every(r=>Array.isArray(r)&&r.length===8)?{steps:p.steps.map(r=>r.map(Boolean))}:{}),...(p.bpm!=null?{bpm:clamp(p.bpm,60,170)}:{}),...(p.echo!=null?{echo:clamp(p.echo)}:{})});
export const useStore=create((set,get)=>({...config,steps:cloneSteps(),saved:[],auto:false,stage:0,stageBar:0,step:-1,playing:false,
 setAmount:(i,v)=>set(s=>({amounts:s.amounts.map((a,j)=>i===j?clamp(v):a)})),
 setValue:(key,value)=>set({[key]:value}),
 toggleStep:(i,j)=>set(s=>({steps:s.steps.map((r,k)=>k===i?r.map((v,n)=>n===j?!v:v):r)})),
 reset:()=>set({...config,steps:cloneSteps(),auto:false,step:-1,playing:false,stage:0,stageBar:0}),
 randomize:()=>set(()=>{const amounts=reagents.map(()=>Math.random()<.4?0:30+Math.floor(Math.random()*61));if(!amounts.some(Boolean))amounts[0]=60;return {amounts,heat:30+Math.floor(Math.random()*50),pressure:Math.floor(Math.random()*60),agitation:Math.floor(Math.random()*70),steps:defaultSteps.map(row=>row.map(v=>Math.random()<.2?!v:v))}}),
 load:p=>set({...sanitize(p),auto:false}),
 save:()=>{const s=get();if(!s.amounts.some(Boolean))return;const p={name:formula(s.amounts),...sanitize(s)};const saved=[...s.saved,p].slice(-12);set({saved});try{localStorage.setItem('reactor-formulas',JSON.stringify(saved))}catch{}},
 restore:()=>{try{const saved=JSON.parse(localStorage.getItem('reactor-formulas')||'[]');if(Array.isArray(saved))set({saved:saved.filter(p=>p&&Array.isArray(p.amounts)&&p.amounts.length===6).slice(-12)})}catch{}}
}));
