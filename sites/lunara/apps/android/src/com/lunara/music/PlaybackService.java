package com.lunara.music;

import android.app.Notification;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;

/**
 * The official "media playback" service while a song plays, so the system (Huawei Control Center media
 * card, Samsung / Xiaomi quick settings, lock screen) treats LUNARA as the active music player.
 * It only shows the media notification built by MediaBridge; the music itself plays in the app window.
 */
public class PlaybackService extends Service {
    static volatile Notification current;
    static final int NOTIF_ID = 1001;

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        boolean playing = intent != null && intent.getBooleanExtra("playing", false);
        Notification n = current;
        if (n == null) {
            stopSelf();
            return START_NOT_STICKY;
        }
        try {
            if (playing) {
                if (Build.VERSION.SDK_INT >= 29) startForeground(NOTIF_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
                else startForeground(NOTIF_ID, n);
            } else {
                // paused: keep the controls on screen, but stop being a foreground service
                if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_DETACH);
                else stopForeground(false);
                stopSelf();
            }
        } catch (Exception e) {
            stopSelf();
        }
        return START_NOT_STICKY;
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
