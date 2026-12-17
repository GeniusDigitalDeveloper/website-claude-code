package com.lunara.music;

import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import org.json.JSONObject;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Connects the player inside the web page to Android's system media controls: Control Center / quick
 * settings media card (Huawei, Samsung, Xiaomi…), the media notification and the lock screen.
 * The page calls LunaraNative.update(json); the system buttons call window.__lunaraMedia(action).
 */
final class MediaBridge {
    private static final String CHANNEL = "lunara_playback";
    private static final int NOTIF_ID = PlaybackService.NOTIF_ID;
    private static final String ACTION = "com.lunara.music.MEDIA";

    private final Activity act;
    private final WebView web;
    private final MediaSession session;
    private final NotificationManager nm;
    private String artUrl = "";
    private Bitmap art;
    private String lastJson = "";
    private boolean askedPermission = false;
    private boolean servicePlaying = false;

    private final BroadcastReceiver buttons = new BroadcastReceiver() {
        @Override
        public void onReceive(Context c, Intent i) {
            String a = i.getStringExtra("a");
            if (a != null) js(a, -1);
        }
    };

    MediaBridge(Activity act, WebView web) {
        this.act = act;
        this.web = web;
        nm = (NotificationManager) act.getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Muzik sedang dimainkan", NotificationManager.IMPORTANCE_LOW);
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }
        session = new MediaSession(act, "LUNARA MUSIC");
        session.setFlags(MediaSession.FLAG_HANDLES_MEDIA_BUTTONS | MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS);
        session.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { js("play", -1); }
            @Override public void onPause() { js("pause", -1); }
            @Override public void onSkipToNext() { js("next", -1); }
            @Override public void onSkipToPrevious() { js("prev", -1); }
            @Override public void onSeekTo(long ms) { js("seek", ms / 1000.0); }
            @Override public void onStop() { js("pause", -1); }
        });
        Intent open = new Intent(act, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        session.setSessionActivity(PendingIntent.getActivity(act, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        IntentFilter f = new IntentFilter(ACTION);
        if (Build.VERSION.SDK_INT >= 33) act.registerReceiver(buttons, f, Context.RECEIVER_NOT_EXPORTED);
        else act.registerReceiver(buttons, f);
    }

    private void js(String action, double value) {
        final String call = "window.__lunaraMedia&&window.__lunaraMedia('" + action + "'" + (value >= 0 ? "," + value : "") + ")";
        act.runOnUiThread(() -> web.evaluateJavascript(call, null));
    }

    @JavascriptInterface
    public void update(final String json) {
        act.runOnUiThread(() -> apply(json));
    }

    @JavascriptInterface
    public void clear() {
        act.runOnUiThread(() -> {
            session.setActive(false);
            nm.cancel(NOTIF_ID);
            lastJson = "";
        });
    }

    private void apply(String json) {
        try {
            JSONObject j = new JSONObject(json);
            String title = j.optString("title", "LUNARA MUSIC");
            String artist = j.optString("artist", "");
            String artwork = j.optString("artwork", "");
            boolean playing = j.optBoolean("playing", false);
            long pos = (long) (j.optDouble("position", 0) * 1000);
            long dur = (long) (j.optDouble("duration", 0) * 1000);

            if (!artwork.equals(artUrl)) {
                artUrl = artwork;
                art = null;
                if (!artwork.isEmpty()) loadArt(artwork, json);
            }
            MediaMetadata.Builder m = new MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE, title)
                .putString(MediaMetadata.METADATA_KEY_ARTIST, artist)
                .putString(MediaMetadata.METADATA_KEY_ALBUM, "LUNARA MUSIC")
                .putLong(MediaMetadata.METADATA_KEY_DURATION, dur);
            if (art != null) m.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, art);
            session.setMetadata(m.build());
            session.setPlaybackState(new PlaybackState.Builder()
                .setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE
                    | PlaybackState.ACTION_SKIP_TO_NEXT | PlaybackState.ACTION_SKIP_TO_PREVIOUS | PlaybackState.ACTION_SEEK_TO | PlaybackState.ACTION_STOP)
                .setState(playing ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED, pos, playing ? 1f : 0f)
                .build());
            session.setActive(true);
            lastJson = json;
            if (playing && !askedPermission && Build.VERSION.SDK_INT >= 33
                && act.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                askedPermission = true;
                act.requestPermissions(new String[] { "android.permission.POST_NOTIFICATIONS" }, 77);
            }
            notify(title, artist, playing);
        } catch (Exception ignored) { }
    }

    private void loadArt(final String url, final String forJson) {
        new Thread(() -> {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
                c.setConnectTimeout(8000);
                c.setReadTimeout(8000);
                try (InputStream in = c.getInputStream()) {
                    final Bitmap b = BitmapFactory.decodeStream(in);
                    act.runOnUiThread(() -> {
                        if (!url.equals(artUrl) || b == null) return;
                        art = b;
                        if (!lastJson.isEmpty()) apply(lastJson);
                    });
                }
            } catch (Exception ignored) { }
        }).start();
    }

    private PendingIntent button(String action, int code) {
        Intent i = new Intent(ACTION).setPackage(act.getPackageName()).putExtra("a", action);
        return PendingIntent.getBroadcast(act, code, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    @SuppressWarnings("deprecation")
    private void notify(String title, String artist, boolean playing) {
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(act, CHANNEL) : new Notification.Builder(act);
        b.setSmallIcon(R.drawable.ic_stat_music)
            .setContentTitle(title)
            .setContentText(artist)
            .setLargeIcon(art)
            .setContentIntent(session.getController().getSessionActivity())
            .setDeleteIntent(button("pause", 4))
            .setOngoing(playing)
            .setShowWhen(false)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .addAction(new Notification.Action.Builder(android.R.drawable.ic_media_previous, "Sebelum", button("prev", 1)).build())
            .addAction(playing
                ? new Notification.Action.Builder(android.R.drawable.ic_media_pause, "Jeda", button("pause", 2)).build()
                : new Notification.Action.Builder(android.R.drawable.ic_media_play, "Main", button("play", 2)).build())
            .addAction(new Notification.Action.Builder(android.R.drawable.ic_media_next, "Seterusnya", button("next", 3)).build())
            .setStyle(new Notification.MediaStyle().setMediaSession(session.getSessionToken()).setShowActionsInCompactView(0, 1, 2));
        Notification n = b.build();
        PlaybackService.current = n;
        try {
            nm.notify(NOTIF_ID, n);
        } catch (SecurityException ignored) { }
        // while playing, run as the official media playback service (Control Center media card)
        if (playing != servicePlaying) {
            servicePlaying = playing;
            try {
                Intent svc = new Intent(act, PlaybackService.class).putExtra("playing", playing);
                if (playing && Build.VERSION.SDK_INT >= 26) act.startForegroundService(svc);
                else act.startService(svc);
            } catch (Exception ignored) { }
        }
    }

    void release() {
        try { act.unregisterReceiver(buttons); } catch (Exception ignored) { }
        try { act.stopService(new Intent(act, PlaybackService.class)); } catch (Exception ignored) { }
        nm.cancel(NOTIF_ID);
        session.release();
    }
}
