# قاعدة البيانات — GarasClinicalDemo

`GarasClinicalDemo.bak` نسخة SQL Server من قاعدة بيانات الديمو (فيها كل الـ migrations لحد `20261117140003_ReplaceFeatureCatalogWith18Departments`).

## التشغيل على جهاز جديد

1. **ارجع الداتا بيز:** دبل كليك على `restore-db.cmd`
   بيرجّعها في `(localdb)\MSSQLLocalDB` باسم `GarasClinicalDemo` — نفس اللي في `api/NewGarasClinicalAPI/appsettings.json`.
   لو الداتا بيز موجودة قبل كده بيسألك الأول، وبياخد منها نسخة احتياطي في `database/backups/` قبل ما يكتب فوقها.
2. **شغّل السايت على الداتا بيز دي:** دبل كليك على `start-local.cmd` (في فولدر المشروع الرئيسي)
   بيفتح الـ API في نافذة لوحده على `http://localhost:5256` (Swagger على `/swagger`)،
   وبيشغّل السايت على `http://localhost:3001` وهو متوجّه للـ API ده.

   لو عايز تشغّلهم بإيدك: `dotnet run` جوه `api/NewGarasClinicalAPI`، وفي `web` حط
   `VITE_API_URL=http://localhost:5256` في ملف `web/.env.local` وبعدين `npm run dev`.
   من غير الإعداد ده السايت بيكلّم سيرفر Garas الخارجي مش الداتا بيز المحلية.

## حسابات الدخول (Company: `clinicaldemo`)

| الإيميل | الباسورد | الصلاحية |
|---|---|---|
| admin@clinicaldemo.local | P@ssw0rd | clinic_admin |
| staff@clinicaldemo.local | Staff123! | clinic_staff |
| reader@clinicaldemo.local | Reader123! | clinic_staff |
