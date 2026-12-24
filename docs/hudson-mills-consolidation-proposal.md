# Hudson and Mills: staged consolidation proposal (NOT approved for deployment)

Review only. Source base: 5a8be81069ac4e90e99d0bcf5a525f390f2bbcca (includes the unrelated Ethete/Fort Washakie spacing and schema correction following the initial 7fe680c6 baseline). The current Hudson and Mills source, self-canonical pages, sitemap membership, legacy aliases, robots rules and redirect configurations are unchanged. Do not merge this branch or manually dispatch its deployment workflow without Tyler's approval.

## Why consider this

Search Console report dated December 20: Hudson and Mills crawled but not indexed (last reported crawls July 2 and July 1). September 23–December 22 performance report: 38 clicks and 1.48K impressions for the domain, with no Hudson/Mills page rows, no Hudson/Mills strings in 99 visible query rows, and neither town in the reported links table. This is sparse data, not proof of no demand. Both current pages return HTTP 200 and self-canonicalize; the hub links them. Their copy overlaps substantially and neither provides unique job pictures. That does not establish a Google penalty. Stronger adjoining pages are a reasonable low-risk consolidation candidate; there is no need to invent town-specific work.

## Reviewable copy and link changes

- Riverton coverage section adds **Junk removal in Hudson, WY**. "Hudson is close to Riverton, so we can usually schedule your job alongside other Fremont County work. Tell us if you need a garage or outbuilding cleared, furniture or appliances hauled away, or exterior debris removed. Include the address and photos if available."
- Casper coverage section adds **Junk removal in Mills, WY**. "Mills jobs are usually scheduled alongside other Casper-area work. Tell us if you need a rental or estate cleanout, bulky items hauled away, or a shed or deck removed. Include the address and photos if available."
- Each section has a town-specific quote CTA linking to /quote/ (blank editable location field, existing UTM handling) and existing-style SMS links with accurate town prefill. Existing embedded city forms keep their original default city and add a reminder to enter the actual town/address. No form handling, contact number, analytics, photo claims or other location copy changed.
- The location hub retains Hudson and Mills under their respective counties, now linking to /junk-removal-riverton/#hudson and /junk-removal-casper/#mills. Nearby cross-links and unused/future CMS location data match. Destination Service schema explicitly includes the relevant town, under the same Riverton-based business identity. No branch office or private street address.
- Both destination city pages retain original H1 and city focus, and the hero copy mentions the nearby town. No new sections outside existing coverage block.

## Proposed cutover map (NOT implemented)

| Requested path | Desired HTTP status | Location path |
|---|---:|---|
| /locations/hudson/ | 301 | /junk-removal-riverton/ |
| /locations/hudson | 301 | /junk-removal-riverton/ |
| /locations/hudson.html | 301 | /junk-removal-riverton/ |
| /locations/mills/ | 301 | /junk-removal-casper/ |
| /locations/mills | 301 | /junk-removal-casper/ |
| /locations/mills.html | 301 | /junk-removal-casper/ |

On approved cutover, retain the query string verbatim (including UTM and service parameters), and do not add a fragment to the Location header, so browsers can inherit the original #quote, #faq, #service-area or #common-jobs fragment. Each anchor exists on the corresponding destination; the new explicit internal links use #hudson/#mills. Legacy links with #quote land at the embedded form (editable location; if necessary the visitor changes the default town). Town-specific CTA provides separate quote and accurate prefilled SMS route.

Example: GET /locations/hudson/?utm_source=directory&service=property-cleanout should return 301 Location: /junk-removal-riverton/?utm_source=directory&service=property-cleanout, in one hop. Do not simulate 301 through JavaScript.

GitHub Pages is currently a Next static export. The main-only push workflow deploys GitHub Pages; it does not implement arbitrary path-level HTTP status rules. The repository generates Netlify-style _redirects and Vercel configuration, but their presence does not configure GitHub Pages. Current legacy .html aliases return HTTP 200 with noindex, canonical, instant meta refresh and a JavaScript location.replace preserving search/hash; the no-JavaScript meta fallback does not preserve dynamic query/hash. Existing .html aliases and canonical town paths returned 200 in direct GET tests. A true HTTP 301 requires a hosting layer or edge/reverse proxy actually capable of emitting the intended status and Location. No DNS/hosting/redirect edits are authorized. Do not describe a meta refresh as a server redirect, or confuse a provider's default permanent 308 with the specified 301.

## Approval gate and rollback

1. Review this branch diff and local preview. Decide whether to consolidate, retain the pages, or collect more demand evidence. Do not submit indexing requests for retired routes yet.
2. Only after explicit approval and confirmed redirect capability, stage true 301 in a host/proxy configuration. Verify direct HTTP status, query preservation, one hop, canonical destination and #quote navigation; avoid a change that would disrupt mail, analytics, or all of the domain.
3. At the same approved cutover remove Hudson/Mills entries from the source sitemap and exported sitemap, but retain city coverage text and accurate offers on the destinations. Submit the updated sitemap and inspect destinations in Search Console. Keep legacy routes accessible until their actual redirect is confirmed; never combine removal with a 404.
4. Record the pre-cutover commit, config and sitemap. Rollback means revert the cutover commit/config and restore original pages, links and sitemap, verify server returns 200 plus self-canonical pages, and re-submit if required. Cached 301s can linger; ensure a short controlled validation window, do not create redirect chains, and monitor Search Console for 2–4 weeks rather than claiming immediate ranking lift.

No production change has been made by this proposal. The branch must not be deployed merely because the build passes.
