# Dijalankan selepas `npx cap add android`: skrin sentiasa hidup + penuh skrin, tandatangan, versionCode naik setiap binaan
import re, glob, os
run = os.environ.get("RUN", "1"); pw = os.environ["KSPASS"]; ks = os.environ["KSFILE"]
java = glob.glob("android/app/src/main/java/**/MainActivity.java", recursive=True)[0]
s = open(java).read()
s = s.replace("import com.getcapacitor.BridgeActivity;", "import android.os.Bundle;\nimport android.view.View;\nimport android.view.WindowManager;\nimport com.getcapacitor.BridgeActivity;")
s = re.sub(r"public class MainActivity extends BridgeActivity \{\s*\}", '''public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
  }
  @Override
  public void onWindowFocusChanged(boolean f) {
    super.onWindowFocusChanged(f);
    if (f) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
  }
}''', s)
open(java, "w").write(s)
g = "android/app/build.gradle"; s = open(g).read()
s = re.sub(r"versionCode \d+", "versionCode " + run, s)
s = re.sub(r"versionName \"[^\"]*\"", 'versionName "1.0.' + run + '"', s)
s = s.replace("buildTypes {", 'signingConfigs {\n        rel {\n            storeFile file("%s")\n            storePassword "%s"\n            keyAlias "solat"\n            keyPassword "%s"\n        }\n    }\n    buildTypes {' % (ks, pw, pw), 1)
s = s.replace("release {", "release {\n            signingConfig signingConfigs.rel", 1)
open(g, "w").write(s)
m = "android/app/src/main/AndroidManifest.xml"; s = open(m).read()
if "WAKE_LOCK" not in s: s = s.replace("</manifest>", '    <uses-permission android:name="android.permission.WAKE_LOCK" />\n</manifest>')
open(m, "w").write(s)

# ===== Widget skrin utama =====
import json, shutil
pkg = json.load(open("capacitor.config.json"))["appId"]
res = "android/app/src/main/res"
for d in ("layout", "xml", "drawable", "values"): os.makedirs(f"{res}/{d}", exist_ok=True)
shutil.copy("widget/sd_widget.xml", f"{res}/layout/sd_widget.xml")
shutil.copy("widget/sd_widget_info.xml", f"{res}/xml/sd_widget_info.xml")
shutil.copy("widget/sd_w_bg.xml", f"{res}/drawable/sd_w_bg.xml")
shutil.copy("widget/sd_w_on.xml", f"{res}/drawable/sd_w_on.xml")
open(f"{res}/values/sd_widget_strings.xml", "w").write('<resources><string name="sd_widget_desc">Waktu solat, tarikh dan Hijrah</string></resources>')
pdir = os.path.dirname(java)
open(f"{pdir}/SdWidget.java", "w").write(open("widget/SdWidget.java").read().replace("__PKG__", pkg))
s = open(m).read()
s = s.replace("</application>", '''    <receiver android:name=".SdWidget" android:exported="true" android:label="Solat Digital">
        <intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE" /></intent-filter>
        <meta-data android:name="android.appwidget.provider" android:resource="@xml/sd_widget_info" />
    </receiver>
    </application>''', 1)
s = s.replace("<uses-permission", '<uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission', 1) if "permission.INTERNET" not in s else s
open(m, "w").write(s)
# jambatan web -> widget
s = open(java).read()
s = s.replace("    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);", '''    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    final android.content.Context ctx = getApplicationContext();
    getBridge().getWebView().addJavascriptInterface(new Object() {
      @android.webkit.JavascriptInterface public void push(String zone, String hijri, String day) { SdWidget.push(ctx, zone, hijri, day); }
    }, "SdDroid");''', 1)
open(java, "w").write(s)
