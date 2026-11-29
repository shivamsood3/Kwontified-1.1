# Contact form setup: email to contact@kwontified.com, contacts in Mailchimp

Written 2026-11-29. For whoever holds the Vercel, Resend, Mailchimp and DNS logins. About 30 minutes, plus
up to a few hours for DNS to settle.

## What the contact form does

When someone submits **Request a marketplace review** (`/contact`), the site's server (`/api/contact`):

1. **Emails the request to contact@kwontified.com.** The subject reads *Marketplace review request: Name,
   Company*. Every field the visitor filled in is included. Reply-To is the visitor, so the team answers
   straight from the inbox. This email is sent through **Resend**.
2. **Saves the visitor in Mailchimp** as **Non-subscribed**, with first and last name, tagged **Website
   contact form**. They asked for a review, not for marketing email, so no campaign reaches them unless
   someone targets that tag on purpose.
3. **Sends the visitor a short confirmation email** ("We received your marketplace review request"). It
   contains nothing they typed, so the form can't be used to send anyone else a message.
4. **Shows the thank-you page only if the team email was sent** (or the request reached the Google Sheet,
   if that's connected). Otherwise the visitor is told it didn't go through and can try again or email us.

None of this works until the settings below are in Vercel. Today, without them, a request is logged
and the visitor is told it failed.

Mailchimp doesn't send the email to contact@kwontified.com. It's a marketing platform: its own
sign-up notifications don't include the visitor's message, and its one-off email product is a paid
add-on. Resend sends the team email; Mailchimp keeps the record of who asked.

## What you need

| | Value | Where it comes from |
|---|---|---|
| Resend API key | *create in step 1* | resend.com |
| Mailchimp API key | **[paste into Vercel only — see step 3]** | Mailchimp > Profile > Extras > API keys |
| Mailchimp data centre | `us13` (the key ends in `-us13`) | from the audience's sign-up form address |
| Mailchimp Audience ID | `ec34d93f1d` | the Kwontified Marketplace Briefing audience (from its embed code) |
| Team inbox | `contact@kwontified.com` | default; change only if it should go elsewhere |
| Sender address | `website@kwontified.com` | default; must be on the verified domain |

Never put an API key in this file, the repository, an email or a chat. Anyone with the Mailchimp key
can read and change the whole audience. Enter it only in Vercel and mark it **Sensitive**.

## Step 1. Resend: account and API key

1. Sign in at **resend.com** with the team login (create one if needed; the free plan covers this
   volume).
2. **API Keys** > **Create API key**. Name it `kwontified.com website`, permission **Sending access**,
   domain **kwontified.com** once step 2 is done (or **All domains** for now).
3. Copy the key (it starts with `re_`). Resend shows it only once.

## Step 2. Resend: verify the kwontified.com domain

Without this, email from website@kwontified.com is rejected or lands in spam.

1. In Resend: **Domains** > **Add domain** > `kwontified.com`.
2. Resend lists DNS records: a DKIM `TXT` record (named like `resend._domainkey`), and an `MX` and an
   SPF `TXT` record on a sending subdomain (named like `send`).
3. Add each record exactly as shown at the DNS host for kwontified.com.
   - These records sit on their own names, so they don't touch the existing Google Workspace mail
     records or the Mailchimp DKIM records.
   - Don't add a second `_dmarc` record if one exists; a domain can have only one.
4. Back in Resend, choose **Verify DNS records**. It can take from a few minutes to a few hours. Wait
   for **Verified** before testing.

## Step 3. Mailchimp: API key

1. Sign in to Mailchimp with the account that owns the **Kwontified Marketplace Briefing** audience.
2. Profile icon > **Profile** > **Extras** > **API keys** > **Create A Key**. Name it `kwontified.com
   website`.
3. Copy the key. It ends in `-us13`; keep that ending, the site uses it to find the right server.
4. Check the Audience ID: **Audience** > **All contacts** > **Settings** > **Audience name and
   defaults**. It should read `ec34d93f1d`. If it doesn't, use the one shown there.

## Step 4. Add the settings in Vercel

1. Vercel > team **kwontified** > project **kwontified-website-1.3** > **Settings** > **Environment Variables**.
2. Add each of these for **Production**. Mark both keys **Sensitive**.

| Name | Value | Needed? |
|---|---|---|
| `RESEND_API_KEY` | the `re_…` key from step 1 | Yes |
| `MAILCHIMP_API_KEY` | the key from step 3, ending `-us13` | Yes, for the Mailchimp record |
| `MAILCHIMP_CONTACT_LIST_ID` | `ec34d93f1d` | Yes, for the Mailchimp record |
| `CONTACT_TO` | another inbox | Only if not contact@kwontified.com |
| `RESEND_FROM` | e.g. `Kwontified website <website@kwontified.com>` | Only to change the sender |
| `CONTACT_CONFIRMATION` | `off` | Only to stop the visitor's confirmation email |

3. **Redeploy.** Vercel applies variables only to new deployments: **Deployments** > latest production
   deployment > menu (three dots) > **Redeploy**.

`MAILCHIMP_NEWSLETTER_LIST_ID` is no longer needed. Since 2026-11-29 the newsletter form on `/subscribe`
posts straight to Mailchimp with no API key involved (see HANDOVER.md, "Newsletter sign-up through
Mailchimp").

## Step 5. Test

Use an address you control. On Google Workspace, plus-addresses (`yourname+test1@kwontified.com`) arrive in your normal inbox.

1. On the live site, open `/contact` and submit a request with a real first and last name and
   `yourname+contact1@kwontified.com`. Expect the thank-you page.
2. **Team email:** within a minute, contact@kwontified.com receives *Marketplace review request: …* with
   every field. Choose Reply: it should be addressed to the test address.
3. **Visitor email:** the test address receives *We received your marketplace review request*.
4. **Mailchimp:** Audience > All contacts, search the test address. Expect status **Non-subscribed**,
   tag **Website contact form**, first and last name filled in.
5. Archive the test contact in Mailchimp afterwards (select it > **Actions** > **Archive**).

## Step 6. If something fails

Vercel > project > **Logs**, set the time range to cover the test, and search for `contact` or `resend`.
A delivered request logs `[contact …] delivered (team email=sent sheet=no …)`; a failed email logs
`[resend] email failed` with Resend's status code and message. The log never records what the visitor
typed.

| What you see | Meaning | Fix |
|---|---|---|
| Visitor told it didn't go through; log says `reached neither the team inbox nor the sheet` | No Resend key, or the domain isn't verified | Check `RESEND_API_KEY`, finish step 2, redeploy |
| `[resend] email failed 403` | Domain not verified, or the key can't send from it | Verify the domain; check the key's domain permission |
| `[resend] email failed 401` | Key wrong or deleted | New key, update Vercel, redeploy |
| Team email arrives in spam | DNS records missing or not yet settled | Recheck step 2; wait for **Verified** |
| `Mailchimp answered 401` | Mailchimp key wrong, or the `-us13` ending was dropped | Copy the full key again |
| `Mailchimp answered 404` | Audience ID wrong, or the key is from another account | Recheck step 3.4 |
| `Mailchimp answered 400 ... looks fake or invalid` | Mailchimp rejects addresses like test@example.com | Test with a real mailbox |
| Email arrives, no Mailchimp contact, nothing logged | The Mailchimp variables aren't in this deployment | Check the names, then redeploy |

A Mailchimp failure never blocks the team email: the request still reaches contact@kwontified.com.

## Optional: also log every request in a Google Sheet

`FORMS-SETUP.md` covers adding a Google Sheet as a second destination (`CONTACT_SHEET_WEBHOOK_URL` and
`SHEET_WEBHOOK_SECRET`). With it, a request counts as delivered even if the email fails.

## Checklist

- [ ] Resend account and API key created
- [ ] kwontified.com verified in Resend (DKIM, SPF, MX records added; still one `_dmarc` record in total)
- [ ] Mailchimp API key created (ends `-us13`); Audience ID confirmed as `ec34d93f1d`
- [ ] `RESEND_API_KEY`, `MAILCHIMP_API_KEY`, `MAILCHIMP_CONTACT_LIST_ID` added in Vercel (Production, keys Sensitive)
- [ ] Redeployed
- [ ] Test request: team email received, Reply goes to the visitor, visitor confirmation received
- [ ] Test contact in Mailchimp: Non-subscribed, tagged Website contact form; then archived
