package __PKG__;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.widget.RemoteViews;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Locale;
import java.util.TimeZone;
import org.json.JSONObject;

/** Widget waktu solat: kecil, boleh dilaras saiz, ambil waktu terus dari JAKIM. */
public class SdWidget extends AppWidgetProvider {
  static final String[] KEYS = {"imsak", "fajr", "syuruk", "dhuhr", "asr", "maghrib", "isha"};
  static final String[] NAMES = {"Imsak", "Subuh", "Syuruk", "Zuhur", "Asar", "Maghrib", "Isyak"};
  static final int[] IDN = {R.id.n0, R.id.n1, R.id.n2, R.id.n3, R.id.n4, R.id.n5, R.id.n6};
  static final int[] IDT = {R.id.t0, R.id.t1, R.id.t2, R.id.t3, R.id.t4, R.id.t5, R.id.t6};
  static final int[] IDC = {R.id.c0, R.id.c1, R.id.c2, R.id.c3, R.id.c4, R.id.c5, R.id.c6};

  @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { refresh(c, goAsync()); }
  @Override public void onEnabled(Context c) { schedule(c); }
  @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, android.os.Bundle o) { refresh(c, goAsync()); }
  @Override public void onReceive(Context c, Intent i) {
    super.onReceive(c, i);
    if ("my.solatdigital.WIDGET_REFRESH".equals(i.getAction())) refresh(c, goAsync());
  }

  static void schedule(Context c) {
    try {
      AlarmManager a = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
      Intent i = new Intent(c, SdWidget.class).setAction("my.solatdigital.WIDGET_REFRESH");
      PendingIntent p = PendingIntent.getBroadcast(c, 7, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
      a.setInexactRepeating(AlarmManager.RTC, System.currentTimeMillis() + 60000, 15 * 60 * 1000L, p);
    } catch (Exception e) {}
  }

  /** Dipanggil dari paparan web (jambatan) supaya widget tahu zon dan tarikh Hijrah. */
  public static void push(Context c, String zone, String hijri, String hijriDay) {
    SharedPreferences.Editor e = c.getSharedPreferences("sdw", 0).edit();
    if (zone != null && zone.length() > 0) e.putString("zone", zone);
    e.putString("hijri", hijri == null ? "" : hijri).putString("hijriDay", hijriDay == null ? "" : hijriDay).apply();
    Intent i = new Intent(c, SdWidget.class).setAction("my.solatdigital.WIDGET_REFRESH");
    c.sendBroadcast(i);
  }

  static void refresh(final Context c, final android.content.BroadcastReceiver.PendingResult pr) {
    new Thread(new Runnable() { public void run() {
      try { draw(c); } catch (Exception e) {} finally { if (pr != null) pr.finish(); }
    } }).start();
  }

  static JSONObject times(Context c, String day) {
    SharedPreferences sp = c.getSharedPreferences("sdw", 0);
    String zone = sp.getString("zone", "SGR01");
    String key = zone + "_" + day;
    try {
      if (key.equals(sp.getString("tk", ""))) return new JSONObject(sp.getString("tj", "{}"));
    } catch (Exception e) {}
    try {
      HttpURLConnection h = (HttpURLConnection) new URL("https://www.e-solat.gov.my/index.php?r=esolatApi/TakwimSolat&period=today&zone=" + zone).openConnection();
      h.setConnectTimeout(10000); h.setReadTimeout(10000);
      BufferedReader r = new BufferedReader(new InputStreamReader(h.getInputStream()));
      StringBuilder sb = new StringBuilder(); String l; while ((l = r.readLine()) != null) sb.append(l);
      JSONObject t = new JSONObject(sb.toString()).getJSONArray("prayerTime").getJSONObject(0);
      sp.edit().putString("tk", key).putString("tj", t.toString()).apply();
      return t;
    } catch (Exception e) {}
    try { return new JSONObject(sp.getString("tj", "{}")); } catch (Exception e) { return new JSONObject(); }
  }

  static int secs(String t) {
    try { String[] p = t.split(":"); return Integer.parseInt(p[0]) * 3600 + Integer.parseInt(p[1]) * 60; } catch (Exception e) { return -1; }
  }

  static void draw(Context c) {
    TimeZone tz = TimeZone.getTimeZone("Asia/Kuala_Lumpur");
    Calendar now = Calendar.getInstance(tz);
    String day = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(now.getTime());
    SimpleDateFormat df = new SimpleDateFormat("EEEE, d MMM yyyy", new Locale("ms", "MY")); df.setTimeZone(tz);
    JSONObject t = times(c, day);
    int cur = now.get(Calendar.HOUR_OF_DAY) * 3600 + now.get(Calendar.MINUTE) * 60;
    int next = -1;
    for (int i = 0; i < 7; i++) { if (i == 0 || i == 2) continue; int s = secs(t.optString(KEYS[i], "")); if (s > cur) { next = i; break; } }
    SharedPreferences sp = c.getSharedPreferences("sdw", 0);
    String hij = day.equals(sp.getString("hijriDay", "")) ? sp.getString("hijri", "") : "";
    RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.sd_widget);
    v.setTextViewText(R.id.date, df.format(now.getTime()) + (hij.length() > 0 ? "  ·  " + hij : ""));
    for (int i = 0; i < 7; i++) {
      String s = t.optString(KEYS[i], "--:--"); if (s.length() >= 5) s = s.substring(0, 5);
      v.setTextViewText(IDN[i], NAMES[i]); v.setTextViewText(IDT[i], s);
      boolean on = i == next;
      v.setTextColor(IDT[i], on ? Color.parseColor("#FCD34D") : Color.WHITE);
      v.setTextColor(IDN[i], on ? Color.parseColor("#FCD34D") : Color.parseColor("#CBD5E1"));
      v.setInt(IDC[i], "setBackgroundResource", on ? R.drawable.sd_w_on : 0);
    }
    String nx = "";
    if (next >= 0) { int mins = (secs(t.optString(KEYS[next], "")) - cur) / 60; nx = NAMES[next] + " dalam " + (mins >= 60 ? (mins / 60) + " j " + (mins % 60) + " m" : mins + " minit"); }
    else nx = "Semua waktu hari ini telah berlalu";
    v.setTextViewText(R.id.next, nx);
    Intent open = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
    if (open != null) v.setOnClickPendingIntent(R.id.root, PendingIntent.getActivity(c, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
    AppWidgetManager m = AppWidgetManager.getInstance(c);
    m.updateAppWidget(new ComponentName(c, SdWidget.class), v);
  }
}
