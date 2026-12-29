import * as Tone from 'tone';
import {useStore,reagents,notes,stages} from './store';
let engine,starting,step=0,autoStart=0,wasAuto=false;
const levels=[.22,.21,.13,.16,.16,.13];
function makeSynth(i){
 const envelope={attack:.012,decay:.16,sustain:.23,release:.22};
 if(i===3)return new Tone.NoiseSynth({noise:{type:'pink'},envelope:{attack:.02,decay:.12,sustain:0,release:.12}});
 if(i===2||i===4)return new Tone.FMSynth({harmonicity:i===2?3.5:2,modulationIndex:i===2?8:2,envelope});
 return new Tone.Synth({oscillator:{type:reagents[i].type},envelope:i===1?{attack:.07,decay:.23,sustain:.42,release:.3}:envelope});
}
export async function startAudio(){
 if(starting)return starting;
 if(engine){await Tone.start();return}
 starting=(async()=>{
 await Tone.start();
 const master=new Tone.Gain(0),limiter=new Tone.Limiter(-2).toDestination();
 const analyser=new Tone.Analyser('waveform',512);
 master.connect(limiter);limiter.connect(analyser);
 const voices=reagents.map((r,i)=>{
   const synth=makeSynth(i),filter=new Tone.Filter(1800,'lowpass'),pan=new Tone.Panner(r.pan),gain=new Tone.Gain(0);
   const fx=i===0||i===2?new Tone.Distortion({distortion:.22,wet:0}):i===1||i===4?new Tone.FeedbackDelay({delayTime:'8n',feedback:.24,wet:0}):new Tone.Tremolo({frequency:3,depth:.5,wet:0}).start();
   synth.chain(filter,fx,pan,gain,master);return {synth,filter,fx,pan,gain};
 });
 const transport=Tone.getTransport();
 engine={master,limiter,analyser,voices,transport};
 transport.scheduleRepeat(time=>{
   let s=useStore.getState();
   if(s.auto&&!wasAuto){autoStart=step;wasAuto=true}
   if(!s.auto)wasAuto=false;
   const localStep=s.auto?step-autoStart:step;
   if(s.auto&&localStep%8===0){
     const bar=Math.floor(localStep/8)%16,stage=Math.floor(bar/4),stageBar=bar%4;
     if(stageBar===0){const {amounts,heat,pressure,agitation,catalyst}=stages[stage];useStore.setState({amounts:[...amounts],heat,pressure,agitation,catalyst,stage,stageBar});}
     else useStore.setState({stageBar});
     s=useStore.getState();
   }
   const column=localStep%8;
   voices.forEach((v,i)=>{if(!s.amounts[i]||!s.steps[i][column])return;
     const vel=column%4===0?.75:.52;
     if(i===3)v.synth.triggerAttackRelease('16n',time,vel*.65);
     else v.synth.triggerAttackRelease(notes[i][column],i===1?'8n':'16n',time,vel);
   });
   Tone.getDraw().schedule(()=>{if(useStore.getState().playing)useStore.setState({step:column})},time);
   step++;
 },'8n');
 useStore.subscribe((s,previous)=>{if(['amounts','master','heat','pressure','agitation','echo','bpm','catalyst','auto','playing'].some(k=>s[k]!==previous[k]))updateAudio(s)});
 updateAudio(useStore.getState());
 })();
 try{await starting}finally{starting=null;}
}
export function play(){if(!engine)return;const s=useStore.getState();if(s.playing)return;step=0;wasAuto=false;engine.transport.stop();engine.transport.position=0;useStore.setState({playing:true,step:-1});updateAudio(useStore.getState());engine.transport.start('+0.05');}
function updateAudio(s){
 if(!engine)return;
 const transition=s.auto ? .7 : .09;
 engine.master.gain.rampTo(s.playing ? s.master/100*2.0 : 0,transition);
 engine.voices.forEach((v,i)=>{
   v.gain.gain.rampTo(s.amounts[i]/100*levels[i],transition);
   v.filter.frequency.rampTo(300*Math.pow(32,s.heat/100)*(i===1?.85:1),transition);
   v.filter.Q.rampTo(.7+s.pressure*.025,transition);
   let boost=s.catalyst ? .13 : 0;
   if(i===0||i===2)v.fx.wet.rampTo(Math.min(.75,s.pressure*.005+boost),transition);
   else if(i===1||i===4)v.fx.wet.rampTo(Math.min(.7,s.echo*.006+boost),transition);
   else {v.fx.wet.rampTo(Math.min(.85,s.agitation*.007+boost),transition);v.fx.frequency.rampTo(1+s.agitation*.075,transition)}
 });
 engine.transport.bpm.value=s.bpm;
}
export function panic(){
 if(!engine)return;
 engine.transport.stop();engine.transport.position=0;step=0;wasAuto=false;
 const now=Tone.now();engine.master.gain.cancelScheduledValues(now);engine.master.gain.setValueAtTime(0,now);
 engine.voices.forEach(v=>{v.gain.gain.cancelScheduledValues(now);v.gain.gain.setValueAtTime(0,now);try{v.synth.triggerRelease(now)}catch{}});
}
export const waveform=()=>engine?.analyser.getValue()||null;
