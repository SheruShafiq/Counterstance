const ice={iceServers:[{urls:'stun:stun.l.google.com:19302'}]};
function pack(obj){const bytes=new TextEncoder().encode(JSON.stringify(obj));let s='';for(const b of bytes)s+=String.fromCharCode(b);return btoa(s).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');}
function unpack(str){try{const s=atob(str.trim().replaceAll('-','+').replaceAll('_','/'));return JSON.parse(new TextDecoder().decode(Uint8Array.from(s,ch=>ch.charCodeAt(0))));}catch{throw Error('That connection code is incomplete. Copy the whole code.');}}
function gather(pc){if(pc.iceGatheringState==='complete')return Promise.resolve();return new Promise(resolve=>{const done=()=>{clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',change);resolve();},change=()=>{if(pc.iceGatheringState==='complete')done();},timer=setTimeout(done,5000);pc.addEventListener('icegatheringstatechange',change);});}
let peerLoad;
function loadPeer(){if(window.Peer)return Promise.resolve(window.Peer);if(peerLoad)return peerLoad;
 peerLoad=new Promise((ok,fail)=>{const sc=document.createElement('script');sc.src=new URL('./vendor/peer.min.js',import.meta.url).href;sc.onload=()=>ok(window.Peer);sc.onerror=()=>{peerLoad=null;sc.remove();fail(Error('Room discovery could not load. Use a direct connection.'));};document.head.append(sc);});return peerLoad;}
export class Link{
 constructor(onMessage,onState){this.onMessage=onMessage;this.onState=onState;this.role='solo';this.connected=false;this.seq=0;this.start=0;}
 reset(){
  this.seq++;clearTimeout(this.deadline);this.connected=false;this.role='solo';this.sendRaw=null;
  if(this.peer){const p=this.peer;this.peer=null;p.destroy();}if(this.pc){const p=this.pc;this.pc=null;p.close();}this.channel=null;
 }
 status(text){this.onState(text);}
 attach(ch,type,seq){
  const opened=()=>{if(seq!==this.seq)return;clearTimeout(this.deadline);this.connected=true;this.channel=ch;this.sendRaw=v=>ch.send(v);this.status('Partner connected');};
  const closed=()=>{if(seq!==this.seq)return;const was=this.connected;this.connected=false;this.sendRaw=null;this.status(was?'Partner disconnected':'Connection closed');};
  const recv=raw=>{if(seq!==this.seq)return;try{const m=JSON.parse(raw);if(m&&typeof m.t==='string')this.onMessage(m);}catch{}};
  if(type==='peer'){ch.on('open',opened);ch.on('data',recv);ch.on('close',closed);ch.on('error',closed);if(ch.open)opened();}
  else{ch.onopen=opened;ch.onmessage=e=>recv(e.data);ch.onclose=closed;ch.onerror=closed;if(ch.readyState==='open')opened();}
 }
 async room(role,code){
  this.reset();this.role=role;const seq=this.seq,Peer=await loadPeer();if(seq!==this.seq)return;
  const name='bellwake-v1-'+code.toLowerCase(),host=role==='host';const p=this.peer=new Peer(host?name:undefined,{config:ice,debug:0});
  this.status(host?'Opening room…':'Finding room…');
  this.deadline=setTimeout(()=>{if(!this.connected&&seq===this.seq)this.status('Room discovery is taking a while. Direct connection is available below.');},11000);
  p.on('open',()=>{if(seq!==this.seq)return;if(host)this.status('Room '+code+' is open. Send the invite to your partner.');else this.attach(p.connect(name,{reliable:true,serialization:'raw'}),'peer',seq);});
  p.on('connection',ch=>{if(!host||this.connected||seq!==this.seq){ch.close();return;}this.attach(ch,'peer',seq);});
  p.on('error',e=>{if(seq===this.seq)this.status(e.type==='unavailable-id'?'Room name is already in use. Create another room.':'Could not reach that room. Check the code or use direct connection.');});
 }
 setup(role){this.reset();this.role=role;const pc=this.pc=new RTCPeerConnection(ice),seq=this.seq;
  pc.ondatachannel=e=>this.attach(e.channel,'rtc',seq);
  pc.onconnectionstatechange=()=>{if(seq===this.seq&&pc.connectionState==='failed')this.status('Connection failed. Create a new invite or try another network.');};return pc;
 }
 async offer(){const pc=this.setup('host');this.attach(pc.createDataChannel('bellwake',{ordered:true}),'rtc',this.seq);await pc.setLocalDescription(await pc.createOffer());await gather(pc);return pack(pc.localDescription.toJSON());}
 async reply(code){const desc=unpack(code);if(desc.type!=='offer')throw Error('Paste the host’s invite code.');const pc=this.setup('guest');await pc.setRemoteDescription(desc);await pc.setLocalDescription(await pc.createAnswer());await gather(pc);return pack(pc.localDescription.toJSON());}
 async accept(code){const desc=unpack(code);if(desc.type!=='answer'||!this.pc||this.role!=='host')throw Error('Create an invite first, then paste the partner’s reply.');await this.pc.setRemoteDescription(desc);}
 send(msg){if(!this.connected||!this.sendRaw)return;try{this.sendRaw(JSON.stringify(msg));}catch{}}
}

