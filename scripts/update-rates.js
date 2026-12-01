
// Fetches the latest weekly Freddie Mac mortgage rates (published on FRED)
// and writes them to rates.json. Run weekly by .github/workflows/update-rates.yml.
//
// No API key is needed: it reads FRED's public CSV download. If that fails and a
// FRED_API_KEY secret exists, it falls back to the FRED API.
const fs = require("fs");
const path = require("path");

const CSV_BASE = process.env.FRED_CSV_BASE || "https://fred.stlouisfed.org";
const API_BASE = process.env.FRED_API_BASE || "https://api.stlouisfed.org/fred";
const KEY = process.env.FRED_API_KEY || "";
const OUT = process.env.RATES_OUT || path.join(__dirname, "..", "rates.json");

function check(id, value, date) {
  if (!(value > 0.5 && value < 20)) throw new Error(`Implausible ${id} value: ${value}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`Bad date for ${id}: ${date}`);
  return { value, date };
}

async function fromCsv(id) {
  const res = await fetch(`${CSV_BASE}/graph/fredgraph.csv?id=${id}`);
  if (!res.ok) throw new Error(`FRED CSV ${id} failed: ${res.status}`);
  const rows = (await res.text()).trim().split(/\r?\n/).slice(1); // skip header
  for (let i = rows.length - 1; i >= 0; i--) {
    const [date, raw] = rows[i].split(",");
    const value = parseFloat(raw);
    if (date && !Number.isNaN(value)) return check(id, value, date.trim());
  }
  throw new Error(`No usable row in CSV for ${id}`);
}

async function fromApi(id) {
  const url = `${API_BASE}/series/observations?series_id=${id}&api_key=${encodeURIComponent(KEY)}&file_type=json&sort_order=desc&limit=5`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`FRED API ${id} failed: ${res.status}`);
  const data = await res.json();
  const obs = (data.observations || []).find((o) => !Number.isNaN(parseFloat(o.value)));
  if (!obs) throw new Error(`No usable observation for ${id}`);
  return check(id, parseFloat(obs.value), obs.date);
}

async function latest(id) {
  try {
    return await fromCsv(id);
  } catch (e) {
    if (!KEY) throw e;
    console.warn(`${e.message}; trying the API instead`);
    return await fromApi(id);
  }
}

(async () => {
  const [r30, r15] = await Promise.all([latest("MORTGAGE30US"), latest("MORTGAGE15US")]);
  const out = {
    rate30: r30.value,
    rate15: r15.value,
    asOfDate: r30.date,
    source: "Freddie Mac Primary Mortgage Market Survey via FRED (MORTGAGE30US, MORTGAGE15US)",
  };
  const next = JSON.stringify(out, null, 2) + "\n";
  let prev = "";
  try { prev = fs.readFileSync(OUT, "utf8"); } catch (e) {}
  if (prev !== next) fs.writeFileSync(OUT, next);
  console.log(prev === next ? "No change" : "Updated", out);
})().catch((e) => { console.error(e.message); process.exit(1); });
