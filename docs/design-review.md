# Wind River Renewal design refresh
The review is a private static export. Production uses the existing Next.js/GitHub Pages deployment workflow, with the existing URLs, redirects, Google verification, and canonical metadata.

## Source at a glance
- Edit the six primary HTML page bodies and the existing local service pages; the inventory script converts them to shared Next static routes.
- Header, footer, sticky mobile contact bar, and quote form live in `src/content/brand-*.html` and `src/content/quote-form.html`.
- Shared style and behavior live in `assets/style.css`, `assets/script.js`, and `assets/gallery.js`. The inventory script synchronizes them to `public/assets`.
- Brand source uses the original blue color and existing circular website logo, a system font stack, real project imagery, and the existing full circular search favicon.
- The normal build preserves the actual Formspree endpoint and GA events. A private preview replaces the form action, disables Google analytics, and sets noindex/disallow. In addition, the form JS will not make external requests from non-production hosts.

## Checks
```sh
npm ci
npm run inventory
npm run build
npm run check:export
```

Private preview:
```sh
WRR_PRIVATE_PREVIEW=1 npm run build
WRR_PRIVATE_PREVIEW=1 npm run check:export
```

For PowerShell set `$env:WRR_PRIVATE_PREVIEW = "1"` for the preview commands and remove it before building for production. Never run a real quote submission during a test. The quote validation, mobile menu, and gallery filters and image dialog were manually checked with fake data on a private preview. All 19 substantive routes were checked at 320, 390, 768, 1024, and 1440 CSS pixel widths; none had horizontal overflow. The production and private builds passed the export checks. Actual delivery to the production Formspree inbox was not tested or changed.

The original production revision and its backup branch remain untouched. Publish only after owner approval.

## Evidence in version 6
- The featured Shoshoni project's rounded debris volume and four-vehicle total are supported by the public Wind River Renewal Google Business Profile update on December 22, 2026, also consistent with the documented closeout. The site states approximately 75 cubic yards and does not publish the customer's address, pricing, or private records.
- The two brief attributed quotations are exact excerpts of public Google reviews by Natasha Hatfield Peck and Tom Throop, checked December 22, 2026. The displayed Google rating (5.0 from 22 reviews) is explicitly dated December 2026. Link to the live Google listing instead of presenting this snapshot as permanently current. Recheck the rating, review count, and excerpts if maintaining the site later. No self-serving review structured data was added.
- All six service details use the same alternating photo/text structure. The vehicle image is an existing photo from the Shoshoni project, cropped in CSS to focus on the vehicle; the original remains in the gallery.

## Conversion, search visibility and release checks (version 8)
- The six service-specific quote links preselect the service and display it on the form. The option remains editable. Property-manager work order drafts and the gallery SMS inquiry path remain in place.
- Existing Google Analytics ID, configuration, original production Formspree endpoint, site ownership verification, favicon, 21 routes and 23 legacy aliases remain in place. New email-intent and service-category event labels are for the existing GA implementation only; neither contact fields nor free-text job details are sent in lead event payloads. Do not equate a click to a completed inquiry.
- The initial home photo stays eager; offscreen carousel photos use native lazy loading with existing srcsets and dimensions. Service descriptions and the service catalog match actual services. No claim of Google ranking gain or Core Web Vitals improvement is made without baseline data.
- Build check now validates the old URL entries, instant alias redirects, canonical destinations, page metadata and six quote routes. Inquiry tests use a mocked network: accepted success, duplicate-click protection, invalid contact, preview/other-host guard, unknown service, 429, server error, ambiguous response, timeout and invalid JSON. No customer message or live form submission is sent by tests.
- Before publishing: confirm production main and the pre-redesign backup, preserve all current URLs (including old aliases), build without private preview flag, verify actual host after deployment. Check Search Console indexing and site traffic from the existing account if available, and verify one clearly labeled live inbox test only with owner authorization. Track actual leads and booked work, not raw clicks. Roll back to the saved production commit if the real lead intake fails. No live deploy approved yet.
