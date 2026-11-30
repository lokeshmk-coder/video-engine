# Research notes: OFFPAGE DISCOVER 001 — What happens when the internet goes down?

Narration: `narration/discover-001-internet-down.script.json`, approved and locked by the editor on 17 Nov 2026 (the eight-line draft of 16 Nov 2026, used verbatim). Sources were checked on 17 Nov 2026, before the narration was generated.

## Claim by claim

| Line | Claim | Source (date) | Support |
|---|---|---|---|
| L2 | The internet is "a network of networks" | Cloudflare, "Understanding how Facebook disappeared from the Internet" (4 Oct 2021): "The Internet is literally a network of networks, and it's bound together by BGP." | Direct |
| L2 | "tens of thousands of them" | APNIC (Geoff Huston), "BGP in 2025" (8 Jan 2026): about 77,900 autonomous systems visible in IPv4 routing, January 2026 | Supports "tens of thousands"; not shown as a number on screen |
| L3 | Cables carry "almost all the traffic between continents" | TeleGeography (Alan Mauldin), "Do Submarine Cables Account For Over 99% of Intercontinental Data Traffic?" (4 May 2023): "We can confirm that this is true." Caveat: no data on intercontinental satellite traffic; the underlying FCC data is from 2013 | Supported, with the caveat |
| L3 | Data travels as light; many cables on the sea floor | General description of fibre-optic submarine cables (same TeleGeography piece) | General knowledge |
| L4 | DNS looks up a name's numeric address | Meta Engineering (5 Oct 2021): DNS translates "simple web names ... into specific server IP addresses"; Cloudflare (4 Oct 2021) | Direct |
| L4 | A site can be running and still impossible to find if DNS fails | Cloudflare (4 Oct 2021): Facebook's DNS servers became unreachable, so resolvers "had no way to connect to their nameservers" | Direct, by example |
| L5 | Networks announce how to reach them (BGP) | Cloudflare (4 Oct 2021) | Direct |
| L5 | October 2021: "a faulty configuration change" cut Facebook's network off | Meta Engineering, "Update about the October 4th outage" (4 Oct 2021): "its root cause was a faulty configuration change on our end". Meta's 5 Oct post adds that a command issued during routine maintenance "unintentionally took down all the connections in our backbone network" | Meta's own wording |
| L5 | Facebook, Instagram and WhatsApp disappeared "for about six hours" | Cloudflare timeline (4 Oct 2021): routing changes at about 15:40 UTC, reconnected and DNS working at 21:28 UTC, about 5 h 50 min. Meta's posts give no duration | Supported ("about") |
| L6 | Cut cables: traffic rerouted along longer paths, whole regions slowed | Cloudflare, "Undersea cable failures cause Internet disruptions across Africa" (14 Mar 2024) and Q1 2024 disruption summary: connectivity disrupted in 13 African countries; operators shifted traffic to other cables | Supported (the on-screen example names West Africa, March 2024) |
| L7 | Designed to route around damage | RAND, "Paul Baran and the Origins of the Internet" (22 Mar 2018): "If there was a problem with a node ... packets would simply be routed around it" | Direct |
| L7 | "most outages are local, partial and temporary" | A general characterisation, consistent with Cloudflare's disruption summaries, which report outages country by country and with durations | Not a statistic; no number shown |

## What is on screen and is not narrated

- "TENS OF THOUSANDS OF NETWORKS", "ALMOST ALL TRAFFIC BETWEEN CONTINENTS", "ABOUT 6 HOURS", "4 OCTOBER 2021": restate the narration.
- "EXAMPLE.COM" and "203.0.113.7": example.com is a reserved example domain and 203.0.113.0/24 a reserved documentation address range, so no real site is implied.
- The cable routes are illustrative, labelled as such, not a cable map.
- "SOURCE: TELEGEOGRAPHY", "SOURCES: META · CLOUDFLARE", "SOURCE: RAND · PAUL BARAN", "CF. WEST AFRICA, MARCH 2024", "MAP DATA: NATURAL EARTH".
- Company names (Facebook, Instagram, WhatsApp) appear as plain text labels; no logos.

## Links

- https://engineering.fb.com/2021/10/04/networking-traffic/outage/
- https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/
- https://blog.cloudflare.com/october-2021-facebook-outage/
- https://resources.telegeography.com/2023-mythbusting-part-3
- https://blog.apnic.net/2026/01/08/bgp-in-2025/
- https://www.rand.org/about/history/baran.html
- https://blog.cloudflare.com/undersea-cable-failures-cause-internet-disruptions-across-africa-march-14-2024
- https://blog.cloudflare.com/q1-2024-internet-disruption-summary

## Assets

- Map: Natural Earth 1:110m land (public domain) via world-atlas 2.0.2 (ISC), `offpage/assets/maps/`, listed in `offpage/assets/imagery/CREDITS.md`.
- No photographs. All diagrams are drawn in code.
- Narration: ElevenLabs, Alistair (`l30f87tf05uxyknGdDw6`). Music: musical engine snapshot 02b5535, Pulse palette, sample-free.
