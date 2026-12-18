package pl.webspacestation.observatory;

import android.content.Context;
import android.net.*;
import android.hardware.*;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name="SkyAim")
public class SkyAim extends Plugin implements SensorEventListener {
    private SensorManager manager;
    private final float[] matrix = new float[9];
    private float declination;
    private long last;
    private boolean running;
    private volatile boolean paused;

    @PluginMethod
    public synchronized void start(PluginCall call) {
        halt();
        if (paused) { call.reject("Inactive"); return; }
        manager = (SensorManager)getContext().getSystemService(Context.SENSOR_SERVICE);
        Sensor rotation = manager == null ? null : manager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        declination = new GeomagneticField(call.getDouble("lat",0d).floatValue(),
            call.getDouble("lon",0d).floatValue(),0,System.currentTimeMillis()).getDeclination();
        last = 0;
        running = rotation != null && manager.registerListener(this,rotation,10000);
        if (running) call.resolve(); else call.reject("Rotation sensor unavailable");
    }
    private synchronized void halt() {
        running=false;
        if (manager!=null) manager.unregisterListener(this);
    }
    @PluginMethod public void connection(PluginCall call) {
        ConnectivityManager cm=(ConnectivityManager)getContext().getSystemService(Context.CONNECTIVITY_SERVICE);
        NetworkCapabilities caps=cm==null?null:cm.getNetworkCapabilities(cm.getActiveNetwork());
        JSObject result=new JSObject();
        result.put("wifi",caps!=null && caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI));
        call.resolve(result);
    }
    @PluginMethod public void stop(PluginCall call) { halt(); call.resolve(); }
    @Override protected void handleOnPause() { paused=true; halt(); }
    @Override protected void handleOnResume() { paused=false; }
    @Override protected void handleOnDestroy() { halt(); }
    @Override public void onAccuracyChanged(Sensor sensor,int accuracy) {}
    @Override public synchronized void onSensorChanged(SensorEvent event) {
        if (!running || event.timestamp-last<8000000L) return;
        last=event.timestamp;
        SensorManager.getRotationMatrixFromVector(matrix,event.values);
        // Back camera points along device -Z, independent of screen rotation.
        JSObject data=new JSObject();
        data.put("az",Math.toDegrees(Math.atan2(-matrix[2],-matrix[5]))+declination);
        data.put("alt",Math.toDegrees(Math.asin(Math.max(-1,Math.min(1,-matrix[8])))));
        data.put("weak",event.accuracy<=SensorManager.SENSOR_STATUS_ACCURACY_LOW ||
            (event.values.length>=5 && event.values[4]>.35f));
        notifyListeners("pointing",data);
    }
}
