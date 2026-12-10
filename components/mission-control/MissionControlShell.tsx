import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import {ArrowUpRight,Satellite,Activity,Rocket} from "lucide-react";
import css from "./MissionControl.module.css";
const tools=[{href:"/sledziss",label:"ISS / orbita",Icon:Satellite},{href:"/zorza",label:"Pogoda kosmiczna",Icon:Activity},{href:"/starty",label:"Starty rakiet",Icon:Rocket}];
export default function MissionControlShell({path,title,description,children}:{path:string;title:string;description:string;children:React.ReactNode}){
 return <><Navbar/><main className={css.control}><div className={css.wrap}>
 <header className={css.header}><div><p className={css.kicker}><Link href="/">Web Space Station</Link> / Centrum dowodzenia</p><h1>{title}</h1><p className={css.intro}>{description}</p></div><Link className={css.atlasLink} href="/atlas-kosmosu">Atlas kosmosu <ArrowUpRight size={16}/></Link></header>
 <nav className={css.nav} aria-label="Centrum dowodzenia">{tools.map(({href,label,Icon},i)=><Link key={href} href={href} aria-current={path===href?"page":undefined}><span className={css.navIndex}>0{i+1}</span><Icon size={19}/><span>{label}</span></Link>)}</nav>
 {children}</div></main><Footer/></>
}
