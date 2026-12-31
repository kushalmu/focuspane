# Keep FocusPane native JS bridge intact under R8
-keepclassmembers class com.kushal.focuspane.MainActivity$NativeBridge {
    @android.webkit.JavascriptInterface <methods>;
}
