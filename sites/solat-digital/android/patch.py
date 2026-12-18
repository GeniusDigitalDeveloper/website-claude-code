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
