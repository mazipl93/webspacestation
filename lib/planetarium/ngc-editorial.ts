// OpenNGC object classifications, sizes and integrated magnitudes only.
// Data source: https://github.com/mattiaverga/OpenNGC (CC BY-SA 4.0).
import type {NgcEntry} from "./survey";
const types:Record<string,readonly [string,string]>={
 G:["Galaktyka","Galaxy"],GPair:["Para galaktyk","Galaxy pair"],GTrpl:["Trzy galaktyki","Galaxy triplet"],GGroup:["Grupa galaktyk","Galaxy group"],
 OCl:["Gromada otwarta","Open cluster"],GCl:["Gromada kulista","Globular cluster"],Cl:["Gromada gwiazd","Star cluster"],PN:["Mgławica planetarna","Planetary nebula"],
 Neb:["Mgławica","Nebula"],HII:["Obszar zjonizowanego wodoru","Ionised hydrogen region"],RfN:["Mgławica refleksyjna","Reflection nebula"],EmN:["Mgławica emisyjna","Emission nebula"],
 SNR:["Pozostałość po supernowej","Supernova remnant"],DrkN:["Ciemna mgławica","Dark nebula"],"Cl+N":["Gromada z mgławicą","Cluster with nebula"],
 "*":["Gwiazda","Star"],"**":["Gwiazda podwójna","Double star"],"*Ass":["Asocjacja gwiazdowa","Stellar association"],Oth:["Obiekt o innej klasyfikacji","Other object classification"],NonEx:["Niepotwierdzony obiekt katalogowy","Unconfirmed catalogue object"],Dup:["Powtórzony wpis katalogowy","Duplicate catalogue entry"]
};
export function ngcEditorial(row:NgcEntry,language:"pl"|"en"){
 const pl=language==="pl",i=pl?0:1;
 const type=Object.hasOwn(types,row.type)?types[row.type][i]:pl?"Obiekt katalogu NGC/IC o nieokreślonej klasyfikacji":"NGC/IC catalogue entry with unspecified classification";
 const fmt=(n:number)=>n.toLocaleString(pl?"pl-PL":"en-US",{maximumFractionDigits:2});
 return type+". "+(typeof row.size==="number"&&Number.isFinite(row.size)&&row.size>0?(pl?"Rozmiar kątowy w katalogu: ":"Catalogue angular size: ")+fmt(row.size)+"′. ":"")+(typeof row.mag==="number"&&Number.isFinite(row.mag)?(pl?"Jasność katalogowa: ":"Catalogue magnitude: ")+fmt(row.mag)+" mag. ":"")+(pl?"Rzeczywista widoczność zależy od warunków obserwacji.":"Actual visibility depends on observing conditions.");
}
