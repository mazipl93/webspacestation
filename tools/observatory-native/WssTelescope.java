package pl.webspacestation.observatory;

import android.content.Context;
import android.hardware.usb.UsbDevice;
import android.hardware.usb.UsbManager;
import android.os.Build;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import org.json.JSONObject;

@CapacitorPlugin(name="WssTelescope",permissions={@Permission(alias="lan",strings={"android.permission.ACCESS_LOCAL_NETWORK"})})
public class WssTelescope extends Plugin {
 private final ExecutorService pool=Executors.newFixedThreadPool(3);
 private final AtomicInteger tx=new AtomicInteger(1);
 private static final Set<String> GET=new HashSet<>(Arrays.asList("name","connected","rightascension","declination","azimuth","altitude","tracking","slewing","atpark","equatorialsystem","sitelatitude","sitelongitude","trackingrate","canslewasync","cansettracking","canpark","canunpark"));
 private static final Set<String> PUT=new HashSet<>(Arrays.asList("connected","slewtocoordinatesasync","tracking","abortslew","park","unpark"));
 private static final Set<String> SYN=new HashSet<>(Arrays.asList("RightAscensionDeclinationGet","AzimuthAltitudeGet","TrackingGet","SlewingGet","AtParkGet","EquatorialSystemGet","SiteLatitudeGet","SiteLongitudeGet"));
 private boolean lan(){return Build.VERSION.SDK_INT<37||getPermissionState("lan")==PermissionState.GRANTED;}
 @PluginMethod public void permission(PluginCall c){if(lan())c.resolve(new JSObject().put("granted",true));else requestPermissionForAlias("lan",c,"lanResult");}
 @PermissionCallback private void lanResult(PluginCall c){c.resolve(new JSObject().put("granted",lan()));}
 private static boolean local(String host){
  if(host==null||!host.matches("(\\d{1,3}\\.){3}\\d{1,3}"))return false;
  String[] p=host.split("\\.");int[] a=new int[4];
  for(int i=0;i<4;i++){a[i]=Integer.parseInt(p[i]);if(a[i]>255||!p[i].equals(Integer.toString(a[i])))return false;}
  return a[0]==10||a[0]==127||a[0]==192&&a[1]==168||a[0]==172&&a[1]>=16&&a[1]<=31||a[0]==169&&a[1]==254;
 }
 private static void validate(String host,int port,int device)throws IOException{if(!local(host)||port<1||port>65535||device<0||device>255)throw new IOException("Only local IPv4 addresses and valid ports/devices are allowed.");}
 private static String line(InputStream in)throws IOException{
  ByteArrayOutputStream b=new ByteArrayOutputStream();int x;
  while((x=in.read())!=-1){if(x==10)break;if(b.size()>=8192)throw new IOException("HTTP header too long");if(x!=13)b.write(x);}
  if(x==-1&&b.size()==0)return null;
  return b.toString("US-ASCII");
 }
 private static void exact(InputStream in,ByteArrayOutputStream out,int len)throws IOException{
  if(len<0||len>65536-out.size())throw new IOException("Response exceeds limit");
  byte[] buf=new byte[4096];while(len>0){int n=in.read(buf,0,Math.min(len,buf.length));if(n<0)throw new EOFException("Incomplete response");out.write(buf,0,n);len-=n;}
 }
 // Dedicated local-only socket: do not enable WebView mixed content or global cleartext traffic.
 private String http(String host,int port,int device,String member,String method,String args)throws Exception{
  int id=tx.getAndIncrement()&0x7fffffff;
  String data="ClientID=2719&ClientTransactionID="+id+(args.isEmpty()?"":"&"+args);
  String path="/api/v1/telescope/"+device+"/"+member;
  try(Socket socket=new Socket()){
   socket.connect(new InetSocketAddress(InetAddress.getByName(host),port),2500);socket.setSoTimeout(3500);
   String head=method+" "+path+(method.equals("GET")?"?"+data:"")+" HTTP/1.0\r\nHost: "+host+":"+port+"\r\nConnection: close\r\nAccept: application/json\r\n"+(method.equals("PUT")?"Content-Type: application/x-www-form-urlencoded\r\nContent-Length: "+data.length()+"\r\n":"")+"\r\n";
   OutputStream out=socket.getOutputStream();out.write(head.getBytes(StandardCharsets.US_ASCII));if(method.equals("PUT"))out.write(data.getBytes(StandardCharsets.US_ASCII));out.flush();
   InputStream in=new BufferedInputStream(socket.getInputStream());String status=line(in);if(status==null||!status.matches("HTTP/1\\.[01] 200(?: .*)?"))throw new IOException("Alpaca HTTP error: "+status);
   int len=-1;boolean chunked=false;String h;int headers=0;
   while((h=line(in))!=null&&!h.isEmpty()){if(++headers>64)throw new IOException("Too many headers");String low=h.toLowerCase(Locale.ROOT);if(low.startsWith("content-length:"))len=Integer.parseInt(h.substring(15).trim());if(low.startsWith("transfer-encoding:")&&low.contains("chunked"))chunked=true;}
   if(h==null)throw new EOFException("Missing HTTP body");
   ByteArrayOutputStream b=new ByteArrayOutputStream();
   if(chunked){while(true){String size=line(in);if(size==null)throw new EOFException();int n=Integer.parseInt(size.split(";",2)[0].trim(),16);if(n==0)break;exact(in,b,n);if(!"".equals(line(in)))throw new IOException("Invalid chunk");}}
   else if(len>=0)exact(in,b,len);
   else{byte[] buf=new byte[4096];int n;while((n=in.read(buf))!=-1){if(b.size()+n>65536)throw new IOException("Response exceeds limit");b.write(buf,0,n);}}
   String body=b.toString("UTF-8");JSONObject obj=new JSONObject(body);if(obj.has("ClientTransactionID")&&obj.getInt("ClientTransactionID")!=id)throw new IOException("Wrong Alpaca transaction");return body;
  }
 }
 private static String form(String member,JSObject args)throws Exception{
  if(member.equals("slewtocoordinatesasync")){
   if(args==null)throw new IOException("Missing coordinates");double ra=args.getDouble("RightAscension"),dec=args.getDouble("Declination");if(!Double.isFinite(ra)||!Double.isFinite(dec)||ra<0||ra>=24||dec<-90||dec>90)throw new IOException("Invalid coordinates");
   return "RightAscension="+Double.toString(ra)+"&Declination="+Double.toString(dec);
  }
  if(member.equals("tracking")||member.equals("connected")){String key=member.equals("tracking")?"Tracking":"Connected";if(args==null||!(args.get(key) instanceof Boolean))throw new IOException("Invalid boolean");return key+"="+args.getBoolean(key);}
  return "";
 }
 private static boolean simName(String name){return name!=null&&(name.toLowerCase(Locale.ROOT).matches(".*\\bsimulator\\b.*")||name.toLowerCase(Locale.ROOT).contains("alpaca telescope sim"));}
 @PluginMethod public void request(PluginCall c){
  if(!lan()){c.reject("Local network permission required");return;}
  pool.execute(()->{try{
   String protocol=c.getString("protocol"),host=c.getString("host"),member=c.getString("member"),method=c.getString("method","GET");int port=c.getInt("port",0),device=c.getInt("device",0);validate(host,port,device);
   String body;
   if("alpaca".equals(protocol)){
    if("GET".equals(method)&&GET.contains(member))body=http(host,port,device,member,method,"");
    else if("PUT".equals(method)&&PUT.contains(member)&&Boolean.TRUE.equals(c.getBoolean("simulator",false))){
     // Physical mount writes are not enabled in ALPHA.27, even if a caller bypasses the UI.
     JSONObject info=new JSONObject(http(host,port,device,"name","GET",""));
     if(info.optInt("ErrorNumber",-1)!=0||!simName(info.optString("Value")))throw new IOException("Only an explicitly selected simulator can receive motion commands.");
     body=http(host,port,device,member,method,form(member,c.getObject("args")));
    }else throw new IOException("Unsupported or blocked command.");
   }else if("synscan".equals(protocol)&&"GET".equals(method)&&SYN.contains(member)){
    byte[] msg=member.getBytes(StandardCharsets.US_ASCII);
    try(DatagramSocket socket=new DatagramSocket()){
     socket.connect(InetAddress.getByName(host),port);socket.setSoTimeout(3500);socket.send(new DatagramPacket(msg,msg.length));
     byte[] bytes=new byte[4096];DatagramPacket packet=new DatagramPacket(bytes,bytes.length);socket.receive(packet);body=new String(bytes,0,packet.getLength(),StandardCharsets.US_ASCII);
    }
   }else throw new IOException("Unsupported protocol or command.");
   c.resolve(new JSObject().put("body",body));
  }catch(Exception e){c.reject(e.getMessage()!=null?e.getMessage():"Mount communication failed");}});
 }
 @PluginMethod public void discover(PluginCall c){
  if(!lan()){c.reject("Local network permission required");return;}
  pool.execute(()->{try(DatagramSocket socket=new DatagramSocket()){
   socket.setBroadcast(true);socket.setSoTimeout(350);
   byte[] msg="alpacadiscovery1".getBytes(StandardCharsets.US_ASCII);socket.send(new DatagramPacket(msg,msg.length,InetAddress.getByName("255.255.255.255"),32227));
   long until=android.os.SystemClock.elapsedRealtime()+1600;Set<String> seen=new HashSet<>();JSArray devices=new JSArray();
   while(android.os.SystemClock.elapsedRealtime()<until&&seen.size()<32){try{byte[] buf=new byte[1024];DatagramPacket p=new DatagramPacket(buf,buf.length);socket.receive(p);String host=p.getAddress().getHostAddress();int port=new JSONObject(new String(buf,0,p.getLength(),StandardCharsets.US_ASCII)).optInt("AlpacaPort",0);if(local(host)&&port>0&&port<=65535&&seen.add(host+":"+port))devices.put(new JSObject().put("host",host).put("port",port));}catch(SocketTimeoutException ignored){}catch(org.json.JSONException ignored){}}
   c.resolve(new JSObject().put("devices",devices));
  }catch(Exception e){c.reject("Discovery failed; enter the IP address manually.");}});
 }
 @PluginMethod public void usb(PluginCall c){
  try{UsbManager manager=(UsbManager)getContext().getSystemService(Context.USB_SERVICE);JSArray devices=new JSArray();if(manager!=null)for(UsbDevice d:manager.getDeviceList().values())devices.put(new JSObject().put("name","USB "+String.format(Locale.ROOT,"%04X:%04X",d.getVendorId(),d.getProductId())).put("vendor",d.getVendorId()).put("product",d.getProductId()));c.resolve(new JSObject().put("devices",devices));}catch(Exception e){c.reject("USB device enumeration failed");}
 }
 @Override protected void handleOnDestroy(){pool.shutdownNow();}
}
