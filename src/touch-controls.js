// Touch input owns its own keys and pointer IDs, so releasing one finger never
// cancels another finger's movement, look, or held action.
export const prefersTouch=()=>matchMedia('(pointer: coarse)').matches;
export class TouchControls{
 constructor({canvas,root,enabled,look,use,inventory,pause,drop,fly}){
  Object.assign(this,{canvas,root,look,use});this.keys=new Set();this.pointers=new Map();this.active=false;this.mining=false;this.placing=false;
  this.pad=root.querySelector('#touch-pad');this.stick=root.querySelector('#touch-stick');
  this.bind(this.pad,'move');this.bind(canvas,'look');
  for(const [id,kind] of [['touch-mine','mine'],['touch-use','use'],['touch-jump','jump']])this.bind(root.querySelector('#'+id),kind);
  for(const [id,fn] of [['touch-inventory',inventory],['touch-pause',pause],['touch-drop',drop],['touch-fly',fly]])this.tap(root.querySelector('#'+id),fn);
  for(const [id,key] of [['touch-sprint','ControlLeft'],['touch-sneak','ShiftLeft']])this.tap(root.querySelector('#'+id),()=>{this.keys.has(key)?this.keys.delete(key):this.keys.add(key);root.querySelector('#'+id).setAttribute('aria-pressed',String(this.keys.has(key)));});
  window.addEventListener('resize',()=>this.reset());
  window.addEventListener('blur',()=>this.reset());
  this.setEnabled(enabled);
 }
 setEnabled(enabled){this.enabled=enabled;document.body.classList.toggle('touch-mode',enabled);this.setPlaying(this.active);}
 setPlaying(playing){this.reset();this.active=playing&&this.enabled;this.root.classList.toggle('hidden',!this.active);}
 // A second finger may not produce a compatibility click while the first is
 // held on the joystick. Act on pointerdown; retain keyboard button activation.
 tap(el,fn){el.addEventListener('pointerdown',e=>{if(!this.active)return;e.preventDefault();fn();});el.addEventListener('click',e=>{if(e.detail===0&&this.active)fn();});}
 bind(el,kind){
  el.addEventListener('pointerdown',e=>{
   if(!this.enabled||!this.active||[...this.pointers.values()].some(p=>p.kind===kind))return;
   e.preventDefault();el.setPointerCapture(e.pointerId);this.pointers.set(e.pointerId,{kind,el,x:e.clientX,y:e.clientY});el.classList.add('pressed');
   if(kind==='move')this.move(e);
   if(kind==='mine')this.mining=true;
   if(kind==='jump')this.keys.add('Space');
   if(kind==='use'){this.placing=true;this.use();}
  });
  el.addEventListener('pointermove',e=>{const p=this.pointers.get(e.pointerId);if(!p||!this.active)return;e.preventDefault();if(p.kind==='move')this.move(e);if(p.kind==='look')this.look(e.clientX-p.x,e.clientY-p.y);p.x=e.clientX;p.y=e.clientY;});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(event,e=>this.release(e.pointerId));
 }
 move(e){const r=this.pad.getBoundingClientRect(),radius=r.width*.35;let x=(e.clientX-r.left-r.width/2)/radius,y=(e.clientY-r.top-r.height/2)/radius;const length=Math.hypot(x,y);if(length>1){x/=length;y/=length;}for(const [key,on]of [['KeyW',y<-.25],['KeyS',y>.25],['KeyA',x<-.25],['KeyD',x>.25]])on?this.keys.add(key):this.keys.delete(key);this.stick.style.transform=`translate(${x*radius}px,${y*radius}px)`;}
 release(id){const p=this.pointers.get(id);if(!p)return;this.pointers.delete(id);p.el.classList.remove('pressed');if(p.kind==='move'){for(const k of ['KeyW','KeyS','KeyA','KeyD'])this.keys.delete(k);this.stick.style.transform='';}if(p.kind==='mine')this.mining=false;if(p.kind==='use')this.placing=false;if(p.kind==='jump')this.keys.delete('Space');if(p.el.hasPointerCapture(id))p.el.releasePointerCapture(id);}
 reset(){for(const id of [...this.pointers.keys()])this.release(id);this.keys.clear();this.mining=false;this.placing=false;this.root.querySelectorAll('[aria-pressed]').forEach(b=>b.setAttribute('aria-pressed','false'));}
}
