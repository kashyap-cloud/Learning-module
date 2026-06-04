const fs = require('fs');
const path = require('path');

// Try loading local .env.local file if it exists to make developer experience seamless
try {
  const envPath = path.join(__dirname, '..', '.env.local');
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split('\n');
    for (const line of lines) {
      const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
      if (match) {
        const key = match[1];
        let value = match[2] || '';
        if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
        if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1);
        process.env[key] = value.trim();
      }
    }
  }
} catch (e) {}

const AZURE_KEY = process.env.AZURE_TRANSLATOR_KEY;
const AZURE_REGION = process.env.AZURE_TRANSLATOR_REGION || "eastus";

if (!AZURE_KEY) {
  console.error("❌ Error: AZURE_TRANSLATOR_KEY environment variable is missing.");
  process.exit(1);
}
const ENDPOINT = "https://api.cognitive.microsofttranslator.com/translate?api-version=3.0";

const LANGUAGES = [
  'ja', 'es', 'fr', 'de', 'pt', 'ru', 'zh-CN', 'zh-TW', 'ko', 'ar', 'hi', 'bn', 'id', 'tr', 'vi', 'it', 'pl', 'th', 'tl', 'nl', 'sv', 'no', 'da', 'fi', 'cs', 'el', 'ro', 'hu', 'uk', 'he', 'ms', 'ta', 'te', 'ur'
];

const APP_PATH = path.join(__dirname, '..', 'src', 'app', 'App.tsx');
const I18N_DIR = path.join(__dirname, '..', 'src', 'app', 'modules', 'learning-module', 'i18n');

function getHash(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return 'txt_' + Math.abs(hash).toString(36);
}

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function translateBatch(texts, toLang) {
  const url = `${ENDPOINT}&from=en&to=${toLang}`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": AZURE_KEY,
      "Ocp-Apim-Subscription-Region": AZURE_REGION,
      "Content-Type": "application/json; charset=UTF-8",
    },
    body: JSON.stringify(texts.map(text => ({ text }))),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Azure API error: status ${response.status} - ${errorText}`);
  }

  const data = await response.json();
  return data.map(item => item.translations[0].text);
}

async function main() {
  console.log("=== STEP 1: Extracting strings from App.tsx ===");
  if (!fs.existsSync(APP_PATH)) {
    console.error("App.tsx not found in:", APP_PATH);
    process.exit(1);
  }

  const appContent = fs.readFileSync(APP_PATH, 'utf8');
  const stringsToTranslate = new Set();

  // 1. Extract title fields
  const titleRegex = /title:\s*(['"`])([\s\S]*?)\1/g;
  let match;
  while ((match = titleRegex.exec(appContent)) !== null) {
    const val = match[2].trim();
    if (val.length > 0 && !val.includes('$')) stringsToTranslate.add(val);
  }

  // 2. Extract subtitle fields
  const subtitleRegex = /subtitle:\s*(['"`])([\s\S]*?)\1/g;
  while ((match = subtitleRegex.exec(appContent)) !== null) {
    const val = match[2].trim();
    if (val.length > 0) stringsToTranslate.add(val);
  }

  // 3. Extract content fields (enclosed in content: `...`)
  const contentRegex = /content:\s*`([\s\S]*?)`/g;
  while ((match = contentRegex.exec(appContent)) !== null) {
    const val = match[1].trim();
    if (val.length > 0) stringsToTranslate.add(val);
  }

  // 4. Extract question fields
  const questionRegex = /question:\s*(['"`])([\s\S]*?)\1/g;
  while ((match = questionRegex.exec(appContent)) !== null) {
    const val = match[2].trim();
    if (val.length > 0) stringsToTranslate.add(val);
  }

  // 5. Extract options array strings
  const optionsRegex = /options:\s*\[([\s\S]*?)\]/g;
  while ((match = optionsRegex.exec(appContent)) !== null) {
    const optionsContent = match[1];
    const optionStringRegex = /(['"`])([\s\S]*?)\1/g;
    let optMatch;
    while ((optMatch = optionStringRegex.exec(optionsContent)) !== null) {
      const val = optMatch[2].trim();
      if (val.length > 0) stringsToTranslate.add(val);
    }
  }

  console.log(`Extracted ${stringsToTranslate.size} unique strings from App.tsx.`);

  console.log("\n=== STEP 2: Merging into en.json ===");
  const enPath = path.join(I18N_DIR, 'en.json');
  let enTranslations = {};
  if (fs.existsSync(enPath)) {
    enTranslations = JSON.parse(fs.readFileSync(enPath, 'utf8'));
  }

  // Build a reverse map of current English values
  const existingValues = new Map();
  Object.entries(enTranslations).forEach(([key, value]) => {
    existingValues.set(value.toLowerCase().trim(), key);
  });

  let addedCount = 0;
  stringsToTranslate.forEach(str => {
    const lookupVal = str.toLowerCase().trim();
    if (!existingValues.has(lookupVal)) {
      const newKey = getHash(str);
      enTranslations[newKey] = str;
      existingValues.set(lookupVal, newKey);
      addedCount++;
    }
  });

  fs.writeFileSync(enPath, JSON.stringify(enTranslations, null, 2), 'utf8');
  console.log(`Saved en.json. Added ${addedCount} new strings. Total strings: ${Object.keys(enTranslations).length}.`);

  console.log("\n=== STEP 3: Translating missing strings ===");
  const enKeys = Object.keys(enTranslations);

  for (const lang of LANGUAGES) {
    const langPath = path.join(I18N_DIR, `${lang}.json`);
    let langTranslations = {};

    if (fs.existsSync(langPath)) {
      try {
        langTranslations = JSON.parse(fs.readFileSync(langPath, 'utf8'));
      } catch (err) {
        console.warn(`Warning: failed to parse existing ${lang}.json. Recreating...`);
      }
    }

    const missingKeys = enKeys.filter(key => !langTranslations[key]);
    if (missingKeys.length === 0) {
      console.log(`[${lang.toUpperCase()}] Already fully translated. Skipping.`);
      continue;
    }

    console.log(`[${lang.toUpperCase()}] Found ${missingKeys.length} missing keys. Translating...`);

    const batchSize = 10; // Smaller batch size for safety with large markdown strings
    for (let i = 0; i < missingKeys.length; i += batchSize) {
      const batchKeys = missingKeys.slice(i, i + batchSize);
      const batchOriginalTexts = batchKeys.map(key => enTranslations[key]);

      let attempts = 0;
      let success = false;
      let translatedTexts = [];

      while (attempts < 3 && !success) {
        try {
          translatedTexts = await translateBatch(batchOriginalTexts, lang);
          success = true;
        } catch (err) {
          attempts++;
          console.error(`Error translating batch in ${lang} (attempt ${attempts}):`, err.message);
          await sleep(3000); // Backoff wait
        }
      }

      if (success) {
        batchKeys.forEach((key, idx) => {
          langTranslations[key] = translatedTexts[idx];
        });
        fs.writeFileSync(langPath, JSON.stringify(langTranslations, null, 2), 'utf8');
        console.log(`[${lang.toUpperCase()}] Progress: Translated ${i + batchKeys.length}/${missingKeys.length} keys.`);
        await sleep(300); // Respectful sleep between requests
      } else {
        console.error(`[${lang.toUpperCase()}] Failed to translate batch. Aborting translation for this language.`);
        break;
      }
    }
  }

  console.log("\nAll translations successfully synchronized!");
}

main().catch(err => {
  console.error("Fatal error in offline translation compiler:", err);
  process.exit(1);
});
