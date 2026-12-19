# CCTC • एक जगह पर ज़रूरी सेटिंग

## पहले डिवाइस पर सूचना जाँचें

1. [ऐप खोलें](https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/) और अपने खाते में sign in करें। iPhone पर Safari में Share → Add to Home Screen दबाएँ और नए आइकन से खोलें।
2. Alerts & install → News → Save device alerts → Allow चुनें। अनुमति बंद है तो साइट की Settings में Notifications जाँचें। अनुमति हर डिवाइस पर अलग है।
3. [Research desk](https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/#field) में अपनी रुचि का शब्द लिखें और Follow search दबाएँ। Workspace → Daily research briefing → Read preferences → Push → Save briefing चुनें। फिर Read preferences से पुष्टि करें।
4. पिछले UTC दिन में नया मेल खाने वाला रिकॉर्ड होने पर एक सूचना की जाँच करें। ऐप बंद होने के बाद भी सूचना आई या नहीं, डिवाइस और समय लिखें। विकल्प हटाकर Save briefing दबाएँ और अगली बार बंद होना जाँचें। अनुमति देने से पहले तक Daily calendar check का उपयोग करें। अलग से कोई paid plan चालू नहीं किया गया।

## ईमेल से शोध सारांश चाहिए तो

साइन इन का SMTP अलग है। ईमेल सारांश के लिए अपने नियंत्रण का [Resend domain](https://resend.com/domains) चुनें। Add Domain से मिले DNS रिकॉर्ड अपने domain में लगाएँ और Verified देखें। [API Keys](https://resend.com/api-keys) में Create API key → Sending access चुनकर उसी domain तक सीमित करें। [Supabase secrets](https://supabase.com/dashboard/project/xwjtxcltbmdbciqdhdcv/functions/secrets) में RESEND_API_KEY और CCTC_FROM (सत्यापित पते का पूरा ईमेल) जोड़ें। कोई password, key या screenshot चैट या GitHub में न रखें। पहले मुफ़्त सीमा जाँचें। Domain का खर्च हो सकता है। बिना domain के push और calendar से काम जारी रखें। अगली scheduled जाँच के बाद Read preferences से Email आज़माएँ। पते का सत्यापन और Spam भी जाँचें। असफल होने पर पहले verified sender की spelling जाँचें।

## शोध के लिए

- OpenAlex का access इस पीसी और [GitHub के workflow](https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA/actions/workflows/readiness.yml) में जाँचा गया। कोई नई key नहीं चाहिए। भविष्य में 401 आए तो [खाते की सेटिंग](https://openalex.org/settings/api) से नई key लेकर [Actions secrets](https://github.com/sona4518/CHANDNI-CHOCK-TO-CHINA/settings/secrets/actions) → OPENALEX_API_KEY → Update में बदलें। पुरानी key रद्द करें और Run workflow में 200 जाँचें। Windows की एन्क्रिप्टेड प्रति अलग है। उसे दूसरे खाते में कॉपी न करें।
- CNKI, Wanfang और CQVIP के लिए अभी कोई फ़ाइल देने की आवश्यकता नहीं है। जब अनुमत citation export हो, Research desk → Private import → Choose File → Read file चुनें। चीनी अक्षर बिगड़ें तो GB18030 आज़माएँ। Clear private records दबाएँ। सार्वजनिक संग्रह के लिए लाइब्रेरी से metadata redistribution और API की लिखित शर्तें चाहिए। बिना अनुमति private import तक रहें।
- Semantic Scholar, NCBI और Crossref के सार्वजनिक अनुरोध बिना अतिरिक्त सेटिंग चल सकते हैं। 429 पर प्रतीक्षा करें। अतिरिक्त access उपलब्ध हो तभी repository secrets में .env.example के नाम से रखें। Zenodo connector के लिए ZENODO_ACCESS_TOKEN वैकल्पिक है। पेड सेवा नहीं जोड़ी गई।
- ऐप और रिपॉज़िटरी सार्वजनिक हैं। विद्यार्थियों के निजी दस्तावेज़ इनमें न डालें। किसी खाते को बदलने पर SESSION_CHECKPOINT.md और नवीनतम Git log से शुरुआत करें।
