# Contact form tracking plan

Status: built (both repos). Written 22 December 2026; edge cases added after review. In the build, every link to the contact page counts as a contact button, with its text in cta_label.

## Goal

Know how many people reach the contact page, how many start and finish the form, where they drop off, what goes wrong, and which pages, buttons and channels bring enquiries.

## What exists today

| Piece | What it records |
|---|---|
| CMS Enquiries | Every enquiry: name, company, email, mobile, message, and the page it was sent from |
| NCX dashboard | A lead for every enquiry (`createNcxLead`), with its status stored on the enquiry |
| Team email | Amazon SES email to the team for every enquiry, with reply-to set to the visitor |
| Google Analytics 4 (`G-T98LWQSPTG`) | Page views and enhanced measurement, only for visitors who accept cookies |
| Cloudflare Web Analytics | Cookie-free visit counts for everyone |

What is missing: where each lead came from, and what happens inside the form.

## The plan in three layers

### Layer 1: every enquiry records where it came from (CMS)

New fields on each enquiry, filled by the website when the form is sent:

| Field | Example | How it is captured |
|---|---|---|
| Landing page | `/integrations/docpulse` | The first page of the visit, kept in the browser's session storage |
| Referring site | `google.com` | `document.referrer` on the landing page, domain only |
| UTM source | `linkedin` | `utm_source` on the landing page URL |
| UTM medium | `paid` | `utm_medium` |
| UTM campaign | `dec-launch` | `utm_campaign` |
| Device | `mobile`, `tablet` or `desktop` | Screen width when the form is sent, on the site's Tailwind breakpoints: mobile under 768px, tablet 768px to 1023px, desktop 1024px and up |

- Shown in the enquiry's sidebar in the CMS, and sent with the NCX lead so sales sees the source.
- Covers every lead, including visitors who decline cookies: it travels with the form the visitor chose to send, and the Privacy Policy already covers "the website that referred you".
- Session storage only lasts for the visit, so nothing is kept between visits.

When the stored source is written, so moving around the site never overwrites it:

1. A page URL with any `utm_` tag, arriving from another site or with no referrer: a new campaign entry. Replace the stored landing page, referrer and UTMs with this page's.
2. No `utm_` tag and nothing stored yet: the first page of the visit. Store the landing page, and the referrer only when it is another site.
3. Anything else, including going to `/contact`, and an internal link that carries `utm_` tags: leave what is stored alone.

The own-domain check runs in every rule: our own domain is never stored as the referrer, and a referrer from our own domain never starts a new campaign entry. A visit with no outside referrer and no UTMs is recorded as direct.

The rules run once per full page load, not on in-site navigation. The site moves between pages without reloading, and the browser then keeps reporting the original referrer, so a UTM-tagged internal link would otherwise look like a fresh visit from that outside site.

### Layer 2: the form funnel in Google Analytics (visitors who accept cookies)

| Event | Fires when | Parameters |
|---|---|---|
| `cta_click` | A "Book a demo" or contact button is clicked anywhere on the site | `cta_location` (page path), `cta_label` (button text) |
| `form_start` | First focus on any form field | `form_id` (`contact`) |
| `form_submit_attempt` | The submit button is clicked | `form_id` |
| `generate_lead` | The enquiry is sent successfully (the conversion) | `form_id`, `seconds_to_complete` |
| `form_error` | Anything stops the enquiry | `form_id`, `error_reason` (`missing_fields`, `invalid_email`, `robot_check`, `server_error`) |

Rules:

- No personal data goes to Google: no names, emails, phone numbers or message text. Google's terms forbid it and the Privacy Policy says it is not shared.
- Events go through one small helper that does nothing unless the visitor accepted cookies and Google Analytics has loaded.
- `generate_lead` is Google's recommended event name for leads, so its reports recognise it.

Edge cases:

- **`form_start` fires once per form load.** A flag set on the first focus stops it firing again when the visitor moves between fields or comes back after an error.
- **`seconds_to_complete` runs from `form_start` to `generate_lead`,** not from page load, so a tab left open does not skew the median. It is rounded to whole seconds.
- **`generate_lead` fires only when the enquiry is saved.** A bot that fills the hidden spam field is shown the thank-you message but saves nothing, so it sends no `generate_lead`.
- **A second attempt after an error** sends another `form_submit_attempt`, so the error rate counts each attempt.

### Layer 3: the metrics

| Metric | Formula | What it tells you |
|---|---|---|
| Contact page visitors | Users with a page view on `/contact` | Demand reaching the form |
| Start rate | `form_start` ÷ contact page visitors | Whether the page persuades people to begin |
| Completion rate | `generate_lead` ÷ `form_start` | Whether the form is too long or confusing |
| Conversion rate | `generate_lead` ÷ contact page visitors | The headline number |
| Drop-off by step | Funnel exploration | Where people are lost |
| Error rate | `form_error` ÷ `form_submit_attempt`, split by `error_reason` | Technical leaks to fix |
| Time to complete | Median `seconds_to_complete` | Friction in the form |
| CTA performance | `cta_click` and leads by `cta_location` | Which pages and buttons drive enquiries |
| Leads by source | CMS Enquiries, grouped by UTM source or referrer | Which channels bring leads, counting every lead |
| Lead quality by source | NCX lead status, grouped by source | Which channels bring leads that convert |

## Which number to trust for what

- **Lead count:** CMS Enquiries. It catches every enquiry.
- **Behaviour and drop-off:** Google Analytics. Read it as rates and trends, since only visitors who accept cookies are counted.
- **Lead quality:** the NCX dashboard.

## Setup in Google Analytics (after the code is live)

1. Admin, Events: find `generate_lead` and turn on **Mark as key event**.
2. Admin, Custom definitions: add event-scoped custom dimensions for `cta_location`, `cta_label`, `error_reason` and `form_id`, and a custom metric for `seconds_to_complete`.
3. Explore, Funnel exploration, with these steps:
   1. Page view where page path is `/contact`
   2. `form_start`
   3. `form_submit_attempt`
   4. `generate_lead`

   Save it as "Contact form funnel".
4. Admin, Data streams, the website stream, Enhanced measurement: turn off **Form interactions**, so Google's automatic form events do not double count.
5. Optional: a one-page Looker Studio dashboard joining the Google Analytics funnel with weekly lead counts.

## Build plan

| Step | Repo | Owner | Effort |
|---|---|---|---|
| Source fields on Enquiries, shown in the sidebar and sent to NCX | CMS | Developer | Half a day |
| Capture landing page, referrer, UTMs and device; send them with the form | Website | Developer | Included above |
| Analytics helper and the five events | Website | Developer | Half a day |
| Tests, and a local check that each event fires and a test enquiry stores its source | Both | Developer | Included above |
| Google Analytics setup (steps above) | Google Analytics | Site owner | About 15 minutes |
| Looker Studio dashboard | Looker Studio | Site owner | About 1 hour, optional |

## Testing

- Local: submit the form with `?utm_source=test&utm_medium=test&utm_campaign=test` on the landing page and check the enquiry's new fields in the local CMS.
- Local: with cookies accepted, check in the browser that each event is pushed to `dataLayer` with the right parameters, and that none is pushed after Decline.
- Local: focus several fields and fail one submit, and check `form_start` is sent once and `form_submit_attempt` twice.
- Local: land with UTMs, browse to `/contact` and submit, and check the enquiry keeps the original landing page and UTMs, not `/contact` or our own domain.
- Local: from a page on the site, follow an internal link that carries `utm_` tags, then submit, and check the enquiry keeps the original source.
- Unit tests for the source rules (UTM entry from outside, UTM link from our own domain, first page, later pages, own-domain referrer) and the device breakpoints.
- Live: Google Analytics DebugView or Realtime after one test enquiry, then delete that enquiry in the CMS.

## Open questions

- Should the NCX lead carry all the source fields, or only UTM source and campaign?
- Which buttons count as contact CTAs: only "Book a demo", or also "Contact" links in the header and footer?
- Is there a target conversion rate to report against?
