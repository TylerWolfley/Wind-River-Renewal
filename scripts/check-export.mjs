// Fail fast on export regressions before deployment. No network requests.
import fs from "node:fs";
import path from "node:path";
import { pages, legacyRedirects } from "../src/content/generated-pages.js";

const root = path.resolve(process.argv[2] || "out");
const preview = process.env.WRR_PRIVATE_PREVIEW === "1";
const site = "https://windriverrenewal.com";
const failures = [];
let assertions = 0;
const check = (ok, message) => { assertions++; if (!ok) failures.push(message); };
const file = pathname => {
  const p = path.join(root, decodeURIComponent(pathname));
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) return path.join(p, "index.html");
  return p;
};
const read = pathname => fs.readFileSync(file(pathname), "utf8");
const corpus = new Map();
for (const page of pages) {
  const pathname = page.publicPath;
  check(fs.existsSync(file(pathname)), `Missing page: ${pathname}`);
  if (!fs.existsSync(file(pathname))) continue;
  const source = read(pathname);
  // The static body is before Next's hydration instructions, which contain escaped copies.
  const body = source.split('<div class="legacy-page">')[1]?.split('</div><script')[0] || "";
  corpus.set(pathname, body);
  if (page.redirectTo) continue;
  check((body.match(/<h1(?:\s|>)/g) || []).length === 1, `${pathname}: must have one H1`);
  check(source.includes(`rel="canonical" href="${page.canonical}"`), `${pathname}: canonical changed`);
  const robots = source.match(/<meta name="robots" content="([^"]+)"/)?.[1] || "";
  check(preview ? robots.includes("noindex") : pathname === "/thanks/" || !robots.includes("noindex"), `${pathname}: wrong indexing mode`);
  check(preview ? source.includes('data-preview="true"') : !source.includes('data-preview="true"'), `${pathname}: wrong preview mode`);
  const ids = [...body.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  check(new Set(ids).size === ids.length, `${pathname}: duplicate IDs`);
  const bodyText = body.replace(/<[^>]+>/g, " ");
  check(!/\$150|Venmo|Cash App|bundled hauling|minimum charge|minimum price/i.test(bodyText), `${pathname}: outdated pricing/payment language`);
  for (const form of body.matchAll(/<form\b[^>]*>/g)) {
    const actual = form[0].match(/\baction="([^"]+)"/)?.[1];
    check(actual === (preview ? "#preview-only" : "https://formspree.io/f/mqadaqdp"), `${pathname}: unsafe or invalid form endpoint`);
  }
  for (const m of source.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); check(true, ""); } catch { check(false, `${pathname}: invalid JSON-LD`); }
  }
}
for (const [pathname, body] of corpus) {
  for (const m of body.matchAll(/<(?:a|img|source)\b[^>]*>/g)) {
    const tag = m[0];
    const targets = [...tag.matchAll(/\b(?:href|src)="([^"]+)"/g)].map(t => t[1]);
    for (const srcset of tag.matchAll(/\bsrcset="([^"]+)"/g)) targets.push(...srcset[1].split(",").map(s => s.trim().split(/\s+/)[0]));
    for (const target of targets) {
      if (/^(?:tel|sms):/.test(target)) { check(target.split("?")[0].endsWith("+13073494694"), `${pathname}: incorrect phone action`); continue; }
      if (/^(?:mailto|data):/.test(target)) continue;
      const url = new URL(target.replaceAll("&amp;", "&"), site + pathname);
      if (url.origin !== site) continue;
      check(fs.existsSync(file(url.pathname)), `${pathname}: missing target ${target}`);
      if (url.hash && corpus.has(url.pathname)) {
        check(corpus.get(url.pathname).includes(`id="${decodeURIComponent(url.hash.slice(1))}"`), `${pathname}: missing anchor ${target}`);
      }
    }
  }
}
for (const [from,to] of Object.entries(legacyRedirects)) {
  check(fs.existsSync(file(to)), `Broken redirect: ${from} → ${to}`);
  check(fs.existsSync(file(from)), `Missing legacy entry: ${from}`);
  // Real legacy .html aliases have an instant fallback even if JavaScript is disabled.
  if (from.endsWith(".html") && !from.endsWith("/index.html") && fs.existsSync(file(from))) {
    const alias = read(from);
    check(alias.includes(`content="0;url=${to}"`), `Missing instant redirect: ${from}`);
    check((alias.includes(`href="${site}${to}"`) || (to === "/" && alias.includes(`href="${site}"`))), `Missing canonical on alias: ${from}`);
  }
}
const serviceBody = corpus.get("/services/") || "";
for (const id of ["junk-removal","property-cleanout","rental-turnover","exterior-cleanup","light-demolition","vehicle-removal"]) {
  check(serviceBody.includes(`href="/quote/?service=${id}"`), `Missing direct quote link: ${id}`);
}
for (const page of pages.filter(p=>p.includeInSitemap)) {
  const body = corpus.get(page.publicPath) || "";
  check(page.description?.trim(), `Missing meta description: ${page.publicPath}`);
  check(page.openGraph?.url === page.canonical, `Open Graph canonical mismatch: ${page.publicPath}`);
  check(body.includes('href="/quote/"') || body.includes('href="/quote/?service='), `No quote route: ${page.publicPath}`);
}
const robots = read("/robots.txt");
check(preview ? robots.includes("Disallow: /") : robots.includes(`Sitemap: ${site}/sitemap.xml`), "Wrong robots configuration");
const sitemap = read("/sitemap.xml");
for (const p of pages.filter(p=>p.includeInSitemap)) check(sitemap.includes(p.canonical), `Sitemap missing ${p.publicPath}`);
for(const f of ["/assets/favicon-96.png","/wrr-favicon.ico","/googlee5f37954b812ad70.html"]) check(fs.existsSync(file(f)), `Missing existing asset ${f}`);

// Keep one service-area business identity; city pages describe service, not branch offices.
const businessId = site + "/#business";
const cityPages = pages.filter(p => p.publicPath.startsWith("/junk-removal-") || (p.publicPath.startsWith("/locations/") && p.publicPath !== "/locations/" && !p.redirectTo));
check(cityPages.length === 12, "Unexpected service-area page count");
for (const page of cityPages) {
  const pathname = page.publicPath;
  if (!fs.existsSync(file(pathname))) continue;
  const schemas = [...read(pathname).matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
  const business = schemas.find(s => s["@type"] === "HomeAndConstructionBusiness");
  const service = schemas.find(s => s["@type"] === "Service");
  check(business?.["@id"] === businessId && business?.address?.addressLocality === "Riverton", `${pathname}: inconsistent business identity`);
  check(!business?.address?.streetAddress && !business?.address?.postalCode, `${pathname}: private service-area address exposed`);
  check(service?.provider?.["@id"] === businessId && service?.["@id"] === page.canonical + "#service" && service?.url === page.canonical && service?.areaServed?.some(a => a["@type"] === "City"), `${pathname}: inconsistent city service identity`);
  check(business?.openingHoursSpecification?.length === 1 && business.openingHoursSpecification[0].opens === "07:00" && business.openingHoursSpecification[0].closes === "20:00" && business.openingHoursSpecification[0].dayOfWeek.length === 7, `${pathname}: incorrect business hours`);
}
const riverton = corpus.get("/junk-removal-riverton/") || "";
const casper = corpus.get("/junk-removal-casper/") || "";
check(riverton.includes("Garage cleanout · Riverton, WY") && riverton.includes("property-turnover-riverton-wyoming-960.jpg") && riverton.includes('href="/services/#property-cleanouts"'), "Missing authentic Riverton evidence or service link");
check(casper.includes("Garage cleanout in Riverton, WY · Example of our work") && casper.includes("We travel from Riverton") && casper.includes('href="/services/#light-demolition"'), "Casper coverage or photo provenance changed");

// A single useful haul-away page, with working internal routes and service-area identity.
const constructionPath = "/construction-debris-removal/";
const construction = pages.find(p => p.publicPath === constructionPath);
const constructionBody = corpus.get(constructionPath) || "";
check(construction?.includeInSitemap && construction.canonical === site + constructionPath, "Construction debris page must be indexable and canonical");
check(construction?.jsonLd?.map(JSON.parse).some(s => s["@type"] === "Service" && s.provider?.["@id"] === businessId && s.url === site + constructionPath), "Construction debris service schema must use the existing business identity");
check(constructionBody.includes('href="sms:+13073494694') && (constructionBody.match(/href="\/quote\/\?service=construction-debris&amp;quote_from=construction-debris-removal"/g) || []).length === 2, "Construction debris photo and quote actions missing");
const quoteBody = corpus.get("/quote/") || "";
check(quoteBody.includes("<option>Construction debris removal</option>") && quoteBody.includes('id="q-construction-help"'), "Construction quote form intent and contextual prompt missing");
for (const route of ["/services/", "/junk-removal-riverton/", "/junk-removal-lander/"]) {
  check((corpus.get(route) || "").includes('href="/construction-debris-removal/"'), `${route}: no link to construction debris removal`);
}
check(serviceBody.includes('id="exterior-cleanup"') && serviceBody.includes("Yard debris removal &amp; exterior cleanup") && serviceBody.includes("debris-removal-riverton-wy-foreclosure-before-after"), "Yard debris section must retain existing anchor and authentic Riverton photo");

console.log(`${pages.length} routes, ${assertions} checks, ${failures.length} failures (${preview ? "private preview" : "production"}).`);
if(failures.length){ console.error(failures.join("\n")); process.exit(1); }
