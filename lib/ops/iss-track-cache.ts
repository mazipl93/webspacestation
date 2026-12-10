import "server-only";
import {unstable_cache} from "next/cache";
import {computeIssLiveTrack} from "./iss-orbit";
import {projectIssTrack2D} from "./iss-orbit-geo";
export const cachedIssTrack=unstable_cache(async()=>{const t=await computeIssLiveTrack();if(!t)throw Error("ISS track unavailable");return t},["iss-live-track-v2"],{revalidate:15});
export async function cachedIssTrack2D(){return projectIssTrack2D(await cachedIssTrack())}
