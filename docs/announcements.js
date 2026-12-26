(() => {
  const edition = "1.12.1";
  // IDs change with editorial content, independently of the app release.
  let ids=["petals-1121","blossom-1120","study-hub-199","notice-ledger-1","folder-protection-1","feed-review-1"];
  const key=id=>"announcement-seen-"+id;
  const summary = "Here are your latest updates. Explore research themes and check journal coverage. Open a supervisor profile to see the university source. Please confirm application dates with the university.";
  const reviewText = `01   Pehle kya bachana hai?
Sabse bada risk~Ek purani post do baar dikhna thoda annoying hai. Lekin ek valid scholarship chhup gayi toh poora saal ja sakta hai. Isliye pehla sawaal hai, “Koi abhi bhi apply kar sakta hai?” Agar jawab clear nahi hai, listing visible rahe.
Sirf age se faisla kyun nahi?~March ka notice February tak open ho sakta hai. Finder ka 185-day rule aur collection ke 120, 365 aur 370 din ke limits hata diye. Purani news ki cap bhi hati. Publish date, intake aur deadline alag hain.
Option A   /   Labels first~Sab entries usi order mein rakhein. Verified closed ke liye halka background, readable text, icon aur “Closed for this intake” label dein. Colour akela signal na ho. Risk sabse kam, par scroll abhi bhi lamba rahega.
Option B   /   Student chooses~All ko default rakhein. “Open + needs checking” aur “Show confirmed closed” optional views dein. Har view par count aur Show all rahe. Student ek tap mein wapas aa sake.
Option C   /   Archive later~Sirf evidence aur review ke baad confirmed closed cycle ko searchable archive mein rakhne par vichaar karein. Saved links aur old records accessible rahein. Recommendation A first, B by choice. C ko alag approval chahiye. Permanent deletion propose nahi hai.

02   Deadline ka proof kaise milega?
Step 1   /   Pehle notice samjhein~Original university, department ya scholarship body ka link aur exact line dekhein. Chinese notice mein 发布时间 publication time hai. 申请截止时间 application cut-off hai. Result, event report, correction aur call for applications ko alag samjhein. Ek hi notice mein do tarah ki khabar ho sakti hai.
Step 2   /   Sahi batch milayein~University, programme, degree, campus, country eligibility, intake, round aur application route match karein. Embassy nomination aur university portal ki dates alag ho sakti hain. Ek route band hai toh doosra automatically band nahi hota.
Step 3   /   Ghadi bhi check karein~Source ka time zone aur exact cut-off dekhein. Date-only deadline par subah se closed na dikhayein. Hour ya zone unclear hai toh “Check the exact time” dikhayein. Galat midnight assume na karein.
Step 4   /   Latest correction dekhein~Official extension, reopening, withdrawal aur revised PDF khojein. Same round ke liye naya official correction purani date ko replace kar sakta hai. Conflict, timeout, missing PDF ya translation doubt mein “Needs verification” ke saath visible rakhein.
Step 5   /   Wajah dikhayein~Confirmed closed tabhi propose karein jab matching route ka cut-off beet chuka ho ya official closure ho, aur latest evidence recheck hua ho. Original quote, link, time zone, last checked aur reviewer ka reason rakhein. Sirf AI score par action na ho.

03   Mushkil cases, seedhe answers
Rolling admission~“Until seats are filled” mein koi fixed date nahi hai. Official confirmation tak “Rolling · check availability” dikhayein. Deadline na milna closure ka proof nahi hai.
Old call, new extension~Agar 15 December ki deadline 30 December tak badhi hai toh purani date ke basis par call na chhupayein. Valid extension par updated date aur original history saath rahe. Naye intake ko alag entry mile.
Same link, different news~Ek hi URL par naya intake ya corrected notice aa sakta hai. Title, content, date, source aur round compare karein. Sirf same URL ya similar words dekh kar merge na karein. Exact copies ko group karne par bhi sources dikhne chahiye.
News aur research~Awards, interviews, campus news, books, papers aur programme guides ko application expiry rule se na hataayein. News ki original date dikhayein. Correction ya retraction ho toh uska link saath rakhein. Jo mere liye irrelevant hai woh kisi aur ke kaam ka ho sakta hai.
Meri choice, meri screen~My Activities ka “Mark read & remove” sirf meri chosen entry par lage. Isse source block, public deletion ya automatic ranking change na ho. Agli update aaye toh woh independently visible ho.

04   Galti kaise pakdenge?
Review first   /   20 December 2026~25 December 2026 pehle implementation ka target tha. Ab students aur maintainers ki rai aur explicit approval se pehle koi automatic filter launch nahi hoga. Yeh proposed test plan hai. Accuracy results abhi available nahi hain.
Proposed sample~Kam se kam 200 examples par do reviewers independently original notices padhein. China aur Japan, Chinese aur English, rolling calls, extensions, reopened rounds, no-date items, mismatched zones aur broken pages include karein. Disagreement ko unresolved rakhein.
Shadow check after approval~Pehle candidate decisions ki separate report banayein. Public feed untouched rahe. Har proposed hidden item ka manual evidence check aur purani list se ID-by-ID comparison karein. Missing entries aur galat merges ko bhi count karein.
Stop rule~Useful ya uncertain item galti se hidden hua toh rollout rok dein. Report mein galat hide hue useful items / total useful items aur galat closed labels / total closed labels, dono counts ke saath dikhayein. Zero errors in a sample future guarantee nahi hai.
Aapki rai~Sirf labels, optional filter ya reviewed archive? Kaunsi purani post aapke kaam aayi? Source link, intake aur reason team ko dein. Approval ke baad bhi Show all, correction request, decision log aur previous view restore karne ka option pehle test karein.`;
  const schedules = [
    ["Research Monitor", 1, 20],
    ["OpenAlex archive", 3, 45],
    ["University and scholarship notices", 5, 35],
    ["Research databases", 6, 10],
  ];
  const seen = new Set();
  let active;
  const panel = document.createElement("dialog");
  panel.id = "bulletin";
  panel.setAttribute("aria-labelledby", "newsHeading");
  panel.innerHTML = `<header><button aria-label="Close announcements" type="button">×</button><small>CCTC　 /　 ${edition}</small><h2 id="newsHeading">Announcements</h2></header>
    <section><p id="newsVoice" role="status"></p><button id="newsReplay">Replay audio</button>
    <aside id="bulletinBoard" class="roadCard"></aside>
    <p class="roadDate">20 December 2026 · Student roadmap</p>
    <p>Find current calls by deadline, or select several publication periods together.</p>
    <article class="roadCard">
    <small>01　 STUDENT REQUEST　 •　 REVIEW OPEN</small>
    <h3>Open opportunities first</h3>
    <strong>Now available · Publication date and application windows</strong>
    <p>Purani post bhi open ho sakti hai. Open keeps current application windows. Choose Closed for past deadlines and Over 6 months for the archive.</p>
    <details id="freshPlan"><summary>Original proposal · Pehle proof, phir faisla</summary>
    <p><a href="https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA/releases/latest/download/CCTC-Student-Review.pdf" target="_blank" rel="noopener noreferrer">Download the student review · 5-page PDF ↗</a><br>Last page par apni rai likhein. Save a copy and share it yourself. Nothing is submitted automatically.</p>
    <p><b>Safest first step</b> · Open the official notice to check dates, applicant routes and extensions.</p>
    <p><b>What changed now</b> · Pehle Finder mein 185 din ki limit thi. Collection mein 120, 365 ya 370 din, year aur count limits bhi mili. Inhe hataya hai. Old records ka comparison alag se hua hai. Missing record ko bina source check ke open nahi batayenge.</p>
    <div id="reviewSteps"></div></details></article>
    <article class="roadCard localPlan">
    <small>02　 NOW AVAILABLE　 •　 DEVICE ONLY</small>
    <h3>My Activities, on my device</h3>
    <p>Sirf yeh post hatani hai? “Mark read &amp; remove” hides just that item for you. The next update from the same source will still appear.</p>
    <details id="activityPlan"><summary>How to use My Activities</summary>
    <p><b>Shortlist · Save · Mark read · Mark unread · Mark read &amp; remove.</b> Use them on opportunities, news and updates. Find saved items, read history and removed posts in Activities. Undo, restore, search by date or source, and delete individual entries or clear history yourself. No automatic deletion.</p>
    <p><b>Sign in first.</b> Guests see “Please sign in or create an account to use Activities.” On first use, create or choose a private folder on this device and grant access. Reconnect it if access expires.</p>
    <p><b>Aapki history, aapke paas.</b> CCTC keeps these activity records and shortlists in your folder, separate by profile. No server copy or cloud database. Choose a folder outside cloud sync. If the drive picker is unavailable, choose app-local storage. Clearing site data can erase that folder. Use Manage this folder for encryption and backups. Keep your passphrase safe. Older account applications stay separate. Open My Activities below Announcements to start.</p></details></article>
    <h3>What comes first?</h3>
    <details class="roadList"><summary>10 priorities in order</summary><ol>
    <li>Separate applications from old news</li><li>Show evidence for each scholarship rule</li><li>Check personal eligibility</li><li>Monitor more Chinese sources</li><li>Expand research and books</li><li>Verify supervisors</li><li>Build Literature Review Studio</li><li>Expand HSK Learning World</li><li>Personalise Home and Study Mode</li><li>Add cinematic themes and a journey map</li></ol></details>
    <details class="roadList"><summary>A · A simpler student experience</summary>
    <p>Roz ke kaam pehle. The proposed improvements build on tools you already use.</p><ol>
    <li><b>Personal Home.</b> Resume an application, see today’s opportunities or revisit difficult words.</li>
    <li><b>Three modes.</b> Explore with art, Study with fewer distractions or Research with dense comparisons.</li>
    <li><b>Seven scenes.</b> Suzhou spring, Hangzhou summer, Beijing autumn, Harbin winter, Midnight Shanghai, Dunhuang Manuscript and Bamboo Library with optional soundscapes.</li>
    <li><b>Remember my place.</b> Restore filters and scroll position, even after a trip to the top.</li>
    <li><b>Comparison tray.</b> Compare two or three options by funding, language, deadlines, duration, supervisor, fees and documents. Show only differences.</li>
    <li><b>Announcements.</b> Hindi, English and Mandarin voices, playback speed, important news only, past editions, confirmed calendar dates, Try it now links and optional read-status sync for bulletins only.</li>
    <li><b>Journey map.</b> Explore, find funding, check eligibility, choose a university and supervisor, prepare, apply, track and plan departure.</li>
    <li><b>Quiet study.</b> Pause interruptions and make puzzles optional.</li>
    <li><b>Everyday controls.</b> Search commands, shortcuts, favourites, recent tools, undo, reading progress, one-handed navigation, low-data and offline shelves, accessibility presets, separate audio controls and custom workspaces.</li></ol></details>
    <details class="roadList"><summary>B · Better evidence and deeper learning</summary><p>Har claim ke saath source. See what was checked and where the gaps are.</p><ol>
    <li><b>Better labels.</b> Separate open calls, admissions, extensions, results, events, news, upcoming and uncertain records.</li>
    <li><b>Scholarship evidence.</b> Original Chinese notice, translations, eligibility, fees, stipend, dates, steps, documents, supervisor rules and a dated change log.</li>
    <li><b>Am I eligible?</b> Compare your background and language scores with published rules. Explain matches, gaps, exclusions and unknowns without predicting admission.</li>
    <li><b>China coverage map.</b> Monitor schools, departments, city and provincial offices, CSC, embassies, public WeChat notices, presses, associations, fellowships and research jobs. Distinguish failed checks from no news.</li>
    <li><b>25 research collections.</b> Journalism, political communication, platforms, WeChat, Weibo, Douyin and TikTok, Xiaohongshu, international communication, global media, governance, public opinion, propaganda, censorship, AI, algorithms, digital culture, India–China relations, Global South, film and TV, education, platform labour, computational communication, health, environment and history. Connect timelines, authors, universities, journals and datasets.</li>
    <li><b>Research gaps.</b> Compare years, regions, methods, platforms, open questions and conflicting findings. Sparse results alone do not prove a gap.</li>
    <li><b>Literature Review Studio.</b> Compare theories, samples, methods, findings and limits. Track DOIs, citations, RIS and BibTeX exports, notes, questions, reading priority, corrections and retractions.</li>
    <li><b>Supervisors.</b> Match names, department, role, ORCID, research, methods, projects, contacts and official profiles. Check recruitment separately.</li>
    <li><b>Books.</b> Separate new, forthcoming, rediscovered and revised titles. Track originals, translations, edited volumes, monographs, academic presses, editions, ISBNs and legal access.</li>
    <li><b>HSK Learning World.</b> Tone Theatre, Character Garden, stroke and pinyin games, campus stories, a café, Beijing directions, scholarship interviews, professor meetings, Listening Cinema, Mistake Museum, daily challenges, memory reviews and mock exams.</li>
    <li><b>Weekly digest.</b> Funding, admissions, papers, books, conferences, university and supervisor profiles, a research topic, Mandarin challenge and deadlines. Kiske liye hai? Agla step kya hai?</li>
    <li><b>Weekly audit.</b> Flag duplicates, mislabels, old deadlines, incorrect dates and translations, broken sources, name collisions, retractions, missing issues and unreachable portals.</li></ol></details>
    <details class="roadList"><summary>Progress and remaining checks</summary><p><b>Available now.</b> Spoken updates, viewed announcement IDs synced for signed-in accounts, the 16-page quick guide, illustrated manual, desktop installers, tone practice and combined topic search.</p>
    <p><b>Still open.</b> Live account sync checks, reliable access to two Chinese source pages, licensed CNKI, Wanfang and CQVIP feeds, independent record checks, full 3D character motion, physical iPhone and Mac tests and app store publishing.</p><p><b>Later.</b> Resend email setup and Android device checks. Payments and subscriptions stay off.</p></details>
    <h3>Running now · scheduled checks</h3><div id="newsTimes"></div>
    <p><small>Shown in your local time. Checks may start late and may find no new records. Feature release dates will appear here once confirmed.</small></p>
    <details><summary>Read the audio summary</summary><p>${summary}</p></details>
    <p><a href="https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA/releases/latest" target="_blank" rel="noopener">Release notes & downloads ↗</a></p></section>`;
  const search=document.createElement("input");
  search.type="search";search.ariaLabel=search.placeholder="Search announcements and plans";
  panel.querySelector("#newsReplay").after(search);
  search.oninput=()=>{
    const term=search.value.trim().toLowerCase();
    for(const item of panel.querySelectorAll("section > article,section > details"))item.hidden=!!term&&!item.textContent.toLowerCase().includes(term);
  };
  panel.addEventListener("close",()=>{search.value="";search.oninput()});
  const steps=panel.querySelector("#reviewSteps");
  for(const part of reviewText.split("\n\n")){
    const [title,...rows]=part.split("\n");
    const group=document.createElement("details");
    const heading=document.createElement("summary");
    heading.textContent=title;group.append(heading);
    for(const row of rows){
      const [label,body]=row.split("~");
      const p=document.createElement("p"),b=document.createElement("b");
      b.textContent=label;p.append(b,document.createElement("br"),body);group.append(p);
    }
    steps.append(group);
  }
  const bar = document.createElement("div");
  bar.id = "bulletinAudio";
  bar.hidden = true;
  bar.innerHTML =
    '<span role="status">Playing announcements…</span><button>Read now</button><button>Stop</button>';
  document.body.append(panel, bar);
  const find = (id) => document.getElementById(id);
  const status = find("newsVoice");
  function refresh() {
    if(!window.trip)return;
    const btn = find("announcements");
    if (!btn) return;
    const fresh = ids.some(id=>!hasSeen(id));
    btn.classList.toggle("unheard", fresh);
    btn.setAttribute(
      "aria-label",
      fresh ? "Announcements, new" : "Announcements",
    );
    btn.title = fresh
      ? "New announcements · Listen, then read"
      : "Listen to announcements";
  }
  const hasSeen=id=>seen.has(trip.who()+"|"+id)||!!trip.pref(key(id));
  function remember(id){
    seen.add(trip.who()+"|"+id);
    try{trip.savePref(key(id),true)}catch{}
  }
  let queue=Promise.resolve(),owner="",checked=0;
  const validId=x=>typeof x==="string"&&/^[a-zA-Z0-9_-]{1,80}$/.test(x);
  function sync(force=false){
    if(!window.trip)return;
    const uid=trip.who(),auth=window.cctcDB?.auth;
    if(!auth?.getUser||!account.uid||account.uid!==uid||uid==="guest"){owner="";return}
    if(!force&&owner===uid&&Date.now()-checked<60000)return;
    owner=uid;checked=Date.now();
    queue=queue.then(async()=>{
      if(uid!==trip.who())return;
      const {data,error}=await auth.getUser();
      if(error||data?.user?.id!==uid||trip.who()!==uid)return;
      const remote=data.user.user_metadata?.cctcReadBulletins;
      const known=new Set(Array.isArray(remote)?remote.filter(validId):[]);
      for(const id of known)remember(id);
      refresh();
      const pending=ids.filter(id=>hasSeen(id)&&!known.has(id));
      if(!pending.length||uid!==trip.who())return;
      const result=await auth.updateUser({data:{cctcReadBulletins:[...known,...pending].slice(-250)}});
      if(result.error)throw result.error;
    }).catch(()=>{checked=0});
  }
  function acknowledge(){
    ids.forEach(remember);refresh();sync(true);
  }
  async function loadBoard(){
    try{
      const url=window.cctcNative?"https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/bulletins.json":"bulletins.json";
      const res=await fetch(url,{cache:"no-store"});
      if(!res.ok)return;
      const data=await res.json();
      const items=data.items?.filter(x=>validId(x?.id)&&typeof x.title==="string"&&typeof x.body==="string");
      if(!items?.length)return;
      ids=items.map(x=>x.id);
      const board=find("bulletinBoard");
      board.replaceChildren();
      if(/^\d+\.\d+\.\d+$/.test(data.release)&&data.release.localeCompare(edition,undefined,{numeric:true})>0){
        board.append(link("Update available · "+data.release,"https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA/releases/latest"));
      }
      for(const item of items)board.append(el("b",item.title),el("p",item.body));
      if(panel.open)acknowledge();else refresh();
    }catch{/* Keep the bundled review available offline. */}
  }
  function times() {
    const now = new Date();
    const rows = schedules
      .map(([name, h, m]) => {
        const date = new Date(now);
        date.setUTCHours(h, m, 0, 0);
        if (date <= now) date.setUTCDate(date.getUTCDate() + 1);
        return { name, date };
      })
      .sort((a, b) => a.date - b.date);
    find("newsTimes").replaceChildren(
      ...rows.map(({ name, date }) => {
        const row = document.createElement("div"),
          t = document.createElement("time");
        t.dateTime = date.toISOString();
        t.textContent = date.toLocaleString(undefined, {
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
          timeZoneName: "short",
        });
        row.append(name, t);
        return row;
      }),
    );
  }
  addEventListener("cctc-voice-off",()=>{if(active)show(false)});
  function stop() {
    const a = active;
    active = null;
    if (a) {
      clearTimeout(a.timer);

      a.player.pause();
      a.intro?.pause();
      a.localNode?.stop();
    }
    bar.hidden = true;
    find("newsReplay").disabled = false;
  }
  function show(heard) {
    stop();
    if (!panel.open) {
      panel.dataset.owner = trip.who();
      times();
      panel.showModal();
      panel.scrollTop = 0;
    }
    status.textContent = heard
      ? "Audio complete"
      : "You can read the summary below or replay the audio.";
  }
  function play() {
    if (active) return;
    if (!panel.open) acknowledge();
    dispatchEvent(new Event("cctc-bulletin-start"));
    const speaker=Math.random()<.5?"female":"male";
    const player = new Audio("voice-"+speaker+"-news.mp3");
    const run = (active = { player, owner: trip.who() });
    function finish(ok) {
      if (run !== active) return;
      if (run.owner !== trip.who() || document.hidden) {
        stop();
        return;
      }
      show(ok);
    }
    if (panel.open) {
      status.textContent = "Playing announcements…";
      find("newsReplay").disabled = true;
    } else bar.hidden = false;
    player.onended = () => finish(true);
    player.onerror = () => finish(false);
    run.timer = setTimeout(() => finish(false), 25000);
    function brief() {
      if (run !== active || run.started) return;
      run.started = true;

      if (run.owner !== trip.who() || document.hidden) {
        stop();
        return;
      }
      try {
        player.play().catch(() => finish(false));
      } catch {
        finish(false);
      }
    }
    // The greeting and the bulletin use the same speaker.
    const raw = String(trip.profileName?.() || account.display || account.name || "").trim();
    const first = window.dayGreeting?.firstName(raw) || "";
    const valid = /^[\p{L}\p{M}’'-]{1,30}$/u.test(first);
    bar.firstElementChild.textContent = valid
      ? "Hello, " + first + " · Playing announcements…"
      : "Playing announcements…";
    if(!valid||!account.uid||!window.dayGreeting){brief();return}
    const owner=account.uid;
    const ready=()=>run===active&&owner===account.uid&&!document.hidden&&run.owner===trip.who();
    dayGreeting.privateClip(first,speaker,"hello").then(async clip=>{
      if(!ready())return;
      if(!clip&&!dayGreeting.automatic(first,speaker,"hello"))clip=await dayGreeting.remoteClip(first,speaker,"hello",ready);
      if(!ready())return;
      const src=clip?"data:audio/mpeg;base64,"+clip:dayGreeting.automatic(first,speaker,"hello");
      if(!src){brief();return}
      const greeting=run.intro=new Audio(src);
      greeting.onended=brief;
      if(clip)return dayGreeting.localPlay(greeting,clip,ready,node=>{run.localNode=node});
      greeting.onerror=brief;
      return greeting.play();
    }).catch(brief);
  }
  panel.querySelector("header button").onclick = () => panel.close();
  panel.onclose = () => {
    if (!panel.open) stop();
  };
  find("newsReplay").onclick = play;
  bar.children[1].onclick = () => show(false);
  bar.children[2].onclick = stop;
  addEventListener("keydown", (e) => {
    if (active && !panel.open && e.key === "Escape") stop();
  });
  addEventListener("storage", refresh);
  addEventListener("cctc-user-changed", () => {
    if (active && active.owner !== trip.who()) stop();
    if (panel.open && panel.dataset.owner !== trip.who()) panel.close();
    refresh();sync();
  });
  window.cctcBulletin = { play, refresh, playing:()=>!!active };
  addEventListener("online",()=>{loadBoard();sync(true)});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden){sync(true);loadBoard()}});
  function init(){
    if(window.trip){refresh();sync();loadBoard()}
  }
  if(window.trip)init();
  else addEventListener("DOMContentLoaded",init,{once:true});
  setInterval(()=>{if(!document.hidden){sync();loadBoard()}},300000);
})();
