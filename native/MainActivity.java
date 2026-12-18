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
  // Only the app origin can request a system save dialog. The destination
  // is always picked by the user and never supplied by JavaScript.
  byte[] pending;
  String asset;
  boolean saving;
  boolean export(String json) {
    if(saving)return false;
    try {
      org.json.JSONObject payload=new org.json.JSONObject(json);
      String name=payload.getString("filename");
      if(name.length()>120||name.contains("/")||name.contains("\\")||name.contains("\n")||name.contains("\r"))return false;
      String mime;
      if(name.equals("CCTC-Illustrated-Guide.pdf")){
        asset=name;mime="application/pdf";
      }else{
        if(!name.matches(".+[.](ics|txt|bib|csv|ris|json|md|png|html)"))return false;
        String base64=payload.getString("data");
        if(base64.length()>5600000)return false;
        pending=android.util.Base64.decode(base64,android.util.Base64.DEFAULT);
        mime=name.endsWith(".ics")?"text/calendar":name.endsWith(".png")?"image/png":"text/plain";
      }
      saving=true;
      Intent pick=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE,name);
      startActivityForResult(pick,74);
      return true;
    } catch(Exception e){pending=null;asset=null;saving=false;return false;}
  }
  void writeDocument(Uri uri){
    final String path=asset; final byte[] bytes=pending;
    pending=null;asset=null;saving=false;
    if(uri==null||!"content".equals(uri.getScheme())||(path==null&&bytes==null))return;
    new Thread(()->{
      try(InputStream in=path!=null?getAssets().open(path):new ByteArrayInputStream(bytes);
          OutputStream out=getContentResolver().openOutputStream(uri,"wt")){
        byte[] buf=new byte[32768];int n;
        while((n=in.read(buf))!=-1)out.write(buf,0,n);
      }catch(Exception e){runOnUiThread(()->Toast.makeText(this,"Save failed. Check device storage.",Toast.LENGTH_LONG).show());return;}
      runOnUiThread(()->Toast.makeText(this,"File saved",Toast.LENGTH_SHORT).show());
    }).start();
  }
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
    settings.setMediaPlaybackRequiresUserGesture(false);
    web.setWebChromeClient(new WebChromeClient(){
      public boolean onJsPrompt(WebView view,String url,String message,String value,JsPromptResult result){
        if(!"cctc.document".equals(message))return false;
        boolean ok=url!=null && url.startsWith(HOME) && export(value);
        result.confirm(ok?"ok":"failed");
        if(!ok)Toast.makeText(MainActivity.this,"Could not open the save dialog.",Toast.LENGTH_LONG).show();
        return true;
      }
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
    if(code==74){writeDocument(result==RESULT_OK && data!=null?data.getData():null);return;}
    if(code==1&&files!=null){files.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));files=null;}
  }
  public void onBackPressed(){
    web.evaluateJavascript("(()=>{let f=document.querySelector('.film button');if(f){f.click();return true}let d=document.querySelector('dialog[open]');if(d){d.close();return true}return false})()",v->{if(!"true".equals(v)){if(web.canGoBack())web.goBack();else finish();}});
  }
}
