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

// Azure limits: max 50,000 chars per request body, max 100 elements per array
const MAX_CHARS_PER_REQUEST = 40000; // stay under 50k limit with margin
const MAX_CHARS_PER_ELEMENT = 10000; // single element max for safe chunking

const LANGUAGES = [
  'ja', 'es', 'fr', 'de', 'pt', 'ru', 'zh-CN', 'zh-TW', 'ko', 'ar', 'hi', 'bn', 'id', 'tr', 'vi', 'it', 'pl', 'th', 'tl', 'nl', 'sv', 'no', 'da', 'fi', 'cs', 'el', 'ro', 'hu', 'uk', 'he', 'ms', 'ta', 'te', 'ur'
];

// Map from our filename code -> Azure API language code (when they differ)
const LANG_API_MAP = {
  'tl': 'fil',      // Filipino/Tagalog: Azure uses 'fil', we store as 'tl.json'
  'zh-CN': 'zh-Hans', // Simplified Chinese
  'zh-TW': 'zh-Hant', // Traditional Chinese
};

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

/**
 * Split a long string into chunks at paragraph boundaries or line breaks,
 * keeping each chunk under MAX_CHARS_PER_ELEMENT chars.
 */
function splitIntoChunks(text, maxLen) {
  if (text.length <= maxLen) return [text];
  
  const chunks = [];
  const paragraphs = text.split(/\n\n+/);
  let current = '';

  for (const para of paragraphs) {
    const separator = current.length > 0 ? '\n\n' : '';
    if ((current + separator + para).length > maxLen) {
      if (current.length > 0) {
        chunks.push(current);
        current = para;
      } else {
        // single paragraph itself is too long - split by line
        const lines = para.split('\n');
        for (const line of lines) {
          if ((current + '\n' + line).length > maxLen) {
            if (current.length > 0) chunks.push(current);
            current = line;
          } else {
            current = current.length > 0 ? current + '\n' + line : line;
          }
        }
      }
    } else {
      current = current + separator + para;
    }
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}

/**
 * Translate a single (potentially long) string, chunking if needed.
 */
async function translateSingle(text, toLang) {
  if (text.length <= MAX_CHARS_PER_ELEMENT) {
    const results = await translateBatch([text], toLang);
    return results[0];
  }

  // Split into chunks, translate each, then rejoin
  const chunks = splitIntoChunks(text, MAX_CHARS_PER_ELEMENT);
  console.log(`    (Long string: ${text.length} chars → ${chunks.length} chunks)`);
  const translatedChunks = [];
  for (const chunk of chunks) {
    await sleep(200);
    const results = await translateBatch([chunk], toLang);
    translatedChunks.push(results[0]);
  }
  return translatedChunks.join('\n\n');
}

/**
 * Build adaptive batches: group short strings together, isolate long ones.
 */
function buildBatches(keys, enTranslations) {
  const batches = [];
  let currentBatch = [];
  let currentLength = 0;

  // Sort keys: short strings first so we get efficient early batches
  const sorted = [...keys].sort((a, b) => 
    (enTranslations[a] || '').length - (enTranslations[b] || '').length
  );

  for (const key of sorted) {
    const text = enTranslations[key] || '';
    
    if (text.length > MAX_CHARS_PER_ELEMENT) {
      // Flush current batch first
      if (currentBatch.length > 0) {
        batches.push(currentBatch);
        currentBatch = [];
        currentLength = 0;
      }
      // Add as solo batch (needs chunked translation)
      batches.push([key]);
    } else if (currentLength + text.length > MAX_CHARS_PER_REQUEST || currentBatch.length >= 10) {
      // Flush and start new batch
      if (currentBatch.length > 0) batches.push(currentBatch);
      currentBatch = [key];
      currentLength = text.length;
    } else {
      currentBatch.push(key);
      currentLength += text.length;
    }
  }
  if (currentBatch.length > 0) batches.push(currentBatch);
  return batches;
}

async function main() {
  console.log("=== STEP 1: Extracting strings ===");
  const stringsToTranslate = new Set();

  function parseStringLiteral(fileContent, i) {
    const quote = fileContent[i];
    if (quote !== "'" && quote !== '"' && quote !== '`') return null;
    let val = '';
    let curr = i + 1;
    while (curr < fileContent.length) {
      const char = fileContent[curr];
      if (char === '\\') {
        const next = fileContent[curr + 1];
        if (next === quote) {
          val += quote;
          curr += 2;
          continue;
        } else if (next === '\\') {
          val += '\\';
          curr += 2;
          continue;
        } else {
          val += '\\' + next;
          curr += 2;
          continue;
        }
      }
      if (char === quote) {
        return { value: val, nextIndex: curr + 1 };
      }
      val += char;
      curr++;
    }
    return null;
  }

  function parseOptionsArray(fileContent, startIndex) {
    const extracted = [];
    let i = startIndex;
    if (fileContent[i] !== '[') return extracted;
    i++;
    while (i < fileContent.length) {
      while (i < fileContent.length && /\s/.test(fileContent[i])) i++;
      if (fileContent[i] === ']') break;
      if (fileContent[i] === ',') {
        i++;
        continue;
      }
      if (fileContent[i] === "'" || fileContent[i] === '"' || fileContent[i] === '`') {
        const res = parseStringLiteral(fileContent, i);
        if (res) {
          extracted.push(res.value);
          i = res.nextIndex;
        } else {
          i++;
        }
      } else {
        i++;
      }
    }
    return extracted;
  }

  function extractTargetStrings(fileContent) {
    const extracted = new Set();

    // 1. Scan for t('...')
    let idx = 0;
    while ((idx = fileContent.indexOf('t(', idx)) !== -1) {
      let i = idx + 2;
      while (i < fileContent.length && /\s/.test(fileContent[i])) i++;
      if (fileContent[i] === "'" || fileContent[i] === '"' || fileContent[i] === '`') {
        const res = parseStringLiteral(fileContent, i);
        if (res) {
          extracted.add(res.value);
        }
      }
      idx += 2;
    }

    // 2. Scan for properties
    const properties = ['title', 'subtitle', 'question', 'content'];
    for (const prop of properties) {
      let pIdx = 0;
      while ((pIdx = fileContent.indexOf(prop, pIdx)) !== -1) {
        const before = fileContent.slice(Math.max(0, pIdx - 1), pIdx);
        if (before && /[a-zA-Z0-9_$]/.test(before)) {
          pIdx += prop.length;
          continue;
        }
        let i = pIdx + prop.length;
        while (i < fileContent.length && /\s/.test(fileContent[i])) i++;
        if (fileContent[i] !== ':') {
          pIdx += prop.length;
          continue;
        }
        i++;
        while (i < fileContent.length && /\s/.test(fileContent[i])) i++;
        if (fileContent[i] === "'" || fileContent[i] === '"' || fileContent[i] === '`') {
          const res = parseStringLiteral(fileContent, i);
          if (res) {
            extracted.add(res.value);
          }
        }
        pIdx += prop.length;
      }
    }

    // 3. Scan for options: [ ... ]
    let oIdx = 0;
    while ((oIdx = fileContent.indexOf('options', oIdx)) !== -1) {
      const before = fileContent.slice(Math.max(0, oIdx - 1), oIdx);
      if (before && /[a-zA-Z0-9_$]/.test(before)) {
        oIdx += 7;
        continue;
      }
      let i = oIdx + 7;
      while (i < fileContent.length && /\s/.test(fileContent[i])) i++;
      if (fileContent[i] !== ':') {
        oIdx += 7;
        continue;
      }
      i++;
      while (i < fileContent.length && /\s/.test(fileContent[i])) i++;
      if (fileContent[i] === '[') {
        const opts = parseOptionsArray(fileContent, i);
        opts.forEach(opt => extracted.add(opt));
      }
      oIdx += 7;
    }

    return extracted;
  }

  function getFilesRecursively(dir, fileList = []) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
      const filePath = path.join(dir, file);
      if (fs.statSync(filePath).isDirectory()) {
        getFilesRecursively(filePath, fileList);
      } else if (file.endsWith('.ts') || file.endsWith('.tsx')) {
        fileList.push(filePath);
      }
    }
    return fileList;
  }

  const appDir = path.join(__dirname, '..', 'src', 'app');
  const allFiles = getFilesRecursively(appDir);
  console.log(`Scanning ${allFiles.length} source files recursively in src/app...`);

  for (const file of allFiles) {
    const fileContent = fs.readFileSync(file, 'utf8');
    if (path.basename(file).startsWith('manager-module')) {
      const backtickIdx = fileContent.indexOf('`');
      if (backtickIdx !== -1) {
        const res = parseStringLiteral(fileContent, backtickIdx);
        if (res) {
          stringsToTranslate.add(res.value.trim());
        }
      }
    } else {
      const targetStrings = extractTargetStrings(fileContent);
      targetStrings.forEach(str => {
        const trimmed = str.trim();
        if (trimmed.length > 0 && !trimmed.startsWith('txt_') && !trimmed.includes('${')) {
          stringsToTranslate.add(trimmed);
        }
      });
    }
  }

  console.log(`Extracted ${stringsToTranslate.size} unique strings from source files.`);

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

    // Resolve the Azure API language code (may differ from our filename code)
    const apiLang = LANG_API_MAP[lang] || lang;

    console.log(`[${lang.toUpperCase()}] Found ${missingKeys.length} missing keys. Translating (API code: ${apiLang})...`);

    // Build adaptive batches based on string lengths
    const batches = buildBatches(missingKeys, enTranslations);
    let translatedCount = 0;
    let langInvalid = false;

    for (let b = 0; b < batches.length; b++) {
      if (langInvalid) break; // Skip remaining batches if language is unsupported

      const batchKeys = batches[b];
      const isSingleLong = batchKeys.length === 1 && (enTranslations[batchKeys[0]] || '').length > MAX_CHARS_PER_ELEMENT;

      let attempts = 0;
      let success = false;

      while (attempts < 3 && !success) {
        try {
          if (isSingleLong) {
            // Use chunk-based translation for very long strings
            const translated = await translateSingle(enTranslations[batchKeys[0]], apiLang);
            langTranslations[batchKeys[0]] = translated;
          } else {
            // Normal batch translation
            const batchTexts = batchKeys.map(key => enTranslations[key]);
            const translatedTexts = await translateBatch(batchTexts, apiLang);
            batchKeys.forEach((key, idx) => {
              langTranslations[key] = translatedTexts[idx];
            });
          }
          success = true;
        } catch (err) {
          // If language code is outright invalid, abort this language immediately
          if (err.message.includes('400036') || err.message.includes('not valid')) {
            console.error(`[${lang.toUpperCase()}] Language code '${apiLang}' is not supported by Azure. Skipping entirely.`);
            langInvalid = true;
            break;
          }
          attempts++;
          console.error(`  Error on batch ${b + 1}/${batches.length} in ${lang} (attempt ${attempts}):`, err.message);
          await sleep(2000 * attempts); // Exponential backoff
        }
      }

      if (langInvalid) break;

      if (success) {
        translatedCount += batchKeys.length;
        // Save incrementally every 5 batches to avoid losing work
        if (b % 5 === 0 || b === batches.length - 1) {
          fs.writeFileSync(langPath, JSON.stringify(langTranslations, null, 2), 'utf8');
          console.log(`[${lang.toUpperCase()}] Progress: ${translatedCount}/${missingKeys.length} keys done (batch ${b + 1}/${batches.length}).`);
        }
        await sleep(150); // Respectful sleep between requests
      } else {
        console.error(`[${lang.toUpperCase()}] Failed batch ${b + 1}. Saving progress and moving on...`);
        fs.writeFileSync(langPath, JSON.stringify(langTranslations, null, 2), 'utf8');
        // Continue to next batch instead of aborting the whole language
      }
    }

    // Final save
    fs.writeFileSync(langPath, JSON.stringify(langTranslations, null, 2), 'utf8');
    console.log(`[${lang.toUpperCase()}] Done. Translated ${translatedCount}/${missingKeys.length} keys.`);
  }

  console.log("\nAll translations successfully synchronized!");
}

main().catch(err => {
  console.error("Fatal error in offline translation compiler:", err);
  process.exit(1);
});
