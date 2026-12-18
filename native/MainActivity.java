package org.cctc.study;
import android.app.*;
import android.content.*;
import android.net.Uri;
import android.webkit.*;
import android.os.Bundle;
import android.widget.Toast;
import java.io.*;
public class MainActivity extends Activity {
  WebView web;
  ValueCallback<Uri[]> files;
  static final String HOME="https://appassets.androidplatform.net/";
  void external(Uri uri){
    if(!"https".equals(uri.getScheme()))return;
    try {startActivity(new Intent(Intent.ACTION_VIEW,uri));}
    catch(ActivityNotFoundException e){Toast.makeText(this,"Open in a browser",Toast.LENGTH_SHORT).show();}
  }
  public void onCreate(Bundle b){
    super.onCreate(b);
    web=new WebView(this); setContentView(web);
    web.setOnApplyWindowInsetsListener((v,insets)->{
      v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());return insets;});
    WebSettings settings=web.getSettings();
    settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);
    settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);
    settings.setMediaPlaybackRequiresUserGesture(true);
    web.setWebChromeClient(new WebChromeClient(){
      public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams params){
        if(files!=null)files.onReceiveValue(null); files=cb;
        try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"),1);return true;}
        catch(Exception e){files=null;return false;}
      }
    });
    web.setWebViewClient(new WebViewClient(){
      public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
        if(!r.isForMainFrame()||r.getUrl().toString().startsWith(HOME))return false;
        external(r.getUrl());return true;
      }
      public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
        Uri u=r.getUrl();if(!u.toString().startsWith(HOME))return null;
        String file=u.getPath().substring(1);if(file.isEmpty())file="index.html";
        if(!file.matches("[a-zA-Z0-9_-]+([.][a-zA-Z0-9]+)+"))return new WebResourceResponse("text/plain","UTF-8",null);
        String ext=file.substring(file.lastIndexOf('.')+1);
        String mime=MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
        if(ext.equals("js"))mime="application/javascript";
        if(ext.equals("json"))mime="application/json";
        if(ext.equals("css"))mime="text/css";
        try{return new WebResourceResponse(mime==null?"text/plain":mime,"UTF-8",getAssets().open(file));}
        catch(IOException e){return new WebResourceResponse("text/plain","UTF-8",null);}
      }
    });
    web.loadUrl(HOME);
  }
  protected void onActivityResult(int code,int result,Intent data){
    super.onActivityResult(code,result,data);
    if(code==1&&files!=null){files.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));files=null;}
  }
  public void onBackPressed(){
    web.evaluateJavascript("(()=>{let d=document.querySelector('dialog[open]');if(d){d.close();return true}return false})()",v->{if(!"true".equals(v)){if(web.canGoBack())web.goBack();else finish();}});
  }
}
