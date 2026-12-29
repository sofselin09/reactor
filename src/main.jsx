import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {useStore,reagents,presets,stages,formula,reaction} from './store';
import {startAudio,play,panic,waveform} from './audio';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/900.css';
import './style.css';
const pad=n=>String(n).padStart(2,'0');
function Parameter({name,label,detail,unit='%',min=0,max=100}){
 const value=useStore(s=>s[name]),set=useStore(s=>s.setValue);
 return <div className="parameter"><div className="parameter-top"><label htmlFor={name}>{label}</label><output>{value}<small>{unit}</small></output></div><input id={name} type="range" min={min} max={max} value={value} style={{'--fill':(value-min)/(max-min)*100+'%'}} onChange={e=>set(name,+e.target.value)}/><div className="parameter-detail">{detail}</div></div>
}
function Scope(){
 const canvas=useRef(null);
 useEffect(()=>{let frame;const c=canvas.current,ctx=c.getContext('2d');function draw(){const w=c.width,h=c.height;ctx.clearRect(0,0,w,h);ctx.strokeStyle='#343b64';ctx.lineWidth=1;for(let x=0;x<w;x+=w/16){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke()}for(let y=0;y<=h;y+=h/6){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}const data=waveform();ctx.strokeStyle='#b9d3ff';ctx.lineWidth=2.5;ctx.beginPath();for(let x=0;x<w;x++){const y=h/2+(data?data[Math.floor(x/w*data.length)]*h*.95:0);x===0?ctx.moveTo(x,y):ctx.lineTo(x,y)}ctx.stroke();frame=requestAnimationFrame(draw)}draw();return()=>cancelAnimationFrame(frame)},[]);
 return <canvas ref={canvas} width="768" height="168" aria-label="Осциллограмма выходного сигнала"/>;
}
function Channel({i,enable}){
 const r=reagents[i],amount=useStore(s=>s.amounts[i]),steps=useStore(s=>s.steps[i]),step=useStore(s=>s.step),setAmount=useStore(s=>s.setAmount),toggleStep=useStore(s=>s.toggleStep);
 return <div className={'channel '+(amount?'on':'')}><button className="channel-switch" aria-pressed={amount>0} aria-label={(amount?'Выключить ':'Включить ')+r.name} onClick={()=>{setAmount(i,amount?0:60);if(!amount)enable()}}><span className="symbol">{r.symbol}</span><span className="channel-name">{r.name}<small>{r.role}</small></span><span className="indicator"/></button><div className="amount"><label className="sr-only" htmlFor={'channel'+i}>{r.name}: концентрация</label><input id={'channel'+i} type="range" min="0" max="100" value={amount} style={{'--fill':amount+'%'}} onChange={e=>{setAmount(i,+e.target.value);if(+e.target.value)enable()}}/><output>{pad(amount)}</output></div><div className="steps">{steps.map((v,j)=><button key={j} aria-label={r.name+', шаг '+(j+1)} aria-pressed={v} className={'step '+(v?'selected ':'')+(step===j?'current ':'')+(j===4?'group-start':'')} onClick={()=>toggleStep(i,j)}>{v?<span/>:null}</button>)}</div><span className="effect">{r.fx}</span></div>
}
function App(){
 const s=useStore(),[error,setError]=useState(''),[savedNotice,setSavedNotice]=useState(false),busy=useRef(false),generation=useRef(0);
 const enable=async()=>{if(busy.current||useStore.getState().playing)return;const id=generation.current;busy.current=true;try{await startAudio();if(id===generation.current){play();setError('')}}catch(e){setError('Не удалось запустить звук. '+String(e))}finally{busy.current=false}};
 const stop=()=>{generation.current++;useStore.setState({amounts:[0,0,0,0,0,0],auto:false,playing:false,step:-1,stage:0,stageBar:0});panic()};
 const auto=()=>{if(s.auto){s.setValue('auto',false);return}useStore.setState({auto:true,stage:0,stageBar:0,amounts:[...stages[0].amounts],heat:stages[0].heat,pressure:stages[0].pressure,agitation:stages[0].agitation,catalyst:false});enable()};
 useEffect(()=>{s.restore();const key=e=>{if(e.repeat||e.target.closest('input,select,button,textarea'))return;if(e.code==='Space'){e.preventDefault();useStore.getState().playing?stop():enable()}if(e.key==='Escape')stop();if(/^[1-6]$/.test(e.key)){const i=Number(e.key)-1,v=useStore.getState().amounts[i];useStore.getState().setAmount(i,v?0:60);if(!v)enable()}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[]);
 const total=s.amounts.reduce((x,y)=>x+y,0);
 return <main className="instrument">
 <header><div className="brand"><h1>РЕАГЕНТ<span>.</span></h1><p>Звуковая лаборатория</p></div><div className="transport"><span className={'status '+(s.playing?'running':'')}><i/>{s.playing?'Воспроизведение':'Остановлено'}</span><button className="start" onClick={enable} disabled={s.playing}>Запуск</button><button className="stop" onClick={stop}>Стоп всё</button></div></header>
 {error&&<p className="error" role="alert">{error}</p>}
 <div className="workspace"><section className="sequencer" aria-label="Секвенсор"><div className="section-heading"><h2>Реагенты</h2><span>8 шагов / 1 такт</span></div>
 <div className="channel-scroll"><div className="channel-table"><div className="column-labels"><span>Голос</span><span>Конц. %</span><div className="step-numbers">{Array.from({length:8},(_,i)=><span key={i}>{i+1}</span>)}</div><span>Цепь эффектов</span></div>{reagents.map((r,i)=><Channel key={r.symbol} i={i} enable={enable}/>)}</div></div>
 <div className="seq-tools"><span>1–6 — включить голос</span><button className="outline" onClick={()=>{s.randomize();enable()}}>Перемешать ↻</button><button className="outline" onClick={()=>{stop();s.reset()}}>Сброс</button></div>
 </section><aside className="controls"><div className="section-heading"><h2>Условия</h2></div><Parameter name="heat" label="Температура" detail="Частота среза фильтров" unit="°"/><Parameter name="pressure" label="Давление" detail="Резонанс и искажение"/><Parameter name="agitation" label="Перемешивание" detail="Глубина и скорость тремоло"/><Parameter name="echo" label="Эхо" detail="Задержка жидкости и кристалла"/><div className="catalyst-row"><div><b>Катализатор</b><small>Усиление эффектов</small></div><button role="switch" aria-checked={s.catalyst} className={'switch '+(s.catalyst?'checked':'')} onClick={()=>s.setValue('catalyst',!s.catalyst)}><span/></button></div></aside></div>
 <div className="monitor"><section className="signal"><div className="section-heading"><h2>Сигнал</h2><span>Осциллограф</span></div><Scope/></section><section className="composition"><div className="section-heading"><h2>Состав смеси</h2><span>{s.amounts.filter(Boolean).length}/6</span></div><strong className="formula">{formula(s.amounts)}</strong><div className="mix" aria-label="Соотношение концентраций">{s.amounts.map((a,i)=>a>0&&<span key={i} title={reagents[i].name} style={{flex:a,opacity:1-i*.12}}/>)}</div><div className="reaction"><span>Состояние</span><b>{reaction(s)}</b></div><div className="preset"><select aria-label="Выбрать формулу" value="" onChange={e=>{const p=[...presets,...s.saved][+e.target.value];if(p){s.load(p);enable()}}}><option value="" disabled>Рецепты смеси</option>{[...presets,...s.saved].map((p,i)=><option key={i} value={i}>{p.name}</option>)}</select><button className="outline" disabled={!total} onClick={()=>{s.save();setSavedNotice(true);setTimeout(()=>setSavedNotice(false),1400)}}>{savedNotice?'Сохранено':'Сохранить'}</button></div></section></div>
 <section className="bottom"><div className="auto-section"><div className="section-heading"><h2>Автоопыт</h2><button className={'auto '+(s.auto?'enabled':'')} aria-pressed={s.auto} onClick={auto}>{s.auto?'Ручной режим':'Начать опыт'}</button></div><div className="phases">{stages.map((p,i)=><div key={p.name} className={'phase '+(s.auto&&s.stage===i?'phase-active':'')}><span className="phase-line"><i style={{width:s.auto?(i<s.stage?'100%':i===s.stage?(s.stageBar+1)*25+'%':'0%'):'0%'}}/></span><b>{p.name}</b><small>{i*4+1}–{i*4+4} такт</small></div>)}</div></div><div className="master"><Parameter name="bpm" label="Темп" detail="Ударов в минуту" min={60} max={170} unit=" BPM"/><Parameter name="master" label="Громкость" detail="Общий выход"/></div></section>
 <footer><span>Пробел — запуск / остановка · Esc — стоп</span><span>РЕАГЕНТ / 2026</span></footer></main>
}
createRoot(document.getElementById('root')).render(<App/>);
