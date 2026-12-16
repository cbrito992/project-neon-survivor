// One short envelope per event. The existing effects mixer controls the output.
const sounds={
    lance:[920,130,.16,'triangle'], twin:[610,105,.11,'square'],
    moon:[310,930,.21,'sine'], prism:[1750,320,.24,'sine'],
    hammer:[185,37,.27,'sawtooth'], thorn:[1330,240,.10,'triangle'],
    impact:[230,50,.065,'triangle'], gem:[830,1240,.08,'sine'],
    link:[80,310,.55,'triangle'], merge:[225,32,.68,'sawtooth'],
    hostile:[430,190,.13,'sine'], sector:[195,785,.85,'sine'],
    kill:[130,28,.19,'triangle']
};
let context,bus;
const last=new Map();
export function unlock(){
    try{
        if(!context){
            context=new (globalThis.AudioContext||globalThis.webkitAudioContext)();
            bus=context.createGain();
            bus.connect(context.destination);
        }
        if(context.state==='suspended')context.resume().catch(()=>{});
    }catch{}
}
export function mix(level){
    if(bus)bus.gain.value=level.muted?0:level.effects;
}
export function cue(id){
    if(!bus||!bus.gain.value||context.state!=='running')return;
    const t=context.currentTime;
    if(t-(last.get(id)??-1)<(id==='hostile'?.22:.075))return;
    last.set(id,t);
    const [from,to,length,type]=sounds[id];
    const tone=context.createOscillator(),env=context.createGain();
    tone.type=type;
    tone.frequency.setValueAtTime(from,t);
    tone.frequency.exponentialRampToValueAtTime(to,t+length);
    const volume=['square','sawtooth'].includes(type)?.075:id==='gem'?.06:.19;
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(volume,t+.005);
    env.gain.exponentialRampToValueAtTime(.0001,t+length);
    tone.connect(env);env.connect(bus);
    tone.start(t);tone.stop(t+length+.01);
}
