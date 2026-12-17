# Chandni owner guide

[Open the app](https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/) or extract the whole source ZIP on Windows and double-click Start Radar.cmd with Node 24+ installed. Use the live site for account confirmation. No database password is needed to run the app.

## 1 · सही पते पर वापस आएँ

[Chandni URL settings](https://supabase.com/dashboard/project/xwjtxcltbmdbciqdhdcv/auth/url-configuration) में Site URL बदलकर Save changes करें। Redirect URLs में Add URL दबाकर नीचे वाला पूरा पता भी सेव करें।

    https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/

मोबाइल या कंप्यूटर में [ऐप खोलें](https://sona4518.github.io/CHANDNI-CHOCK-TO-CHINA/) और Sign in → Create account चुनें। अपने तय किए गए admin email का इस्तेमाल करें। Email confirm करके उसी खाते में login करें। Admin केवल verified और approved account को मिलता है। पुराना confirmation link गलत हो तो नया password reset email माँगें।

## 2 · Google login

[Google Auth Platform](https://console.cloud.google.com/auth/clients) में Chandni के लिए अलग project चुनें या बनाएँ। Branding और support email भरें। Audience में External चुनें और testing में अपना email Test users में जोड़ें। Clients → Create client → Web application चुनें।

Authorized JavaScript origins में केवल यह लिखें

    https://sona4518.github.io

Authorized redirect URIs में यह लिखें

    https://xwjtxcltbmdbciqdhdcv.supabase.co/auth/v1/callback

[Chandni Providers](https://supabase.com/dashboard/project/xwjtxcltbmdbciqdhdcv/auth/providers) में Google खोलें। Google से मिले Client ID और Client secret वहीं भरकर Enable और Save करें। ऐप को reload करने पर Continue with Google दिखाई देगा। पहले दूसरे browser में login जांचें। लोगों के लिए खोलने से पहले Google Audience में testing की स्थिति जाँच लें। Google login के लिए अलग SMTP की ज़रूरत नहीं है।

[Google login documentation](https://supabase.com/docs/guides/auth/social-login/auth-google)

## 3 · Public email signup

अगर आपके पास अपना domain है तो [Resend Domains](https://resend.com/domains) में उसे जोड़ें। वहाँ बताए हुए DNS records अपने domain provider में लगाएँ और Verified होने दें। [Resend API keys](https://resend.com/api-keys) में sending key बनाएँ। [Chandni SMTP settings](https://supabase.com/dashboard/project/xwjtxcltbmdbciqdhdcv/auth/smtp) में custom SMTP enable करें।

| Field | Value |
| --- | --- |
| Sender name | China Radar |
| Sender email | अपने verified domain का पता |
| Host | smtp.resend.com |
| Port | 587 |
| Username | resend |
| Password | Resend sending API key |

Save करके किसी non-team test email से signup और password reset दोनों जाँचें। Secret सिर्फ़ dashboard में भरें। उसे GitHub या chat में न डालें। GitHub Pages का github.io पता आपका अपना DNS domain नहीं है। Domain न हो तो पहले Google login करें। Free limits और Supabase की अलग rate limits लागू होंगी।

[SMTP guide](https://supabase.com/docs/guides/auth/auth-smtp) · [Resend SMTP](https://resend.com/docs/send-with-smtp) · [Resend plan](https://resend.com/pricing)
