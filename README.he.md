# @mashlom.me/a11y – רכיב נגישות לאתרים

<div dir="rtl">

[English](README.md)

> **⚠️ הסרת אחריות: הספרייה מסופקת "כמות שהיא" (AS IS), ללא אחריות מכל סוג. היוצרים והמתחזקים אינם נושאים באחריות כלשהי לתוכן שלה, כולל הטקסטים, נוסח הצהרת הנגישות שהיא מייצרת וההנחיות במסמך זה, או לכל תוצאה של השימוש בה, כולל עמידה בדרישות החוק והתקנות. השימוש בספרייה הוא באחריות המשתמש בלבד.**

ספריית JavaScript ללא תלויות שמוסיפה לאתר כפתור נגישות קטן. לחיצה עליו פותחת תפריט שבו הגולש יכול להגדיל טקסט, להחליף מצב ניגודיות, להדגיש קישורים ועוד. כל השינויים הפיכים בלחיצה על "איפוס הגדרות".

כל עוד הגולש לא הפעיל אף יכולת, האתר מתנהג **בדיוק** כמו בלי הספרייה: הספרייה לא משנה את ה-DOM שלו, לא מוסיפה לו CSS, ולא משאירה מאזיני אירועים על הדף.

- [חלק א' – Getting Started: שימוש בספרייה](#חלק-א--getting-started-שימוש-בספרייה)
- [חלק ב' – פיתוח ותרומת קוד](#חלק-ב--פיתוח-ותרומת-קוד)

---

# חלק א' – Getting Started: שימוש בספרייה

## 1. התקנה מהירה – תגית סקריפט אחת

מוסיפים את השורה הבאה לכל דף באתר, רצוי בתוך ה-`<head>`:

```html
<script src="https://cdn.jsdelivr.net/npm/@mashlom.me/a11y@1/dist/mashlom-a11y.min.js"
        data-statement-url="/accessibility-statement"></script>
```

זהו. כפתור הנגישות מופיע אוטומטית בפינה השמאלית התחתונה.

- `@1` בכתובת טוען את הגרסה העדכנית ביותר מסדרה 1.x, כך שתיקוני באגים מגיעים אוטומטית. כדי לנעול גרסה מדויקת כותבים למשל `@1.0.0`.
- אפשר גם להוריד את הקובץ `dist/mashlom-a11y.min.js` ולארח אותו בשרת שלכם.
- עדיף לטעון בתוך ה-`<head>` ולא עם `defer`. כך ההגדרות השמורות של הגולש (למשל ניגודיות כהה) מוחלות לפני שהדף מוצג, בלי הבהוב.

## 2. התקנה דרך npm (React, Vue, Next.js, bundlers)

```bash
npm install @mashlom.me/a11y
```

```js
import MashlomA11y from '@mashlom.me/a11y';      // או: const MashlomA11y = require('@mashlom.me/a11y');

MashlomA11y.init({
  statementUrl: '/accessibility-statement',
  position: 'bottom-left',
});
```

כשמייבאים דרך npm אין אתחול אוטומטי, וצריך לקרוא ל-`init()`. כדאי לקרוא לו פעם אחת, בצד הלקוח, למשל ב-`useEffect` של קומפוננטת ה-root. הספרייה בטוחה גם ל-SSR: בסביבה בלי `document` היא פשוט לא עושה כלום.

החבילה כוללת טיפוסי TypeScript (`src/mashlom-a11y.d.ts`): `MashlomA11yOptions`, `MashlomA11yState`, `MashlomA11yApi`.

אם האתר מחליף שפות, אפשר לשמור על התפריט באותה שפה עם `setLang` (ההגדרות של הגולש נשמרות):

```js
MashlomA11y.init({ lang: currentLang });
// ...בכל פעם ששפת האתר משתנה:
MashlomA11y.setLang(newLang);   // 'he' ו-'en' מובנות; שפה אחרת מקבלת את הטקסטים באנגלית
```

דוגמה ל-Next.js (App Router):

```jsx
'use client';
import { useEffect } from 'react';
import MashlomA11y from '@mashlom.me/a11y';

export default function A11yWidget() {
  useEffect(() => {
    MashlomA11y.init({ statementUrl: '/accessibility' });
    return () => MashlomA11y.destroy();
  }, []);
  return null;
}
```

## 3. הגדרות

יש שלוש דרכים להעביר הגדרות. כולן מקבלות את אותן אפשרויות.

**א. data-attributes על תגית הסקריפט** – מתאים להגדרות פשוטות:

```html
<script src=".../mashlom-a11y.min.js"
        data-position="bottom-right"
        data-primary-color="#7b1fa2"
        data-statement-url="/accessibility"></script>
```

**ב. אובייקט גלובלי** שמוגדר **לפני** הסקריפט – מתאים להגדרות מורכבות:

```html
<script>
  window.MashlomA11yConfig = {
    position: 'bottom-right',
    statement: {
      organization: 'שם העסק',
      coordinator: { name: 'ישראל ישראלי', phone: '03-1234567', email: 'access@example.co.il' },
      updated: '30.11.2026',
      extraHtml: '<p>באתר בוצעו ההתאמות הבאות: ...</p>'
    }
  };
</script>
<script src=".../mashlom-a11y.min.js"></script>
```

**ג. אתחול ידני** עם `data-auto-init="false"`:

```html
<script src=".../mashlom-a11y.min.js" data-auto-init="false"></script>
<script>
  MashlomA11y.init({ lang: 'en', position: 'top-left' });
</script>
```

### טבלת אפשרויות

| אפשרות | data-attribute | ברירת מחדל | תיאור |
|---|---|---|---|
| `lang` | `data-lang` | `'he'` | `'he'` או `'en'`. כל שפה אחרת (למשל `'ru'`) מקבלת את הטקסטים באנגלית, אלא אם `texts` נותן את הטקסטים בשפה שלה. אפשר להחליף אחר כך עם `setLang()` |
| `texts` | – | – | דריסה של טקסטים בממשק, לדוגמה `{ title: 'נגישות' }`. המפתחות מופיעים ב-`I18N` בקוד |
| `position` | `data-position` | `'bottom-left'` | `bottom-left`, `bottom-right`, `top-left`, `top-right`, `middle-left`, `middle-right` |
| `offsetX` / `offsetY` | `data-offset-x` / `data-offset-y` | `16` | מרחק מקצה המסך (מספר בפיקסלים או ערך CSS) |
| `buttonSize` | `data-button-size` | `44` | גודל הכפתור |
| `primaryColor` | `data-primary-color` | `#0b57d0` | הצבע הראשי |
| `zIndex` | `data-z-index` | `2147483000` | ערך z-index |
| `features` | `data-features` | הכל | רשימת יכולות להצגה. ב-data-attribute מפרידים בפסיקים |
| `statementUrl` | `data-statement-url` | – | קישור להצהרת הנגישות שלכם: דף או מסמך (קישור ל-`.pdf` מסומן "(PDF)") |
| `statementTarget` | `data-statement-target` | – | לדוגמה `'_blank'`: נפתח בלשונית חדשה, עם `rel="noopener noreferrer"` והודעה לקורא מסך שהקישור נפתח בלשונית חדשה |
| `statement` | – | – | הצהרה מובנית שמוצגת בתוך התפריט: `{ organization, coordinator: {name, phone, email}, updated, intro, extraHtml }` |
| `persist` | `data-persist` | `true` | שמירת ההגדרות של הגולש בין דפים (localStorage) |
| `storageKey` | `data-storage-key` | `'mashlom-a11y'` | המפתח ב-localStorage |
| `hotkey` | `data-hotkey` | – | קיצור מקלדת לפתיחה, לדוגמה `'alt+shift+a'` |
| `showButton` | `data-show-button` | `true` | `false` מסתיר את הכפתור המובנה (לשימוש עם `trigger`) |
| `trigger` | `data-trigger` | – | סלקטור לכפתור משלכם באתר שיפתח את התפריט |
| `icon` | – | – | קוד SVG במקום האייקון שמגיע כברירת מחדל |
| `css` | – | – | CSS נוסף שמוזרק לתוך הרכיב |
| `nonce` | `data-nonce` | – | nonce של CSP. נדרש רק בדפדפנים ישנים ללא constructable stylesheets |
| `onChange` | – | – | callback שמקבל את המצב החדש |
| `autoInit` | `data-auto-init` | `true` | `false` מבטל את האתחול האוטומטי (רלוונטי רק לתגית סקריפט) |

### יכולות (`features`)

| מזהה | יכולת |
|---|---|
| `fontSize` | הגדלה/הקטנה של טקסט, 80%–200%. עובדת גם באתרים מבוססי px ו-em |
| `contrastDark` / `contrastLight` | ניגודיות כהה / בהירה |
| `invert` | היפוך צבעים. תמונות ווידאו נשארים בצבעים המקוריים |
| `grayscale` | גווני אפור |
| `links` | הדגשת קישורים |
| `headings` | הדגשת כותרות |
| `readableFont` | גופן קריא. אייקונים מבוססי פונטים לא נפגעים |
| `textSpacing` | ריווח טקסט לפי ערכי WCAG 1.4.12 |
| `stopAnimations` | עצירת אנימציות ומעברים, כולל וידאו שמתנגן אוטומטית |
| `bigCursor` | סמן עכבר גדול |
| `focus` | הדגשת פוקוס בולטת |
| `readingGuide` | סרגל קריאה שעוקב אחרי העכבר |
| `altText` | הצגת תיאור התמונה (alt) במעבר עכבר |

לדוגמה, להצגת חלק מהיכולות בלבד: `features: ['fontSize', 'contrastDark', 'links']`.

### הקישור להצהרת הנגישות

יש שתי דרכים להציג את ההצהרה מתוך התפריט:

- **הצהרה משלכם (דף או PDF):** `statementUrl`. בתחתית התפריט מופיע קישור "הצהרת נגישות". קישור ל-PDF מוצג כ"הצהרת נגישות (PDF)".
  ```js
  MashlomA11y.init({ statementUrl: '/files/accessibility-statement.pdf', statementTarget: '_blank' });
  ```
- **ההצהרה המובנית:** `statement: { organization, coordinator: { name, phone, email }, updated }`. התפריט מציג אותה בתצוגה משלה.

בלי אף אחת מהאפשרויות אין בתפריט קישור להצהרה.

### מקלדת

התפריט הוא דיאלוג מודאלי (`role="dialog"`, `aria-modal="true"`). Enter או רווח על הכפתור פותחים אותו ומעבירים את הפוקוס לכותרת שלו. Tab ו-Shift+Tab עוברים בין הפקדים בתוך התפריט, ובקצוות חוזרים להתחלה או לסוף. Escape או כפתור הסגירה סוגרים אותו ומחזירים את הפוקוס לכפתור. גם לחיצה מחוץ לתפריט סוגרת אותו.

## 4. התאמת העיצוב

הרכיב רץ בתוך Shadow DOM, כך שה-CSS של האתר לא משפיע עליו וה-CSS שלו לא משפיע על האתר. יש שלוש דרכים מכוונות לשנות את העיצוב שלו.

**א. משתני CSS**, שאפשר לשים בקובץ ה-CSS של האתר:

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
  --mla-muted-text: #474c55;
  --mla-tile-bg: #f2f4f7;
  --mla-border-color: #c4cad3;
  --mla-radius: 14px;
  --mla-font-family: "Assistant", Arial, sans-serif;
}
```

**ב. `::part()`**, לשליטה מלאה ברכיבים בודדים:

```css
mashlom-a11y::part(trigger) { border-radius: 8px; width: 40px; height: 40px; }
mashlom-a11y::part(panel) { box-shadow: none; }
```

ה-parts הזמינים: `root`, `trigger`, `trigger-icon`, `badge`, `panel`, `header`, `close`, `content`, `font-size`, `font-button`, `tile`, `tile-<id>` (לדוגמה `tile-links`), `footer`, `reset`, `statement-link`, `statement`, `reading-guide`, `tooltip`.

**ג. האפשרות `css`**, להזרקת CSS ישירות לתוך ה-Shadow DOM:

```js
MashlomA11y.init({ css: '.tile { min-height: 60px; } .title { font-size: 20px; }' });
```

**כפתור משלכם:** כדי להשתמש בכפתור שכבר קיים בעיצוב האתר, מגדירים `showButton: false, trigger: '#my-a11y-button'`.

## 5. API

```js
MashlomA11y.init({...});                  // אתחול, או אתחול מחדש עם הגדרות חדשות
MashlomA11y.open();  MashlomA11y.close();  MashlomA11y.toggle();
MashlomA11y.isOpen();
MashlomA11y.setLang('en');                // החלפת שפת התפריט, ההגדרות נשמרות
MashlomA11y.set('fontStep', 3);           // 130%  (טווח: -2 עד 10, בקפיצות של 10%)
MashlomA11y.set('contrast', 'dark');      // 'none' | 'dark' | 'light' | 'invert'
MashlomA11y.set({ links: true, headings: true });
MashlomA11y.getState();
MashlomA11y.reset();                      // החזרת האתר למצבו המקורי
const off = MashlomA11y.on('change', (state) => {});   // גם 'open' ו-'close'. off() מבטל את ההרשמה
MashlomA11y.destroy();                    // הסרה מלאה של הרכיב וביטול כל השינויים
MashlomA11y.version;
```

מפתחות המצב הם: `fontStep`, `contrast`, `grayscale`, `links`, `headings`, `readableFont`, `textSpacing`, `stopAnimations`, `bigCursor`, `focus`, `readingGuide`, `altText`.

## 6. ⚠️ חשוב לדעת: הרכיב לבדו לא מספיק לעמידה בחוק

לפי **תקנה 35א** לתקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), התשע"ג-2013, האתר עצמו צריך לעמוד ב**ת"י 5568** (המבוסס על WCAG 2.0) **ברמה AA**. רכיב נגישות לבדו **לא** הופך אתר לנגיש ולא מקיים את התקנה. עדיין צריך:

- טקסט חלופי (`alt`) לתמונות, ומבנה כותרות תקין (`h1`–`h6`). לפי נספח D לתקן, סעיף 2.4.10 הוא ברמה AA.
- תפעול מלא באמצעות מקלדת ופוקוס נראה לעין.
- ניגודיות צבעים תקינה כברירת מחדל.
- תוויות (`label`) לשדות טפסים והודעות שגיאה נגישות.
- כתוביות לסרטונים, לפי תקנה 35ד.
- **הצהרת נגישות** במקום בולט באתר, לפי **תקנה 35ה**. ההצהרה כוללת את התאמות הנגישות שבוצעו, פרטי רכז/ת נגישות ודרכים ליצירת קשר. אפשר לקשר לדף קיים עם `statementUrl`, או להציג הצהרה בתוך התפריט עם `statement`. את התוכן צריך למלא בעל האתר.

סעיף זה הוא מידע כללי ואינו ייעוץ משפטי. הנוסח המלא של התקנות והתקן נמצא בתיקייה [`docs/`](docs/).

## 7. מגבלות ידועות

- הגדלת טקסט: אם אלמנט משנה את גודל הגופן שלו לפי class שמתווסף בזמן שההגדלה פעילה (למשל `.active { font-size: 20px }`), השינוי לא ייכנס לתוקף עד לאיפוס.
- תוכן בתוך `iframe` ובתוך Shadow DOM של רכיבים אחרים באתר לא מושפע.
- "עצירת אנימציות" עוצרת אנימציות CSS ווידאו שמתנגן אוטומטית. היא לא עוצרת קרוסלות שמונעות ב-JavaScript או קובצי GIF.
- במצבי ניגודיות, תמונות רקע ו-gradients נשארים, והטקסט מעליהם מקבל רקע אחיד.
- דרושים דפדפנים מודרניים (Chrome/Edge 90+, Firefox 90+, Safari 15.4+).

---

# חלק ב' – פיתוח ותרומת קוד

## 1. הקמת סביבה

דרישות: **Node.js 18 ומעלה** ו-git.

```bash
git clone https://github.com/mashlom/accessability.git
cd accessability
npm install
npx playwright install      # הורדת הדפדפנים לבדיקות (Chromium, Firefox, WebKit). פעם אחת בכל מחשב
npm test                    # כל הבדיקות צריכות לעבור לפני שמתחילים
```

### הרצת דף ההדגמה

[`demo/index.html`](demo/index.html) טוען ישירות את `../src/mashlom-a11y.js`, כך שאין צורך ב-build. אפשר לפתוח אותו בדפדפן בלחיצה כפולה. כדי לבדוק גם שמירת הגדרות בין טעינות, כדאי להריץ שרת מקומי:

```bash
npx http-server . -p 8080 -c-1     # ואז לגלוש אל http://localhost:8080/demo/
```

אחרי כל שינוי ב-`src/` מספיק לרענן את הדף.

## 2. מבנה הריפו

```
src/mashlom-a11y.js     כל הספרייה: קובץ יחיד, UMD, בלי תלויות. זה גם ה-entry של npm (main)
src/mashlom-a11y.d.ts   טיפוסי TypeScript ("types" ב-package.json). לעדכן בכל שינוי באפשרויות או ב-API
dist/                   פלט ה-build (מכווץ). ב-.gitignore, נבנה אוטומטית לפני publish
demo/index.html         דף הדגמה, ומשמש גם כ-fixture עיקרי בבדיקות
test/a11y.spec.js       בדיקות Playwright
test/fixtures/          דפים לבדיקות: CSS עוין (hostile), התאמה אישית (custom), כפתור חיצוני (headless)
docs/                   התקנות ות"י 5568 (מקור הדרישות)
playwright.config.js    הרצה ב-Chromium, Firefox, WebKit
scripts/sync-version.js מסנכרן את מספר הגרסה לקוד בזמן npm version
README.md / README.he.md  תיעוד באנגלית (מוצג ב-npm) / בעברית
```

## 3. ארכיטקטורה ועקרונות שאסור לשבור

הדרישה המרכזית: **כל עוד הגולש לא הפעיל כלום, האתר חייב להתנהג בדיוק כמו בלי הספרייה**, ו**איפוס חייב להחזיר אותו בדיוק למצבו המקורי**. כל שינוי בקוד צריך לשמור על העקרונות הבאים:

| עיקרון | איך הוא ממומש בקוד |
|---|---|
| הרכיב לא נוגע ב-`<body>` | האלמנט `<mashlom-a11y>` נוסף כילד אחרון של `<html>` (`attachHost`). MutationObserver על `<html>` מחזיר אותו אם framework מסיר אותו |
| בידוד CSS | ממשק ב-Shadow DOM (`WIDGET_CSS`). על ה-host יש `all: initial !important` inline. ההתאמה האישית עוברת רק דרך משתני `--mla-*` ו-`::part()` |
| אין CSS בדף כשאין יכולת פעילה | `buildPageCss(state)` מחזיר מחרוזת ריקה במצב ברירת המחדל, ואז `PageStyle` מסיר את הגיליון. הגיליון הוא constructable stylesheet (`document.adoptedStyleSheets`), עם fallback לתגית `<style>` |
| כל ה-CSS של היכולות מוגבל ל-`body` | הסלקטורים ב-`buildPageCss` מתחילים ב-`body`, כך שהם לא מגיעים לרכיב עצמו (שנמצא מחוץ ל-body). החריג היחיד הוא `filter` על `html` (היפוך/גווני אפור), כי filter על אלמנט השורש לא שובר `position: fixed` |
| אין מאזינים על הדף כשאין צורך | `applyDomFeatures` רושם ומסיר מאזינים לפי המצב. מאזיני "לחיצה בחוץ" קיימים רק כשהתפריט פתוח |
| החזרה מדויקת של הגדלת טקסט | `TextScaler` שומר לכל אלמנט את ערך ה-`style` המקורי ומחזיר אותו בדיוק, כולל הסרת המאפיין כשהוא לא היה קיים. תוכן חדש נמדד אחרי החזרה זמנית של האבות לערכים המקוריים, כדי למנוע הכפלה. המדידה נעשית כש-transitions מבוטלים (`withoutTransitions`) |
| גלובל אחד בלבד | `window.MashlomA11y`. הקובץ כתוב כ-UMD ונטען גם ב-CommonJS |

### מלכודות שכבר נתקלנו בהן

- **Chromium מסנכרן את מאפיין `style` בעצלתיים.** אחרי שינויים דרך `el.style`, קריאה ל-`removeAttribute('style')` לפני שמשהו קרא את המאפיין משאירה `style=""`. לכן `restoreEl` קורא קודם ל-`getAttribute('style')`. אל תסירו את זה.
- **`transition: all` באתר** גורם ל-`getComputedStyle` להחזיר ערכי ביניים. כל מדידה של גדלים צריכה לרוץ בתוך `withoutTransitions`.
- **ב-Firefox, אזור גלילה שגולש הופך לעצירת Tab.** זו התנהגות תקינה ונגישה, והבדיקות מתחשבות בה. לכן מלכודת הפוקוס של התפריט (`containTab`) חוזרת להתחלה רק כשאין פקד לפני/אחרי האלמנט הממוקד בסדר המסמך, ולא מניחה שרשימת הפקדים שלה היא כל עצירות ה-Tab.
- **`setLang` בונה מחדש את ה-markup שב-shadow root** (`build()`), ולכן אסור לשמור הפניות לאלמנטים שבתוכו מחוץ ל-`this.els` או להוסיף להם listeners. ה-listeners יושבים על ה-shadow root (`mount()`).
- **אסור להשתמש ב-`body *` עם `filter` או `transform`.** הם יוצרים containing block חדש ושוברים אלמנטים עם `position: fixed` באתר.
- הקוד ב-`src/` צריך לרוץ ישירות בדפדפן בלי build, ב-ES2018 ומטה (`var`/`function` ו-prototype, בלי `?.` ו-`??`). אין להוסיף תלויות runtime.

## 4. בדיקות

```bash
npm test                                         # כל הבדיקות, בשלושת הדפדפנים, על src/
npm run test:dist                                # build ואז אותן בדיקות על הקובץ המכווץ
npx playwright test --project=chromium           # דפדפן אחד בלבד (מהיר)
npx playwright test -g "keyboard"                # בדיקה לפי שם
npx playwright test --headed --project=chromium  # עם חלון דפדפן גלוי
```

איך הבדיקות בנויות:

- **אין שרת.** הבדיקות מגישות את קבצי הריפו מ-origin מדומה (`http://mla.test`) באמצעות `page.route`.
- `?baseline` בכתובת הדמו מסיר את תגיות הספרייה מה-HTML (אלה שמסומנות ב-`data-mla-demo`). כך משווים "בלי ספרייה" מול "עם ספרייה".
- `snapshot()` אוסף את ה-DOM, **כל** מאפייני ה-computed style של כל אלמנט, מיקומים, גיליונות סגנון ו-globals. `diff()` חייב לחזור ריק.
- בדיקות חובה שכל שינוי צריך לעבור: `idle: loading the library changes nothing`, `all features on, then reset: page is restored exactly`, `destroy() removes the widget and undoes every change`.

כשמוסיפים יכולת או מתקנים באג, מוסיפים בדיקה ב-`test/a11y.spec.js`. אם מקרה הקצה דורש CSS מסוים באתר, מוסיפים אותו ל-`demo/index.html` או ל-fixture חדש ב-`test/fixtures/`.

## 5. הוספת יכולת חדשה – צ'קליסט

1. `DEFAULT_STATE` – מפתח חדש עם ערך ברירת מחדל (בדרך כלל `false`).
2. `TILES` – אריח חדש: `{ id, key, icon }`.
3. `ICONS` – אייקון SVG בגודל 24×24 (stroke, `currentColor`).
4. `I18N.he` ו-`I18N.en` – תווית לאריח.
5. אם היכולת היא CSS בלבד: ענף חדש ב-`buildPageCss`, עם סלקטורים שמתחילים ב-`body`.
6. אם היא דורשת JS (מאזינים, DOM): להוסיף את ההפעלה ואת הניקוי ב-`applyDomFeatures`, ולהוסיף את המפתח לתנאי `domAffecting` ב-`setState`.
7. לוודא שגם `reset()` וגם `destroy()` מבטלים את היכולת לחלוטין.
8. בדיקה ב-`test/a11y.spec.js`, ולהוסיף את האריח לרשימת `tiles` בבדיקת "all features on, then reset".
9. לעדכן את טבלת היכולות בשני קובצי ה-README.

## 6. תהליך עבודה ותרומת קוד

1. פותחים ענף מ-`main`, למשל `feature/<שם>` או `fix/<שם>`. לא עובדים ישירות על `main`.
2. מבצעים את השינוי ומוסיפים בדיקות.
3. מריצים `npm test`. כל הבדיקות בשלושת הדפדפנים חייבות לעבור.
4. מריצים את הדמו בדפדפן ובודקים ידנית: מקלדת (Tab, Enter, Escape), מסך צר (מובייל), RTL ו-LTR.
5. דוחפים ופותחים Pull Request ל-`main`, עם תיאור של מה השתנה ואיך נבדק.
6. שומרים על סנכרון בין `README.md` (אנגלית) ל-`README.he.md` (עברית).

## 7. פרסום גרסה ל-npm

החבילה מתפרסמת כ-[`@mashlom.me/a11y`](https://www.npmjs.com/package/@mashlom.me/a11y) תחת הארגון `mashlom.me` ב-npmjs.com. בעמוד החבילה ב-npm מוצג `README.md` (האנגלי), בנוסח שהיה בזמן פרסום הגרסה. שינוי ב-README יופיע ב-npm רק אחרי פרסום גרסה חדשה.

### הרשאות (פעם אחת)

- משתמש ב-npmjs.com עם אימות דו-שלבי (2FA).
- חברות בארגון `mashlom.me` עם הרשאת פרסום. בעלי הארגון מוסיפים חברים בכתובת `https://www.npmjs.com/settings/mashlom.me/members`.
- בדיקה: `npm whoami` מציג את המשתמש, ו-`npm org ls mashlom.me` מציג את החברים בארגון.

### פרסום

מריצים מ-`main` המעודכן, אחרי ש-PR מוזג:

```bash
git checkout main && git pull
npm test                          # לוודא שהכל עובר

# העלאת גרסה לפי semver. הפקודה מעדכנת את package.json ואת VERSION ב-src/mashlom-a11y.js
# (באמצעות scripts/sync-version.js), ויוצרת commit ו-git tag. עץ העבודה צריך להיות נקי
npm version patch                 # תיקון באג:              1.0.0 -> 1.0.1
npm version minor                 # יכולת חדשה, תואם לאחור:  1.0.0 -> 1.1.0
npm version major                 # שינוי שובר:             1.0.0 -> 2.0.0

npm login                         # אם צריך
npm publish                       # prepublishOnly מריץ build ובדיקות לפני ההעלאה
git push --follow-tags            # דחיפת ה-commit וה-tag
```

- **הקוד החד-פעמי (OTP) פג לפני שהבדיקות מסתיימות.** `npm publish` מריץ build ובדיקות (כדקה) לפני ההעלאה, ורק אז מבקש OTP, כך שקוד שהועבר ב-`--otp` כבר לא בתוקף. מריצים אותם קודם, ואז מפרסמים בלי להריץ שוב:
  ```bash
  npm run build && npm test
  npm publish --ignore-scripts --otp=<הקוד מאפליקציית האימות>
  ```
- `publishConfig.access: "public"` ב-package.json מבטיח שהחבילה תתפרסם כציבורית.
- נכנסים לחבילה רק `src/`, `dist/`, קובצי ה-README ו-`LICENSE` (לפי השדה `files`). אפשר לבדוק מה ייכנס עם `npm pack --dry-run`.
- אחרי הפרסום, הגרסה זמינה ב-jsDelivr תוך כמה דקות. כתובות עם `@1` מתעדכנות אוטומטית, לפעמים בהשהיה של עד 12 שעות בגלל cache. לרענון מיידי: `https://purge.jsdelivr.net/npm/@mashlom.me/a11y@1/dist/mashlom-a11y.min.js`.
- גרסה שפורסמה ב-npm לא ניתנת לשינוי. אם פורסמה גרסה שבורה, מפרסמים מיד גרסת patch מתוקנת (`npm deprecate` יכול לסמן את הגרסה השבורה).
- **שינוי שובר** = כל שינוי שמחייב אתרים קיימים לשנות קוד או CSS: שינוי שם של אפשרות, משתנה CSS, part או API, או שינוי בהתנהגות ברירת המחדל. במקרה כזה מעלים גרסת major.

</div>
