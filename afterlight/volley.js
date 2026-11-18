'use strict';

// The host's strike packet used to discard its barrage. Carry its lifetime on the reliable lane
// so the guest can hold the same Wall, including a gap longer than the short cross-attacker chain.
const AfterlightVolley=(()=>{
  const sent=new Set(),remote=new Set();
  function describe(id){
    const b=id&&Combat.barrages.get(id);if(!b)return undefined;
    const live=Combat.isLive(b);if(live)sent.add(id);
    return {id,total:b.total,kind:b.kind,done:!live};
  }
  function receive(packet){
    if(!packet||!Number.isSafeInteger(packet.id)||!Number.isSafeInteger(packet.total)||packet.total<1)return null;
    const id='host/'+packet.id;
    if(!Combat.barrages.has(id)){
      Combat.barrages.set(id,{id,source:null,total:packet.total,kind:packet.kind,created:Time.game,reached:0,emitted:0,live:0,done:!!packet.done});
      if(!packet.done)remote.add(id);
    }
    return id;
  }
  function closed(id){
    if(!sent.has(id)||Combat.isLive(Combat.barrages.get(id)))return;
    sent.delete(id);if(Net.host_)Net.send('ev',{t:'arcEnd',id});
  }
  for(const key of ['finish','liveDec']){
    const original=Combat[key];
    Combat[key]=function(id){original.call(this,id);closed(id);};
  }
  const recv=Net.recv;Net.recv=function(m){
    if(m.t!=='arcEnd')return recv.call(this,m);
    if(this.guest_){const id='host/'+m.id,b=Combat.barrages.get(id);if(b)b.done=true;remote.delete(id);}
  };
  function clear(){
    for(const id of remote){const b=Combat.barrages.get(id);if(b)b.done=true;}
    sent.clear();remote.clear();
  }
  const reset=Combat.reset;Combat.reset=function(...a){clear();return reset.apply(this,a);};
  for(const key of ['close','lost']){
    const original=Net[key];Net[key]=function(...args){clear();return original.apply(this,args);};
  }
  return {describe,receive};
})();

