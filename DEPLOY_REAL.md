# FindBack Pakistan — Real Public Deployment Guide
## Asli Public Deployment (Demo Nahi, Real Website)

Ye guide FindBack Pakistan ko internet par **real public website** banane ke
liye hai — koi bhi link khol kar register kar sakega, reports daal sakega,
aur data hamesha ke liye database me save rahega. Total cost: **PKR 0**.

**Stack (sab free):**
- **GitHub** — code ki copy (source)
- **Neon** — free PostgreSQL database (data yahan save hoga)
- **Render** — free backend server (FastAPI API)
- **Netlify** — free frontend website (React)

> **Zaroori sach pehle parh lo:** Website real hogi, lekin asal gumshuda
> afraad ka real data public karne se pehle legal/privacy review aur
> idaron (police, hospitals, shelters) ke saath partnership zaroori hai.
> Tab tak sirf test/synthetic data use karo. Ye guide website ko live
> karne ke liye hai — real-world launch ka faisla us review ke baad hoga.

---

## Step 0 — Tayyari (5 minute)

Tumhe chahiye:
- GitHub account (github.com — free)
- Neon account (neon.tech — GitHub se sign in ho jata hai)
- Render account (render.com — GitHub se sign in ho jata hai)
- Netlify account (tumhara pehle se hai)
- Laptop par Git installed (`git --version` se check karo; na ho to git-scm.com se install karo)

**Do secret keys pehle bana lo** (PowerShell me, backend folder se):

```powershell
.\.venv\Scripts\python.exe -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

Ye **ENCRYPTION_KEY** hai. Ise kahin mehfooz likh lo (password manager ya
band file) — **agar ye kho gayi to encrypted contact numbers kabhi nahi
khulenge.** SECRET_KEY Render khud bana dega (blueprint me set hai).

---

## Step 1 — GitHub par code bhejo (10 minute)

1. github.com par login karo → **New repository** → naam
   `findback-pakistan` → **Private** ya Public (tumhari marzi) →
   **Create repository**. (README/.gitignore add mat karo, humare paas
   pehle se hain.)
2. PowerShell kholo aur project folder me jao:

```powershell
cd D:\FindBack-Pakistan-NEW\FindBack-Pakistan-COMPLETE\01-Project-Code
git init
git add .
git status
```

3. `git status` ki list gaur se dekho: is me **`.env` file NAHI honi
   chahiye** (humari `.gitignore` use rok deti hai). Agar `.env` nazar
   aaye to ruk jao aur pehle batao.
4. Phir:

```powershell
git commit -m "FindBack Pakistan - complete MVP, production ready"
git branch -M main
git remote add origin https://github.com/TUMHARA-USERNAME/findback-pakistan.git
git push -u origin main
```

`TUMHARA-USERNAME` ki jagah apna GitHub username likho. Pehli dafa push
par browser me GitHub login khulega — wahan sign in kar do.

**Kabhi bhi `.env`, passwords ya keys GitHub par mat bhejna.** Code me
koi password nahi hai; saare secrets sirf Render/Neon ki settings me
jayenge.

---

## Step 2 — Neon par free database banao (5 minute)

1. neon.tech par GitHub se sign in karo.
2. **Create project** → naam `findback` → region woh chuno jo Pakistan se
   qareeb ho (masalan Singapore ya Frankfurt — Render ke region se match
   karna behtar hai; hum Render par Frankfurt use kar rahe hain, to Neon
   par bhi Europe/Frankfurt qareeb hoga).
3. Project banne par **Connection string** milegi, is tarah ki:

```
postgresql://neondb_owner:PASSWORD@ep-xxxx.eu-central-1.aws.neon.tech/neondb?sslmode=require
```

4. Is poori line ko copy karke mehfooz rakho. Ye tumhari **DATABASE_URL**
   hai. `?sslmode=require` wala hissa lazmi rakho — Neon SSL ke baghair
   connection nahi deta, aur humara code isay support karta hai.

---

## Step 3 — Render par backend live karo (10 minute)

1. render.com par GitHub se sign in karo.
2. **New → Blueprint** → apni `findback-pakistan` repository select karo.
   Render humari `render.yaml` file parh kar khud service bana dega
   (Docker, free plan, health check `/api/health`).
3. Render env variables maangega. Ye values do:

| Variable | Value |
|---|---|
| `ENVIRONMENT` | `production` (pehle se bhara hoga) |
| `DATABASE_URL` | Neon wali poori connection string |
| `SECRET_KEY` | Render khud generate karega (Generate dabao agar pooche) |
| `ENCRYPTION_KEY` | Step 0 wali Fernet key |
| `CORS_ORIGINS` | Abhi `https://findback-pakistan.netlify.app` likh do — Step 4 ke baad asal Netlify URL se badal dena |
| `PHOTO_STORAGE` | `db` (pehle se bhara hoga) |
| `JWT_EXPIRE_MINUTES` | `480` |

4. **Apply / Deploy** dabao. Pehli build me kuch minute lagenge (Docker
   image banta hai, phir database tables khud ban jate hain — migrations
   start par chalti hain).
5. Deploy complete ho to backend ka URL milega, masalan:
   `https://findback-backend.onrender.com`
6. Browser me kholo: `https://findback-backend.onrender.com/api/health`
   → `{"status":"ok",...}` aana chahiye.
   Phir `/api/health/db` → `"database":"connected"`, `"dialect":"postgresql"`.

**Free tier ki sachai:** Render free service 15 minute khamoshi ke baad
so jati hai; pehli request par jaghne me ~50 second lag sakte hain. Ye
normal hai, kharab nahi. Mahine ke free hours bhi limited hote hain.

**Agar deploy fail ho:** Render ke Logs dekho. Aam wajahen: DATABASE_URL
me `sslmode=require` missing, ENCRYPTION_KEY ghalat format, ya SECRET_KEY
chhota. Humara code production me ghalat secrets par saaf error deta hai —
log me wohi error parh kar theek karo.

---

## Step 4 — Netlify par website live karo (10 minute)

**Tareeqa A (recommended — GitHub se auto-deploy):**

1. Netlify dashboard → **Add new site → Import an existing project** →
   GitHub → `findback-pakistan` repo select karo.
2. Netlify humari `netlify.toml` parh lega (base `frontend`, build
   `npm run build`, publish `dist`). Kuch badalne ki zaroorat nahi.
3. **Environment variables** me ek variable add karo:
   - `VITE_API_URL` = `https://findback-backend.onrender.com`
     (tumhara asal Render URL)
4. **Deploy site** dabao. Build ke baad website ka URL milega, masalan
   `https://findback-pakistan.netlify.app`.
5. **Zaroori:** Ab Render par wapas jao → backend service →
   Environment → `CORS_ORIGINS` ko apne asal Netlify URL par set karo
   (masalan `https://findback-pakistan.netlify.app`) → Save. Render
   khud restart ho jayega. Is ke baghair browser API ko rok dega
   (wahi purana "Network Error").

**Tareeqa B (manual — bina Git build ke):**

```powershell
cd D:\FindBack-Pakistan-NEW\FindBack-Pakistan-COMPLETE\01-Project-Code\frontend
$env:VITE_API_URL = "https://findback-backend.onrender.com"
npm.cmd run build
```

Phir Netlify Drop (app.netlify.com/drop) par `frontend\dist` folder
drag kar do. `VITE_API_URL` build ke waqt bundle me likha jata hai, is
liye backend URL badle to dobara build karna padega. Tareeqa A me ye
khud ho jata hai — is liye wahi behtar hai.

**Site ka naam:** Netlify me Site settings → Change site name se
`findback-pakistan` jaisa saaf naam rakh sakte ho.

---

## Step 5 — Production par admin banao (5 minute)

Website live hone ke baad pehla admin account banana hai:

1. Render dashboard → backend service → **Shell** tab kholo.
2. Ye command chalao (email/naam/password apne rakho):

```bash
python scripts/create_admin.py --email tumhara@email.com --name "Tumhara Naam" --password "MazbootPassword123"
```

3. Ab Netlify wali website par usi email/password se login karo — admin
   dashboard khulna chahiye.

Password kahin chat me mat bhejna; seedha Shell me type karo.

---

## Step 6 — Live test checklist (10 minute)

Har step par tick lagao:

- [ ] Netlify URL khulta hai, homepage premium design me dikhta hai
- [ ] **Register** hota hai (Family/Guardian account banao)
- [ ] Login ke baad sidebar dashboard aata hai
- [ ] **Missing report** submit hoti hai (6-step form) — Case ID `FB-M-...` milta hai
- [ ] Logout → **Citizen/Finder** account → **Found report** me wahi naam
      Urdu me (احمد خان) — submit par **Possible Matches** me similarity
      ring ke saath match aata hai
- [ ] Admin login → Match Reviews → **Approve** → family account ko
      **notification** milta hai
- [ ] Logout karke public **Search** me case dekho — **mobile number
      nazar nahi aana chahiye**
- [ ] Urdu language on karo — layout right-to-left, Nastaliq font
- [ ] **Restart test:** Render par backend ko Manual Deploy/Restart karo,
      phir website dobara kholo — reports aur match **waisay hi mojood**
      honay chahiye (yeh saboot hai ke data asal database me hai, demo nahi)
- [ ] Photo upload karke dekho, restart ke baad bhi photo khulni chahiye
      (`PHOTO_STORAGE=db` ki wajah se)

Sab tick ho jaye to tumhari website **real public** hai: link kisi ko bhi
bhejo, woh register karke report daal sakta hai.

---

## Step 7 — Baad me (jab chaho)

- **Custom domain:** Netlify par apna domain (masalan
  `findback.pk`) lag sakta hai; domain kharidna paid hai (~PKR kuch hazar
  saalana), hosting free rahegi. Domain badlo to Render par
  `CORS_ORIGINS` bhi update karna.
- **Contact info:** Footer me abhi placeholder email/phone hai
  (`info@findback.pk`, `+92-300-1234567`) — asal contact daalne ke liye
  frontend code me badal kar dobara deploy karo.
- **Code update:** GitHub par `git push` karte hi Render aur Netlify
  khud naya version deploy kar denge (auto-deploy on hai).
- **Database backup:** Neon free tier me point-in-time restore limited
  hota hai; ahem data ke liye waqtan fawaqtan Neon console se backup
  check karte raho.

## Honest limits (sachai, chhupaya kuch nahi)

- Render free service so jati hai — pehla load ~50 second le sakta hai.
- Neon free database ki storage/compute limits hain; zyada users par
  paid plan lagega.
- Photos database me save hoti hain (`PHOTO_STORAGE=db`) — restart par
  nahi urti. Bohat zyada photos par object storage behtar hoga.
- Password-reset email ke liye SMTP chahiye; us ke baghair admin reset
  token deta hai. System jhooti "email bhej di" nahi kehta.
- Matching scores data similarity hain, pehchan ki guarantee nahi.
  Sirf authorized human reviewer match confirm karta hai.
- **Real gumshuda afraad ka data public launch se pehle:** legal/privacy
  review, bachon ki hifazat ke processes, aur police/hospitals/shelters
  ke saath formal partnership zaroori hai. Tab tak website ko test aur
  demo data ke saath chalao, aur kisi ki asal zaati maloomat public mat
  karo.
