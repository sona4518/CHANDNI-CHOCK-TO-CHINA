export const galleryCSS=`
/* The portrait and the miniature plates share the same lacquer and brass palette. */
main[data-section="themes"]{--wine:#69273a;--brass:#d9af70;--ruby:#923826;max-width:1350px;padding-inline:clamp(14px,3.6vw,52px)}
main[data-section="themes"] nav{padding:14px 0 8px;gap:5px}
main[data-section="themes"] nav button{border-color:transparent;background:transparent;font-weight:550;letter-spacing:.005em;border-radius:10px}
main[data-section="themes"] nav button:hover{background:var(--tint)}
main[data-section="themes"] nav button[aria-pressed=true]{background:var(--wine);color:#fff3de;box-shadow:inset 0 -3px #b67a43}
main[data-section="themes"] nav button:last-child{border:1px solid var(--edge)}
main[data-section="themes"] header{
  padding:clamp(22px,3.5vw,45px) 43% clamp(19px,3vw,37px) clamp(22px,4vw,54px);margin-block:10px 16px;
  border-radius:22px;background:radial-gradient(ellipse at 40% 100%,#5b2434,transparent 65%),linear-gradient(111deg,#1a1421,#481f2e 60%,#6f271c)
}
main[data-section="themes"] header:after{content:"";position:absolute;inset:9px;border:1px solid #ffda904d;border-radius:15px;pointer-events:none}
main[data-section="themes"] header:before{background-position:50% 23%}
main[data-section="themes"] header small{display:flex;align-items:center;gap:12px;font-size:12px;letter-spacing:.08em}
main[data-section="themes"] header small:before{content:"";width:28px;height:1px;background:#eec385}
main[data-section="themes"] header h1{font:400 clamp(39px,5.1vw,72px)/1.08 Georgia,serif;letter-spacing:-.047em;margin:14px 0 12px}
main[data-section="themes"] header p{margin:0;font-size:14px;font-variant-numeric:tabular-nums}
main[data-section="themes"] header .searchHint{font-size:14px;color:#ffdfb0;margin-top:12px;padding-left:11px}
main[data-section="themes"] :is(#catalogueUpdate,#msg):empty{display:none}
main[data-section="themes"] .filter{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:0;margin:0;border:0;background:transparent;box-shadow:none}
main[data-section="themes"] .filter #q{flex:1 1 45%;width:auto;min-width:160px;min-height:48px;border-radius:14px;padding-left:42px;background:var(--surface) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='22' height='22' viewBox='0 0 24 24' fill='none' stroke='%23978769' stroke-width='2'%3E%3Ccircle cx='10' cy='10' r='7'/%3E%3Cpath d='m15 15 6 6'/%3E%3C/svg%3E") no-repeat 12px center}
#refine{border:1px solid var(--edge);background:var(--surface);border-radius:13px;padding:0 16px}
#refine[open]{width:100%;padding-bottom:12px}
#refine>summary{cursor:pointer;line-height:46px;font-size:14px;font-weight:600}
#refine .row{gap:6px}
#refine .publication{border:1px solid var(--edge);border-radius:10px}
#refine #journal{flex:1;min-width:min(220px,100%)}
.mixBar,.mixBar .controls,.domainMeta,.number{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
.mixBar{position:sticky;top:0;z-index:4;justify-content:space-between;background:var(--paper);border-bottom:1px solid var(--edge);padding:16px 0 10px;margin-top:5px}
.mixBar h2{font:normal clamp(24px,2vw,32px)/1.15 Georgia,serif;margin:2px 0}
.mixBar small{color:var(--accent);font-size:11px;font-weight:700;letter-spacing:.16em}
.mixBar button{font-size:14px;font-weight:600}
.mixBar #matchCount,.mixBar button[aria-pressed=true]{background:var(--wine);color:#fff8ec;border-color:transparent}
#topicStatus{font-size:14px;color:var(--muted);margin:10px 0 12px}
#topicMap{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px;margin-top:12px}
#topicMap button{
  --shade:#102e39;--land:url(moon-bridge.png);
  color:#fff8e8;position:relative;isolation:isolate;overflow:hidden;display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;gap:10px;
  min-height:174px;padding:18px 20px;border:0;border-radius:17px;
  background:var(--shade);box-shadow:0 3px 8px #2f1a1717;scroll-margin:120px;
}
#topicMap button:nth-child(6n + 2),#topicMap button:nth-child(6n + 4){--shade:#512031;--land:url(silk.png)}
#topicMap button:nth-child(6n + 3),#topicMap button:nth-child(6n + 5){--shade:#133d39;--land:url(jade.png)}
#topicMap button:nth-child(6n + 2){--land:url(moon-bridge.png)}
#topicMap button:nth-child(6n + 4){--land:url(jade.png)}
#topicMap button:before,#topicMap button:after{position:absolute;content:"";pointer-events:none}
#topicMap button:before{inset:0;z-index:-1;background:linear-gradient(95deg,var(--shade) 2%,transparent 95%),linear-gradient(0deg,var(--shade),transparent 65%),var(--land) var(--pos)/cover;opacity:.57}
#topicMap button:after{inset:6px;border-radius:12px;border:1px solid #ffdc903b}
#topicMap .medal{position:absolute;width:clamp(49px,5vw,69px);right:16px;top:16px;color:#ffda96;background:#23182675;border-radius:50%;filter:drop-shadow(0 2px 8px #0e0a0f44)}
#topicMap .stamp{color:#ffefcf;font:14px/1 Georgia,"Songti SC",serif;background:#ac392a;border:1px solid #ffc58a;padding:4px 5px;letter-spacing:2px;border-radius:4px;position:absolute;top:17px;left:19px;transform:rotate(-3deg)}
#topicMap .number{margin-left:48px;max-width:calc(100% - 108px);line-height:23px;color:#fdd496;font-size:12px;letter-spacing:.09em;font-weight:700}
#topicMap em{font-style:normal;letter-spacing:.02em;color:#ffeed9;font-weight:500;border-left:1px solid #e8bc867d;line-height:14px;padding-left:9px}
#topicMap strong{font:400 clamp(20px,1.7vw,26px)/1.12 Georgia,serif;max-width:80%;text-wrap:balance;text-shadow:0 1px 5px #140d0c66;letter-spacing:-.02em}
#topicMap .domainMeta{font-size:12px;color:#ffeacc;gap:10px;max-width:calc(100% - 26px)}
.weekBars{display:inline-flex;gap:3px;align-items:flex-end;height:18px}
.weekBars i{border-radius:2px 2px 0 0;width:4px;background:#d8ac74}
.weekBars i:last-child{background:#fff0cd}
.picked{position:absolute;right:19px;bottom:15px;display:grid;place-items:center;border:1px solid #ffdfab87;border-radius:50%;height:26px;width:26px;font:20px/1 Georgia}
#topicMap button[aria-pressed=true]{box-shadow:0 0 0 3px #bd6e31,0 7px 20px #6b1c182b}
#topicMap button[aria-pressed=true] .picked{background:#ffdfa4;color:#351414}
#topicMap button[aria-pressed=true]:after{border-color:#ffdc90}
#topicMap button:focus-visible{outline:3px solid var(--accent);outline-offset:4px}
main[data-section="themes"] :is(#trends,#results){scroll-margin-top:110px}
main[data-section="themes"] #trends article{background:var(--surface);border-radius:18px}
main[data-section="themes"] #trends .bars i{background:linear-gradient(#dda85f,#76253a);border-radius:6px 6px 0 0}
main[data-section="themes"] #results article{border-inline-start:3px solid #b8754b}
main[data-section="themes"] #results article h3 button{font-weight:400}
@media(hover:hover) and (prefers-reduced-motion:no-preference){
 #topicMap button:before,#topicMap button .medal{transition:transform .6s,opacity .5s}
 #topicMap button:hover:before{transform:scale(1.06);opacity:.7}
 #topicMap button:hover .medal{transform:translateY(3px)}
}
@media(max-width:990px){#topicMap{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:740px){
 main[data-section="themes"] header{padding:clamp(150px,44vw,270px) 22px 21px}
 main[data-section="themes"] header:before{mask-image:linear-gradient(black 66%,transparent)}
 main[data-section="themes"] header h1{font-size:36px}
 main[data-section="themes"] header small{font-size:11px;letter-spacing:0}
 main[data-section="themes"] nav{gap:3px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:thin;padding-block:9px}
 main[data-section="themes"] nav button{flex:none;white-space:nowrap;padding:6px 10px;text-align:center;font-size:13px}
 main[data-section="themes"] nav button:last-child{position:sticky;right:0;margin:0;background:var(--surface);box-shadow:-5px 0 12px var(--paper)}
 .mixBar{padding:8px 0}.mixBar small{display:none}.mixBar h2{font-size:21px}
 .mixBar .controls{gap:5px}.mixBar button{padding:7px;font-size:13px;min-height:42px}
}
@media(max-width:630px){#topicMap{grid-template-columns:1fr;gap:12px}#topicMap button{min-height:149px}#topicMap strong{font-size:23px}#refine{flex:1 1 100%}}
@media(max-height:550px),(max-width:370px){.mixBar{position:static}}
.mixBar button:focus-visible,#refine summary:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
#trends .scroll{max-height:66vh}#trends th{background:var(--surface);position:sticky;left:0;z-index:1}#trends tr:first-child th{top:0;z-index:2}
@media(forced-colors:active){#topicMap button{border:1px solid ButtonText}#topicMap button[aria-pressed=true]{outline:3px solid Highlight}}
`;