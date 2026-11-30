# mashlom-a11y – רכיב נגישות לאתרים

ספריית JavaScript ללא תלויות שמוסיפה לאתר כפתור נגישות קטן. לחיצה עליו פותחת תפריט שבו הגולש יכול להגדיל טקסט, להחליף מצב ניגודיות, להדגיש קישורים ועוד. כל השינויים הפיכים בלחיצה על "איפוס הגדרות".

<div dir="rtl">

## ⚠️ חשוב לדעת לפני השימוש

לפי **תקנה 35א** לתקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), התשע"ג-2013, האתר עצמו צריך לעמוד ב**ת"י 5568** (המבוסס על WCAG 2.0) **ברמה AA**. רכיב נגישות לבדו **לא** הופך אתר לנגיש ולא מקיים את התקנה. עדיין צריך:

- טקסט חלופי (`alt`) לתמונות, ומבנה כותרות תקין (`h1`–`h6`). לפי נספח D לתקן, סעיף 2.4.10 הוא ברמה AA.
- תפעול מלא באמצעות מקלדת ופוקוס נראה לעין.
- ניגודיות צבעים תקינה כברירת מחדל.
- תוויות (`label`) לשדות טפסים והודעות שגיאה נגישות.
- כתוביות לסרטונים, לפי תקנה 35ד.
- **הצהרת נגישות** במקום בולט באתר, לפי **תקנה 35ה**. ההצהרה כוללת את התאמות הנגישות שבוצעו, פרטי רכז/ת נגישות ודרכים ליצירת קשר. הספרייה יכולה להציג הצהרה כזו (ראו `statement` בהמשך), אבל את התוכן צריך למלא בעל האתר.

הרכיב הוא שכבת עזר נוספת לגולשים, ומשלים את ההנגשה של האתר עצמו.

## התקנה

הדרך הפשוטה היא תגית סקריפט אחת, רצוי בתוך ה-`<head>`:

```html
<script src="/path/to/mashlom-a11y.min.js"
        data-position="bottom-left"
        data-statement-url="/accessibility-statement"></script>
```

זה כל מה שצריך. הכפתור מופיע אוטומטית.

### הגדרות מתקדמות

אפשרות א' היא אובייקט גלובלי שמוגדר **לפני** טעינת הסקריפט:

```html
<script>
  window.MashlomA11yConfig = {
    position: 'bottom-right',
    primaryColor: '#7b1fa2',
    statement: {
      organization: 'שם העסק',
      coordinator: { name: 'ישראל ישראלי', phone: '03-1234567', email: 'access@example.co.il' },
      updated: '30.11.2026',
      extraHtml: '<p>באתר בוצעו ההתאמות הבאות: ...</p>'
    }
  };
</script>
<script src="/path/to/mashlom-a11y.min.js"></script>
```

אפשרות ב' היא אתחול ידני:

```html
<script src="/path/to/mashlom-a11y.min.js" data-auto-init="false"></script>
<script>
  MashlomA11y.init({ lang: 'he', position: 'top-left' });
</script>
```

עם npm או bundler (בסביבה כזו אין אתחול אוטומטי):

```js
const MashlomA11y = require('mashlom-a11y');
MashlomA11y.init({ position: 'bottom-left' });
```

## אפשרויות

| אפשרות | data-attribute | ברירת מחדל | תיאור |
|---|---|---|---|
| `lang` | `data-lang` | `'he'` | `'he'` או `'en'` |
| `texts` | – | – | דריסה של טקסטים, לדוגמה `{ title: 'נגישות' }` |
| `position` | `data-position` | `'bottom-left'` | `bottom-left`, `bottom-right`, `top-left`, `top-right`, `middle-left`, `middle-right` |
| `offsetX` / `offsetY` | `data-offset-x` / `data-offset-y` | `16` | מרחק מקצה המסך (מספר בפיקסלים או ערך CSS) |
| `buttonSize` | `data-button-size` | `44` | גודל הכפתור |
| `primaryColor` | `data-primary-color` | `#0b57d0` | הצבע הראשי |
| `zIndex` | `data-z-index` | `2147483000` | ערך z-index |
| `features` | `data-features` | הכל | רשימת יכולות להצגה (ראו בהמשך) |
| `statementUrl` | `data-statement-url` | – | קישור לדף הצהרת הנגישות |
| `statementTarget` | `data-statement-target` | – | לדוגמה `'_blank'` |
| `statement` | – | – | הצהרה מובנית: `{ organization, coordinator: {name, phone, email}, updated, intro, extraHtml }` |
| `persist` | `data-persist` | `true` | שמירת ההגדרות של הגולש בין דפים (localStorage) |
| `storageKey` | `data-storage-key` | `'mashlom-a11y'` | המפתח ב-localStorage |
| `hotkey` | `data-hotkey` | – | קיצור מקלדת לפתיחה, לדוגמה `'alt+shift+a'` |
| `showButton` | `data-show-button` | `true` | `false` מסתיר את הכפתור (לשימוש עם `trigger`) |
| `trigger` | `data-trigger` | – | סלקטור לכפתור משלכם באתר שיפתח את התפריט |
| `icon` | – | – | קוד SVG במקום האייקון שמגיע כברירת מחדל |
| `css` | – | – | CSS נוסף שמוזרק לתוך הרכיב |
| `nonce` | `data-nonce` | – | nonce של CSP. נדרש רק בדפדפנים ישנים ללא constructable stylesheets |
| `onChange` | – | – | callback שמקבל את המצב החדש |

### יכולות (`features`)

`fontSize` (הגדלה/הקטנה של טקסט, 80%–200%), `contrastDark`, `contrastLight`, `invert`, `grayscale`, `links`, `headings`, `readableFont`, `textSpacing` (לפי ערכי WCAG 1.4.12), `stopAnimations` (כולל עצירת וידאו שמתנגן אוטומטית), `bigCursor`, `focus`, `readingGuide`, `altText` (מציג את תיאור התמונה במעבר עכבר).

## התאמת העיצוב

הרכיב רץ בתוך Shadow DOM, כך שה-CSS של האתר לא משפיע עליו וה-CSS שלו לא משפיע על האתר. יש שלוש דרכים מכוונות לשנות את העיצוב שלו.

**1. משתני CSS**, שאפשר לשים בקובץ ה-CSS של האתר:

```css
mashlom-a11y {
  --mla-primary: #7b1fa2;        /* צבע ראשי */
  --mla-on-primary: #fff;        /* צבע טקסט על הצבע הראשי */
  --mla-button-size: 52px;
  --mla-button-radius: 12px;     /* 50% = עיגול */
  --mla-button-bg: #000;
  --mla-button-color: #ff0;
  --mla-button-border: 2px solid #fff;
  --mla-button-shadow: none;
  --mla-offset-x: 24px;
  --mla-offset-y: 90px;
  --mla-panel-width: 400px;
  --mla-panel-bg: #fff;
  --mla-panel-text: #1b1b1f;
  --mla-tile-bg: #f2f4f7;
  --mla-border-color: #c4cad3;
  --mla-radius: 14px;
  --mla-font-family: "Assistant", Arial, sans-serif;
}
```

**2. `::part()`**, לשליטה מלאה ברכיבים בודדים:

```css
mashlom-a11y::part(trigger) { border-radius: 8px; width: 40px; height: 40px; }
mashlom-a11y::part(panel) { box-shadow: none; }
```

ה-parts הזמינים: `root`, `trigger`, `trigger-icon`, `badge`, `panel`, `header`, `close`, `content`, `font-size`, `font-button`, `tile`, `tile-<id>` (לדוגמה `tile-links`), `footer`, `reset`, `statement-link`, `statement`, `reading-guide`, `tooltip`.

**3. האפשרות `css`**, להזרקת CSS ישירות לתוך ה-Shadow DOM:

```js
MashlomA11y.init({ css: '.tile { min-height: 60px; } .title { font-size: 20px; }' });
```

## API

```js
MashlomA11y.open();  MashlomA11y.close();  MashlomA11y.toggle();
MashlomA11y.set('fontStep', 3);           // 130%
MashlomA11y.set('contrast', 'dark');      // 'none' | 'dark' | 'light' | 'invert'
MashlomA11y.set({ links: true, headings: true });
MashlomA11y.getState();
MashlomA11y.reset();                      // החזרת האתר למצבו המקורי
const off = MashlomA11y.on('change', (state) => {});   // גם 'open' ו-'close'
MashlomA11y.destroy();                    // הסרה מלאה של הרכיב
MashlomA11y.init({...});                  // אתחול מחדש עם הגדרות חדשות
```

## איך מובטח שהאתר לא משתנה כל עוד לא לחצו על כלום

- **אפס שינוי ב-DOM של האתר.** אלמנט הרכיב נוסף כילד אחרון של `<html>`, מחוץ ל-`<body>`. לכן הוא לא משפיע על סלקטורים כמו `body > :last-child` ולא נכנס לאלמנטים של האתר.
- **בידוד CSS בשני הכיוונים.** הממשק נמצא ב-Shadow DOM. האלמנט המארח מקבל `all: initial !important` בסגנון inline, כך שגם CSS אגרסיבי של האתר (למשל `* { all: unset !important }` או `mashlom-a11y { display: none !important }`) לא שובר אותו. משתני CSS ו-`::part()` עדיין עובדים כי הם ערוצי ההתאמה המכוונים.
- **אין CSS בדף עד שמפעילים יכולת.** גיליון הסגנונות של היכולות מתווסף (כ-constructable stylesheet, בלי תגית `<style>`) רק כשיכולת מופעלת, ומוסר כשכולן כבויות.
- **אין מאזיני אירועים על הדף כשאין צורך.** מאזינים כמו `pointermove`, `mouseover` ו-`resize` נרשמים רק כשהיכולת הרלוונטית פעילה. המאזינים של "לחיצה מחוץ לתפריט" קיימים רק כשהתפריט פתוח.
- **החזרה מדויקת.** הגדלת הטקסט שומרת את ערכי ה-`style` המקוריים של כל אלמנט ומחזירה אותם בדיוק, כולל הסרת `style=""` שנשאר ריק. גם תוכן שנוסף לדף בזמן שההגדלה פעילה מוגדל לפי הגודל הטבעי שלו, בלי הכפלה.
- **גלובל אחד בלבד:** `window.MashlomA11y`.

כל אלה נבדקים אוטומטית (ראו "פיתוח"). הבדיקות משוות את ה-DOM, **כל** תכונות ה-computed style של כל אלמנט, המיקומים והגדלים לפני טעינת הספרייה, אחרי טעינתה, ואחרי הפעלה של כל היכולות ואיפוס.

## פיתוח

```bash
npm install
npm test          # Playwright: Chromium, Firefox, WebKit
npm run build     # dist/mashlom-a11y.min.js
```

דף הדגמה נמצא ב-`demo/index.html`. מכיוון שהוא טוען את `../src/mashlom-a11y.js`, אפשר לפתוח אותו ישירות בדפדפן.

## מגבלות ידועות

- הגדלת טקסט: אם אלמנט משנה את גודל הגופן שלו לפי class שמתווסף בזמן שההגדלה פעילה (למשל `.active { font-size: 20px }`), השינוי לא ייכנס לתוקף עד לאיפוס.
- תוכן בתוך `iframe` ובתוך Shadow DOM של רכיבים אחרים באתר לא מושפע.
- "עצירת אנימציות" עוצרת אנימציות CSS ווידאו שמתנגן אוטומטית. היא לא עוצרת קרוסלות שמונעות ב-JavaScript או קובצי GIF.
- דרושים דפדפנים מודרניים (Chrome/Edge 90+, Firefox 90+, Safari 15.4+).

</div>
