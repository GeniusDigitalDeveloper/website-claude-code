package com.lunara.music;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.DownloadManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Keeps the Android app itself up to date. The music app inside always loads the live site, so it is
 * always current; this handles new versions of the APK "shell" (e.g. new tablet features).
 * On every start it reads https://lunara-music.web.app/android.json; when a newer version is listed it
 * downloads the APK and opens Android's install screen. Android requires one tap on "Install".
 */
final class Updater {
    private static final String INFO = "https://lunara-music.web.app/android.json";
    private final Activity act;
    private final SharedPreferences prefs;
    private long downloadId = -1;

    Updater(Activity act) {
        this.act = act;
        this.prefs = act.getSharedPreferences("lunara-updater", Context.MODE_PRIVATE);
    }

    private long lastCheck = 0;

    /** Checks on start and whenever the app comes back to the screen (at most every 10 minutes). */
    void check() {
        if (System.currentTimeMillis() - lastCheck < 10 * 60_000L) return;
        lastCheck = System.currentTimeMillis();
        new Thread(() -> {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(INFO + "?t=" + System.currentTimeMillis()).openConnection();
                c.setConnectTimeout(8000);
                c.setReadTimeout(8000);
                c.setUseCaches(false);
                if (c.getResponseCode() != 200) return;
                StringBuilder sb = new StringBuilder();
                try (BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"))) {
                    String line;
                    while ((line = r.readLine()) != null) sb.append(line);
                }
                JSONObject j = new JSONObject(sb.toString());
                final int latest = j.getInt("versionCode");
                final String name = j.optString("versionName", "");
                final String url = j.getString("url");
                final String notes = j.optString("notes", "");
                if (latest <= currentVersion()) return;
                // "Later" hides the same version for 12 hours
                if (prefs.getInt("skipped", 0) == latest && System.currentTimeMillis() - prefs.getLong("skippedAt", 0) < 12 * 3600_000L) return;
                new Handler(Looper.getMainLooper()).post(() -> ask(latest, name, url, notes));
            } catch (Exception ignored) {
                // offline or server unreachable: try again next start
            }
        }).start();
    }

    @SuppressWarnings("deprecation")
    private int currentVersion() {
        try {
            PackageInfo p = act.getPackageManager().getPackageInfo(act.getPackageName(), 0);
            return p.versionCode;
        } catch (Exception e) {
            return Integer.MAX_VALUE;
        }
    }

    private void ask(int latest, String name, String url, String notes) {
        if (act.isFinishing()) return;
        new AlertDialog.Builder(act)
            .setTitle("Kemas kini LUNARA " + name)
            .setMessage((notes.isEmpty() ? "Versi baharu aplikasi tersedia." : notes) + "\n\nMuat turun dan pasang sekarang?")
            .setPositiveButton("Kemas kini", (d, w) -> download(url, name))
            .setNegativeButton("Nanti", (d, w) -> prefs.edit().putInt("skipped", latest).putLong("skippedAt", System.currentTimeMillis()).apply())
            .show();
    }

    private void download(String url, String name) {
        // Android 8+: the user must allow LUNARA to install updates once
        if (Build.VERSION.SDK_INT >= 26 && !act.getPackageManager().canRequestPackageInstalls()) {
            Toast.makeText(act, "Benarkan \"Pasang apl tidak diketahui\" untuk LUNARA, kemudian tekan Kemas kini sekali lagi.", Toast.LENGTH_LONG).show();
            act.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + act.getPackageName())));
            return;
        }
        DownloadManager dm = (DownloadManager) act.getSystemService(Context.DOWNLOAD_SERVICE);
        DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url))
            .setTitle("LUNARA MUSIC " + name)
            .setDescription("Memuat turun kemas kini")
            .setMimeType("application/vnd.android.package-archive")
            .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
            .setDestinationInExternalFilesDir(act, Environment.DIRECTORY_DOWNLOADS, "LUNARA-MUSIC-" + System.currentTimeMillis() + ".apk");
        downloadId = dm.enqueue(req);
        Toast.makeText(act, "Memuat turun kemas kini LUNARA…", Toast.LENGTH_SHORT).show();
        BroadcastReceiver done = new BroadcastReceiver() {
            @Override
            public void onReceive(Context ctx, Intent intent) {
                if (intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1) != downloadId) return;
                try { act.unregisterReceiver(this); } catch (Exception ignored) { }
                Uri apk = dm.getUriForDownloadedFile(downloadId);
                if (apk == null) {
                    Toast.makeText(act, "Muat turun gagal. Cuba lagi nanti.", Toast.LENGTH_LONG).show();
                    return;
                }
                Intent install = new Intent(Intent.ACTION_VIEW)
                    .setDataAndType(apk, "application/vnd.android.package-archive")
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                act.startActivity(install);
            }
        };
        IntentFilter f = new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE);
        if (Build.VERSION.SDK_INT >= 33) act.registerReceiver(done, f, Context.RECEIVER_EXPORTED);
        else act.registerReceiver(done, f);
    }
}
