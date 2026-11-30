import { create } from 'zustand';
export const reagents = [
 {symbol:'Ac',name:'КИСЛОТА',color:'#C6D948',type:'sawtooth'},
 {symbol:'Lq',name:'ЖИДКОСТЬ',color:'#8AB9D9',type:'sine'},
 {symbol:'Mt',name:'МЕТАЛЛ',color:'#B5B7BB',type:'fm'},
 {symbol:'Gs',name:'ГАЗ',color:'#C1B1DF',type:'noise'},
 {symbol:'Cr',name:'КРИСТАЛЛ',color:'#9ED7BC',type:'am'},
 {symbol:'Pl',name:'ПЛАЗМА',color:'#E99470',type:'square'}
];
const initial = { amounts:[0,0,0,0,0,0], bpm:112, echo:15, heat:45, pressure:25, agitation:15, master:65, catalyst:false };
export const presets = [
 {name:'КОРРОЗИЯ',amounts:[80,0,40,0,0,0],heat:75,pressure:55,agitation:15,catalyst:true},
 {name:'КРИСТАЛЛИЗАЦИЯ',amounts:[0,60,0,0,40,0],heat:45,pressure:10,agitation:10,catalyst:true},
 {name:'ПАР',amounts:[0,40,0,80,0,0],heat:25,pressure:10,agitation:30,catalyst:true},
 {name:'ПЛАЗМА',amounts:[40,0,0,0,0,60],heat:65,pressure:40,agitation:60,catalyst:false}
];
export function reaction(s){const [a,l,m,g,c,p]=s.amounts; if(!s.catalyst)return 'NEUTRAL'; if(a>=20&&m>=20)return 'CORROSION'; if(l>=20&&c>=20)return 'CRYSTALLIZATION'; if(g>=20&&p>=20)return 'IONIZATION'; if(l>=20&&g>=20)return 'EVAPORATION'; return 'ACTIVATED';}
export const formula = a => a.map((v,i)=>v?reagents[i].symbol+'₀₁₂₃₄₅'[Math.ceil(v/20)]:'').join('') || '—';
export const useStore = create((set,get)=>({ ...initial, saved:[],
 setAmount:(i,v)=>set(s=>({amounts:s.amounts.map((a,j)=>i===j?v:a)})),
 setValue:(key,value)=>set({[key]:value}), reset:()=>set({...initial}),
 randomize:()=>set({amounts:reagents.map(()=>Math.random()<.4?0:20+Math.floor(Math.random()*81)),heat:Math.floor(Math.random()*81),pressure:Math.floor(Math.random()*60),agitation:Math.floor(Math.random()*70)}),
 load:p=>set({amounts:[...p.amounts],heat:p.heat,pressure:p.pressure,agitation:p.agitation,catalyst:p.catalyst}),
 save:()=>{const s=get(); const p={name:formula(s.amounts),amounts:[...s.amounts],heat:s.heat,pressure:s.pressure,agitation:s.agitation,catalyst:s.catalyst};const saved=[...s.saved,p].slice(-12);set({saved});try{localStorage.setItem('reactor-formulas',JSON.stringify(saved))}catch{}},
 restore:()=>{try{const saved=JSON.parse(localStorage.getItem('reactor-formulas')||'[]');if(Array.isArray(saved))set({saved:saved.filter(p=>Array.isArray(p.amounts)&&p.amounts.length===6)})}catch{}}
}));