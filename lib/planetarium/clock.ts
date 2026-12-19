export const MIN_SIM_TIME=Date.UTC(1900,0,1),MAX_SIM_TIME=Date.UTC(2100,11,31,22,59,59);
export function advanceSimulation(time:number,elapsedMs:number,speed:number){return Math.max(MIN_SIM_TIME,Math.min(MAX_SIM_TIME,time+Math.max(0,elapsedMs)*speed))}

// Real time follows the device, including sleep. A chosen simulation retains its
// own epoch and rate across lifecycle events, even when the rate is 1×.
export function simulationClock(now:number){
 let at=now,epoch=now,rate=1,live=true;
 function read(wall:number){
  return live?wall:advanceSimulation(epoch,wall-at,rate)
 }
 function seek(time:number,wall:number){
  epoch=advanceSimulation(time,0,0);at=wall;live=false;return epoch
 }
 return {read,seek,
  speed(next:number,wall:number){
   if(next===rate)return read(wall);
   seek(read(wall),wall);rate=next;return epoch
  },
  reset(wall:number){live=true;at=epoch=wall;rate=1;return wall}
 }
}
