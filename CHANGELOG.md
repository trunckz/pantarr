# Changelog

Notable changes, newest first. Versions follow [semantic versioning](https://semver.org/) from the first public release.

## Unreleased

- Security: an account whose address was never checked loses its password when the owner of the address signs in with
  Google or Microsoft (the password may have been chosen by someone else).
- Security: domutils (used to read mails) forced to 4.1, which fixes several denial-of-service flaws.
- Security: API keys are created and deleted from a signed-in session only, and an API key can no longer change the
  password of its account.
- Browser extension 1.4.0, ready for the Chrome Web Store and Firefox Add-ons (`npm run extension:pack`,
  docs/extension/stores.md): no default instance (the address of your Pantarr is typed once, shown next to the code in
  Pantarr), no access asked beyond the store and recipe sites, icons at every size, Firefox data consent declared.

First public version: meal planning by an LLM, one shopping list (Mealie) split between store and online, purchases
and pantry learnt from receipts, browser extension for drive baskets (Intermarché, Leclerc, Carrefour, Auchan, U,
Chronodrive, Monoprix, Lidl Plus), calendars and shared lists, households and SSO, hosted mode. Bug reports and
feature requests from the app (user menu).
