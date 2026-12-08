# SADDAM TV — دليل الربط مع GitHub والنشر على التلفاز والهاتف

## 1) ربط المشروع بحسابك على GitHub

### الطريقة الأسهل (من داخل التطبيق — لوحة الأدمين)
1. افتح `/admin` وسجّل الدخول (كلمة السر الافتراضية: `SADDAM-ADMIN` ثم غيّرها من تبويب الأمان).
2. تبويب **ربط GitHub**: الصق Personal Access Token من حسابك
   (GitHub → Settings → Developer settings → Personal access tokens → نطاق `repo`).
3. اضغط **تحقق** ثم **إنشاء مستودع** — سيُنشأ المستودع تلقائياً باسم `saddam-tv`.
4. انسخ أوامر الدفع الظاهرة ونفّذها في مجلد المشروع:

```bash
git init
git add .
git commit -m "SADDAM TV v1.0.0"
git branch -M main
git remote add origin <رابط-المستودع>
git push -u origin main
```

### الطريقة اليدوية
نفس الأوامر أعلاه مع إنشاء المستودع يدوياً من موقع github.com → New repository.

## 2) نشر التطبيق كتطبيق حقيقي (Vercel)
1. ادخل vercel.com → **New Project** → استورد مستودع `saddam-tv` من GitHub.
2. أضف متغير البيئة `DATABASE_URL` (رابط قاعدة PostgreSQL، مثال: من Neon أو Supabase).
3. بعد أول نشر نفّذ مرة واحدة: `npx drizzle-kit push` لإنشاء الجداول.
4. كل `git push` لاحق = تحديث تلقائي للتطبيق.

## 3) التثبيت على الهاتف والتلفاز (PWA)
- **الهاتف (أندرويد/iOS):** افتح رابط التطبيق في Chrome/Safari ← القائمة ←
  «إضافة إلى الشاشة الرئيسية» / «تثبيت التطبيق». سيظهر تطبيق SADDAM بأيقونته الذهبية ويعمل بملء الشاشة.
- **تلفاز أندرويد:** افتح المتصفح (أو Downloader) ← أدخل الرابط ← ثبّت من القائمة،
  أو افتح التطبيق مباشرة من المتصفح واجعله بملء الشاشة. واجهة التطبيق مصممة لأجهزة التحكم عن بعد
  (تنقل بالأسهم + OK + ESC).

## 4) دورة رموز QR (الأدمين فقط) — الروابط الذكية
- كل رمز QR يحتوي الآن **رابط الموقع نفسه**: أي كاميرا/ماسح يفتح الموقع مباشرة.
  - رمز التفعيل: `https://domain.com/?code=SDD-XXXX-XXXX` (ويعمل تلقائياً عند فتح الصفحة).
  - مع اشتراك مرفق: `https://domain.com/?code=...&x=<base64>` → تفعيل + ضبط السيرفر بمسحة واحدة.
  - رمز اشتراك Xtream: `https://domain.com/?x=<base64>` → يحفظ السيرفر مباشرة.
- **الرابط العام** يُضبط من أعلى لوحة الأدمين («الرابط العام للتطبيق»): ضع دومين Vercel الحقيقي
  بعد النشر حتى تحمل الرموز رابطك الدائم وليس رابط المعاينة المؤقت.
- الرموز القديمة بصيغة JSON ما تزال مدعومة عند المسح من داخل التطبيق.

## 5) تشغيل المشغل من الهاتف عبر Termux (مختبر محلي)
```bash
pkg update && pkg install nodejs git postgresql -y
git clone https://github.com/wyhnc002-cell/saddam-tv.git && cd saddam-tv
npm install
initdb -D $HOME/pgdata
pg_ctl -D $HOME/pgdata -l $HOME/pg.log start
createdb saddam
bash scripts/db-push.sh "postgresql://localhost:5432/saddam"
NODE_OPTIONS=--max-old-space-size=3072 npm run build
termux-wake-lock
npx next start -H 0.0.0.0
```
- أجهزة نفس الواي فاي تفتح: `http://<IP-الهاتف>:3000` (اعرف IP بـ `ip a`).
- الأدمين → «الرابط العام» = نفس الرابط ← رموز QR محلية تعمل داخل الشبكة.
- حدود Termux: بلا دومين/HTTPS/استمرارية 24/7 → للنشر العام استعمل Vercel (القسم 2).

## 6) الدفع التلقائي إلى GitHub بتوكن محفوظ
1. `/admin` → تبويب «ربط GitHub» → الصق التوكن → تحقق (يُحفظ التوكن في السيرفر).
2. من مجلد المشروع نفّذ: `bash scripts/push-github.sh`
   السكربت يقرأ التوكن المحفوظ، ينشئ المستودع باسم `saddam-tv` إن لم يوجد، ويرفع كل الكود.
3.bديل: متغير بيئة `GITHUB_TOKEN` أو تمرير التوكن: `bash scripts/push-github.sh ghp_... اسم-المستودع`.

## 7) كلمة سر الأدمين
الافتراضية `SADDAM-ADMIN` — غيّرها فوراً من تبويب **الأمان** في لوحة الأدمين.
