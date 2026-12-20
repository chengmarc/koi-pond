# Koi Pond

## Release status

1.1.0 is unreleased: `packaging/manifest.json` says 1.1.0, but it hasn't been
zipped, tagged or uploaded to the stores yet. 1.0.0 is the version on the
Chrome Web Store and Edge Add-ons. See `docs/RELEASING.md` for the release steps.

## To do

- **Awesome lists.** Open PRs adding Koi Pond to relevant awesome lists.
- **SEO.** Optimize the site for search.
- **Outreach.** Find YouTubers and other content creators who might cover Koi Pond, and draft a message to each. The
  agent drafts the contact list and the messages; the user reviews and sends them. Nothing goes out without the
  user's approval.
- **A video of the site.** `promo/generator/video.py` records it: the real site frame by frame on render.py's clock,
  1920x1080 at 60 fps, the same frames every run (`--check` proves it). Still to do: record it with the 2.5 s head
  start (`AHEAD`, added after the last recording) and check that the fish are on the page from the first frame.
