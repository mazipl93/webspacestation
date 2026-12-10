export const MIN_SIM_TIME=Date.UTC(1900,0,1),MAX_SIM_TIME=Date.UTC(2100,11,31,22,59,59);
export function advanceSimulation(time:number,elapsedMs:number,speed:number){return Math.max(MIN_SIM_TIME,Math.min(MAX_SIM_TIME,time+Math.max(0,elapsedMs)*speed))}
