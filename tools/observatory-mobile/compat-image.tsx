import type {ImgHTMLAttributes} from "react";
export default function Image({priority,unoptimized,...props}:ImgHTMLAttributes<HTMLImageElement>&{priority?:boolean;unoptimized?:boolean}){return <img {...props} loading={priority?"eager":props.loading}/>}
