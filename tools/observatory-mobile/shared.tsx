import {createRoot} from "react-dom/client";
import Planetarium3D from "../../components/planetarium/Planetarium3D";
import "./shared-reset.css";
const host=document.getElementById("app");if(!host)throw Error("Missing app root");
createRoot(host).render(<Planetarium3D standalone/>);
