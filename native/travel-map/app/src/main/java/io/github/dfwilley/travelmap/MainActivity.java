package io.github.dfwilley.travelmap;

import android.app.Activity;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.security.SecureRandom;

// Shows travel-map/index.html full screen and passes the remote's Back and Menu buttons to it.
public class MainActivity extends Activity {
    private WebView web;
    private PhoneServer server;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON | WindowManager.LayoutParams.FLAG_FULLSCREEN);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(4, 8, 11));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setDatabaseEnabled(true);
        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient());
        web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);

        server = new PhoneServer(getAssets(), token());
        server.start();
        web.addJavascriptInterface(new Bridge(), "TravelMapTV");
        web.loadUrl("file:///android_asset/www/index.html");
        setContentView(web);
        web.requestFocus();
    }

    // A random code in the phone page's address, so only someone who can see the TV can send it files.
    private String token() {
        SharedPreferences p = getSharedPreferences("travelmap", MODE_PRIVATE);
        String t = p.getString("token", null);
        if (t == null) {
            String abc = "abcdefghijkmnpqrstuvwxyz23456789";
            SecureRandom r = new SecureRandom();
            StringBuilder b = new StringBuilder();
            for (int i = 0; i < 6; i++) b.append(abc.charAt(r.nextInt(abc.length())));
            t = b.toString();
            p.edit().putString("token", t).apply();
        }
        return t;
    }

    class Bridge {
        @JavascriptInterface public String address() { return server.address(); }
        @JavascriptInterface public String take() { return server.take(); }
        @JavascriptInterface public void publish(String json) { server.publish(json); }
    }

    // Caught before the web view sees them, so Back and Menu always reach the map.
    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        int keyCode = event.getKeyCode();
        boolean ours = keyCode == KeyEvent.KEYCODE_BACK || keyCode == KeyEvent.KEYCODE_MENU || keyCode == KeyEvent.KEYCODE_MEDIA_FAST_FORWARD
            || keyCode == KeyEvent.KEYCODE_MEDIA_NEXT || keyCode == KeyEvent.KEYCODE_MEDIA_REWIND || keyCode == KeyEvent.KEYCODE_MEDIA_PREVIOUS
            || keyCode == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE;
        if (!ours) return super.dispatchKeyEvent(event);
        if (event.getAction() != KeyEvent.ACTION_DOWN || event.getRepeatCount() > 0) return true;
        switch (keyCode) {
            case KeyEvent.KEYCODE_BACK:
                web.evaluateJavascript("window.TravelMapBack ? TravelMapBack() : false", v -> { if (!"true".equals(v)) finish(); });
                return true;
            case KeyEvent.KEYCODE_MENU:
                web.evaluateJavascript("window.TravelMapMenu && TravelMapMenu()", null);
                return true;
            case KeyEvent.KEYCODE_MEDIA_FAST_FORWARD:
            case KeyEvent.KEYCODE_MEDIA_NEXT:
                web.evaluateJavascript("window.TravelMapStep && TravelMapStep(1)", null);
                return true;
            case KeyEvent.KEYCODE_MEDIA_REWIND:
            case KeyEvent.KEYCODE_MEDIA_PREVIOUS:
                web.evaluateJavascript("window.TravelMapStep && TravelMapStep(-1)", null);
                return true;
            case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE:
                web.evaluateJavascript("window.TravelMapMenu && TravelMapMenu()", null);
                return true;
        }
        return true;
    }

    @Override
    protected void onDestroy() {
        if (server != null) server.stop();
        super.onDestroy();
    }
}
