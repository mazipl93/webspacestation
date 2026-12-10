import type {AtlasObservationConfig,HeroCrop} from "./observation-config";
import {skyTargets} from "./sky-targets";
import {movingTargets} from "./moving-targets";
export function effectiveObservation(draft:{slug:string;observation?:AtlasObservationConfig}):AtlasObservationConfig {
 if(draft.observation!==undefined)return draft.observation;
 const sky=skyTargets.get(draft.slug);if(sky){const {id,ra,dec,fov,constellation,source}=sky;return {kind:"fixed",id,ra,dec,fov,constellation,source,survey:"optical"}}
 const moving=movingTargets.get(draft.slug);if(moving)return {kind:"moving",command:moving.command,fov:moving.fov,survey:"optical"};
 return {kind:draft.slug==="iss"?"iss":"off"};
}
export function effectiveCrop(draft:{slug:string;heroCrop?:HeroCrop}):HeroCrop {
 return draft.heroCrop??(draft.slug==="m45"?{desktopX:59,desktopY:24,mobileX:59,mobileY:24,zoom:1.75}:{desktopX:50,desktopY:50,mobileX:50,mobileY:50,zoom:1});
}
