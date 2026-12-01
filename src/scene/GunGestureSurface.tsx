import {useEffect,useRef,type PointerEvent,type RefObject} from 'react';

export type GunView={yaw:number;pitch:number;distance:number};
export const defaultGunView=():GunView=>({yaw:0,pitch:0,distance:0});
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
type Point={x:number;y:number};
type Gesture={origin:Point;last:Point;changed:boolean;span:number};
type Props={
  view:RefObject<GunView>;
  onChange:()=>void;
  onReset:()=>void;
  onSelect:(x:number,y:number,touch:boolean)=>void;
  onHover:(x:number,y:number)=>void;
  onLeave:()=>void;
};

export default function GunGestureSurface({view,onChange,onReset,onSelect,onHover,onLeave}:Props){
  const surface=useRef<HTMLDivElement>(null);
  const pointers=useRef(new Map<number,Point>());
  const gesture=useRef<Gesture|null>(null);

  useEffect(()=>{
    const area=surface.current!;
    area.focus({preventScroll:true});
    const wheel=(event:WheelEvent)=>{
      if(event.ctrlKey)return;
      const delta=Math.abs(event.deltaX)>Math.abs(event.deltaY)?event.deltaX:event.deltaY;
      if(!delta)return;
      event.preventDefault();
      const units=event.deltaMode===1?16:event.deltaMode===2?area.clientHeight:1;
      view.current.yaw+=clamp(delta*units*.005,-.66,.66);
      onChange();
    };
    area.addEventListener('wheel',wheel,{passive:false});
    return ()=>area.removeEventListener('wheel',wheel);
  },[view,onChange]);

  function span(){
    const [a,b]=[...pointers.current.values()];
    return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;
  }
  function begin(event:PointerEvent<HTMLDivElement>){
    if(event.button!==0||pointers.current.size===2)return;
    const point={x:event.clientX,y:event.clientY};
    pointers.current.set(event.pointerId,point);
    event.currentTarget.setPointerCapture(event.pointerId);
    if(!gesture.current)gesture.current={origin:point,last:point,changed:false,span:0};
    if(pointers.current.size===2){
      gesture.current.changed=true;
      gesture.current.span=span();
      onLeave();
    }
  }
  function move(event:PointerEvent<HTMLDivElement>){
    const state=gesture.current,point={x:event.clientX,y:event.clientY};
    if(!state){
      if(event.pointerType!=='touch')onHover(point.x,point.y);
      return;
    }
    if(!pointers.current.has(event.pointerId))return;
    pointers.current.set(event.pointerId,point);
    if(pointers.current.size===2){
      const nextSpan=span();
      if(nextSpan>0&&state.span>0){
        view.current.distance=clamp(view.current.distance+Math.log(state.span/nextSpan)*3.2,-1.75,3.4);
        onChange();
      }
      state.span=nextSpan;
      return;
    }
    if(!state.changed&&Math.hypot(point.x-state.origin.x,point.y-state.origin.y)<7)return;
    if(!state.changed){
      state.changed=true;
      onLeave();
      event.currentTarget.classList.add('is-dragging');
    }
    view.current.yaw+=(point.x-state.last.x)*.010;
    view.current.pitch=clamp(view.current.pitch+(point.y-state.last.y)*.008,-1.22,1.22);
    state.last=point;
    onChange();
  }
  function finish(event:PointerEvent<HTMLDivElement>,cancelled:boolean){
    const state=gesture.current;
    if(!state||!pointers.current.delete(event.pointerId))return;
    const remaining=pointers.current.values().next().value;
    if(remaining){state.last=remaining;state.changed=true;state.span=0;return;}
    gesture.current=null;
    event.currentTarget.classList.remove('is-dragging');
    const tap=Math.hypot(event.clientX-state.origin.x,event.clientY-state.origin.y)<7;
    if(!cancelled&&!state.changed&&tap)onSelect(event.clientX,event.clientY,event.pointerType==='touch');
  }

  return <div id="gun-inspection-view" ref={surface} className="gun-gesture-surface" role="region" tabIndex={0}
    aria-label="Gun inspection view" aria-describedby="gun-inspection-instructions"
    onPointerDown={begin} onPointerMove={move} onPointerUp={event=>finish(event,false)}
    onPointerCancel={event=>finish(event,true)} onLostPointerCapture={event=>finish(event,true)}
    onPointerLeave={onLeave}
    onKeyDown={event=>{
      const current=view.current;
      switch(event.key){
        case 'ArrowLeft': current.yaw-=.22;break;
        case 'ArrowRight': current.yaw+=.22;break;
        case 'ArrowUp': current.pitch=clamp(current.pitch-.16,-1.22,1.22);break;
        case 'ArrowDown': current.pitch=clamp(current.pitch+.16,-1.22,1.22);break;
        case '+': case '=': current.distance=clamp(current.distance-.55,-1.75,3.4);break;
        case '-': current.distance=clamp(current.distance+.55,-1.75,3.4);break;
        case 'Home': onReset();break;
        default:return;
      }
      event.preventDefault();
      onChange();
    }}>
    <span id="gun-inspection-instructions" className="sr-only">
      Use the arrow keys to rotate, plus or minus to change distance, Home to reset, or Escape to exit.
    </span>
  </div>;
}
