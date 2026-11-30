# Research notes: THE WORLD IN FIVE — BY OFFPAGE, Episode 001

Publication target: Sunday 22 November 2026. The research was done on **Friday 20 November 2026** from web search results. The Saturday recheck the editor asked for has not been done yet, because it was not yet Saturday when this file was written.

These notes record only what the search results said. No primary documents were downloaded and archived for this episode, and none are quoted on screen (no visuals exist yet). Where only a URL is listed, the date given is the publication date stated or implied by that report. Before any on-screen quotation is added, it must be checked against the primary document, as was done for NOW 002.

## Script versions

| Version | File | Words | sha256 | Status |
|---|---|---|---|---|
| Draft 01 | (pasted by the editor, not saved) | — | — | Superseded |
| Draft 02 | (pasted by the editor, not saved) | — | — | Superseded |
| Draft 03 | (`script.txt` before the update) | 287 | `c877bab22703d53100bf5b78a1ed50121dbd0e2f6837fcb655fb42e9ecdbe576` | Superseded 20 Nov 2026 |
| Draft 04 | (`script.txt` before Draft 05) | 287 | `454b4fcef4b5968e963e21e7c958dd64b1e6e29820add2817b7d04f081b06454` | Superseded 20 Nov 2026 |
| Draft 05 | (`script.txt` before Draft 06) | 314 | `c7529048e6b6fc6437b70a542d38009dbd89d6bbb275ccd32d4738410dda5373` | Superseded 20 Nov 2026 (Taiwan "on record" wording withdrawn) |
| **Draft 06** | `script.txt` | **310** | `e2ef57912451a3f0ab4fcb8a04fdea1b10a1290ebfd8be1b3bcbc969351cb8c7` | **Current. Editor approved 20 Nov 2026. Narration not authorised until the Saturday recheck is done and recording is explicitly approved.** |

Draft 05 → Draft 06 (editor's instruction, 20 Nov 2026). **Only the Taiwan sentence changed**, and a word-level diff confirms nothing else differs:
- Old: "Taiwan's market fell seventeen and a half per cent this week, its biggest weekly decline on record, according to Taiwan's Central News Agency."
- New: "Taiwan's market fell seventeen and a half per cent this week — its worst week in more than thirty years."

Draft 04 → Draft 05 (editor's own text, saved verbatim):
- **Ukraine:** the drone and missile counts are now attributed ("with Ukrainian officials reporting"). "Hit" became "damaged". The single toll sentence is replaced by the sequence: PM's initial 8 nationwide (6 in Kyiv), then the mayor's 7 in Kyiv, then "the combined reported toll to at least nine". This follows the aggregation note in story 01.
- **Markets:** "has disappeared" became "has been wiped off". "Its worst week in more than thirty years" became "**its biggest weekly decline on record, according to Taiwan's Central News Agency**".
- **Myanmar:** "found Myanmar responsible for committing genocide" became "found that Myanmar committed genocide". "Responsible for committing genocide" became "responsible for genocide".
- Anthropic, Gaza, opening and closing: unchanged.

Draft 03 → Draft 04 (editor's instruction, 20 Nov 2026). Only one word changed:
- Ukraine: "at least **eight** people were killed nationwide" became "at least **nine** people were killed nationwide". Checked by grep: "at least nine" occurs once and "at least eight" no longer appears. No other word differs.

Word count: whitespace-separated tokens, not counting the two em dashes. `wc -w` reports 289 because it counts each dash as a word.

Changes from Draft 01 to Draft 03 (all approved by the editor):
- Ukraine: "hundreds of drones and more than a hundred missiles" became "more than 400 drones and around a hundred missiles". "Eight deaths" became "at least eight people were killed".
- Markets: "around seventeen per cent" became "seventeen and a half per cent this week — its worst week in more than thirty years". "Expectations of higher US interest rates" became "worries about US interest rates".
- Myanmar: "passed by nine votes to six" became "decided by nine votes to six", and the line about the Court's first-ever finding was added.

Scope of the spoken sign-off: Draft 03 includes "This was THE WORLD IN FIVE — BY OFFPAGE." and "OFFPAGE. Beyond the Obvious." as spoken lines. This is different from NOW 002, which had no spoken sign-off. It is in the locked script, so it is approved for this format.

---

## 01 — UKRAINE: one of the largest Russian air attacks of the war

**What happened.** On the night of 19–20 November 2026, Russia launched a large missile and drone attack on Kyiv and other regions. This followed Putin's vow to retaliate for Ukraine's strikes on the Kerch Bridge. Three bridges over the Dnipro in Kyiv were damaged (Podilskyi, Darnytskyi and the Southern Bridge). It was the first time Russia had hit three different bridges in one night. The Western Ukrainian 750 kV substation was also hit. In Lviv, two people were killed at Sknyliv railway station.

**Figures and their sources**

| Item | Figure | Source | Note |
|---|---|---|---|
| Drones | 404 | Ukrainian Air Force, via Kyiv Post | Basis for "more than 400 drones" |
| Cruise missiles | 84 (Kh-101, Kalibr, Iskander-K) | Ukrainian Air Force, via Kyiv Post | Ballistic and Zircon missiles listed, but not counted |
| Ballistic missiles | 27 | President Zelensky | Zelensky's total: "over 110 missiles" |
| Missiles (spokesperson) | about 80 cruise, up to 20 ballistic, about 400 drones | Air Force spokesperson Yurii Ihnat, via LIGA | |
| Missiles (headline) | "around 100 missiles and 400 drones" | Yahoo News headline on the Air Force briefing | |
| Polish military estimate | 26 Kalibr + 72 Kh-101, 503 drones | Polish military, as reported | Not used |
| Intercepted | 462 targets: 3 ballistic, 79 cruise, 380 drones | Ukrainian Air Force, via Ukrinform | Not used |

**Why the script says "around a hundred missiles":** the totals range from about 100 (Ihnat, Air Force headline) to "over 110" (Zelensky). "Around a hundred" covers the official Air Force side of that range. Zelensky's own figure would support "more than a hundred". The editor kept "around a hundred".

**Death toll (recheck on Friday 20 Nov 2026)**

| Scope | Figure | Who said it | Type of figure | Reported in |
|---|---|---|---|---|
| Nationwide, first count | 8 dead (6 Kyiv, 2 Lviv), 28 injured | PM Serhii Koretskyi (Telegram) | Official Ukrainian | Interfax-Ukraine; Kyiv Post, 20 Nov |
| Injured | 30 | Interior Minister Ivan Vyhivskyi | Official Ukrainian | Kyiv Post, 20 Nov |
| Kyiv city | 6 dead, 15 injured, then 7 dead, 17 injured | Kyiv City Military Administration, then Mayor Vitali Klitschko | Official Ukrainian (city) | Ukrinform; RBC-Ukraine; Interfax-Ukraine, 20 Nov |
| Nationwide, combined | **at least 9** (7 Kyiv per Klitschko + 2 in other regions per Koretskyi) | Kyiv Independent adding two official figures together | Independent outlet's sum of official figures | Kyiv Independent, 20 Nov |
| All Russian attacks over the past day | 12 dead, 82 injured | Kyiv Independent daily summary | Includes attacks other than the mass strike | **Not usable for this line** |

The publication times of these reports were not shown in the search results, and none of the figures were checked independently. Every death toll here comes from Ukrainian officials. No independent body (for example the UN monitoring mission) had published a count for this attack in the results found.

**Draft 04 wording, "at least nine people were killed nationwide": where it comes from (editor approved, 20 Nov 2026).**

This figure is **an aggregation of official Ukrainian figures, not an independently verified count.** It adds up:
- **7 killed in Kyiv**: Kyiv Mayor Vitali Klitschko's updated official count, up from the Kyiv City Military Administration's earlier 6 (Ukrinform; Interfax-Ukraine; RBC-Ukraine, 20 Nov 2026); and
- **2 killed outside Kyiv**: the two deaths in Lviv (Sknyliv railway station) included in PM Koretskyi's nationwide count (8 = 6 Kyiv + 2 Lviv; Interfax-Ukraine, Kyiv Post, 20 Nov 2026). Lviv Oblast head Maksym Kozytskyi reported the same two deaths.

7 + 2 = 9. The Kyiv Independent reported the same total ("at least 9 dead") on 20 Nov 2026. No single Ukrainian official had published a nationwide figure of 9 in the results found, and no independent body (such as the UN monitoring mission) had published a count. The script says "Ukrainian officials reported", which is accurate because both parts come from officials; the sum itself was done by the Kyiv Independent and by OFFPAGE. The 12-dead figure (Kyiv Independent daily summary, all Russian attacks over the past day) is **not** used.

**The Saturday 21 Nov recheck is still mandatory** before narration: check the latest Kyiv count, the latest nationwide official figure, and any deaths elsewhere that were not counted.

**Not used in the narration:** the Poland airspace incident (three objects, likely two missiles and a drone, according to Poland's defence minister), the Kerch Bridge background, the substation, Russia's claim that it targeted military-industrial and transport sites, and the intercept counts.

Sources:
- Kyiv Independent, "3 Kyiv bridges struck in massive Russian aerial assault on Ukraine, at least 9 dead", 20 Nov 2026. https://kyivindependent.com/russia-launches-mass-missile-attack-against-ukraine-after-putin-vows-revenge/
- Kyiv Post, "Russia Fires 84 Cruise Missiles, 404 Drones at Ukraine After Putin's Retaliation Vow", 20 Nov 2026. https://www.kyivpost.com/post/90693
- Kyiv Post, "Poland Probes Possible Russian Airspace Breach ... 8 Killed Reported", 20 Nov 2026. https://www.kyivpost.com/post/90676
- Interfax-Ukraine, "Koretsky: Kyiv and nine regions targeted overnight; eight deaths reported, incl six in the capital", 20 Nov 2026. https://en.interfax.com.ua/news/general/1239720.html
- Interfax-Ukraine, "Seven people killed in Russian strikes on Kyiv", 20 Nov 2026. https://en.interfax.com.ua/news/general/1239968.html
- Ukrinform, "Death toll from Russian attack on Kyiv rises to seven, 17 injured", 20 Nov 2026. https://www.ukrinform.net/rubric-ato/4186847-death-toll-from-russian-attack-on-kyiv-rises-to-seven-17-injured.html
- Ukrinform, "Ukraine's air defenses down 82 missiles, 380 Russian drones overnight", 20 Nov 2026. https://www.ukrinform.net/rubric-ato/4186737-ukraines-air-defenses-down-82-missiles-380-russian-drones-overnight.html
- LIGA.net, Ihnat on the night attack, 20 Nov 2026. https://news.liga.net/en/war/news/80-cruise-missiles-20-ballistic-missiles-and-400-drones-ignat-revealed-details-of-the-nighttime-attack
- Al Jazeera, "Russia unleashes retaliatory barrage on Kyiv bridges", 20 Nov 2026. https://www.aljazeera.com/news/2026/11/20/russia-unleashes-retaliatory-barrage-on-kyiv-bridges
- CNN, "Hours after Trump reportedly says 'tired' Putin is ready for a deal, Ukraine hit with massive strikes", 20 Nov 2026. https://www.cnn.com/2026/11/20/europe/russia-ukraine-putin-trump-intl-hnk (supports "as diplomatic efforts continue")
- Euromaidan Press, "Russian attack kills six in Kyiv ...", 20 Nov 2026. https://euromaidanpress.com/2026/11/20/russian-attack-kills-six-in-kyiv-three-reportedly-water-utility-workers-as-ballistic-strikes-hit-three-dnipro-bridges/

---

## 02 — GLOBAL MARKETS: a $9 trillion selloff

**What happened.** World stocks extended a selloff that began at their August peak. Asian chip-heavy markets were hit hardest this week.

**These are two separate statistics and must not be merged:**
1. **Nearly US$9 trillion** is the fall in the value of world stocks since their peak in August (Reuters). It is a global, cumulative, multi-month figure.
2. **Taiwan −17.5%** is the fall in the Taiex over this one week. It closed down 6.2% on Friday 20 Nov at 36,033.29 (24/7 Wall St).

**Checking the 17.5% figure against Reuters and Bloomberg (20 Nov 2026): PARTIALLY VERIFIED. Flagged.**

| Source | Read directly? | What it says | Date |
|---|---|---|---|
| Reuters | **No** | No Reuters page was found. Reuters text was seen only through aggregator copies (rallies.ai, "toward worst week since 1990"; published during trading, before the close; no weekly percentage given in the excerpt seen) | 20 Nov 2026 |
| Bloomberg, "Taiwan Stocks Face Worst Week Since 1991 Despite Support Steps" | **No** (HTTP 403 on two attempts) | Search result summary: weekly loss "more than 17%" during Friday's session; "worst week since 1991" (in the headline and URL) | 20 Nov 2026 |
| Taipei Times, "TAIEX plunges almost 18% in worst week since 1991" (cites Bloomberg) | Search result only | "almost 18%", worst week since 1991 | 21 Nov 2026 (print edition) |
| **Focus Taiwan / CNA**, "Taiwan stocks suffer record weekly loss amid AI industry concerns" | **Yes** | "Taiwan stocks plunged a record 17.5 percent this week"; "leaving the Taiex down 7,641.83 points, or 17.5 percent, for the week". Friday: "fell 2,393.60 points, or 6.23 percent, Friday to 36,033.29" | 20 Nov 2026, 17:40 (Taipei) |
| 24/7 Wall St | Search result only | Down 6.2% on Friday at 36,033.29; down 17.5% for the week; worst since 1991 | 20 Nov 2026 |

Arithmetic check: 7,641.83 / (36,033.29 + 7,641.83) = 7,641.83 / 43,675.12 = 17.50%. This agrees with CNA.

**Conclusion:** the closing weekly figure of 17.5% is confirmed by Taiwan's national news agency (CNA), which was read directly, and it adds up from CNA's own point figures. It is consistent with Bloomberg's intraday "more than 17%" and Taipei Times' "almost 18%". It has **not** been read in a Reuters or Bloomberg article, as the editor's instruction required, so it stays **flagged**. The wording is unchanged. If the editor wants a Reuters or Bloomberg confirmation, it needs a subscriber login or a terminal.

**Historical comparison: the sources disagree, so the year is deliberately left out (Draft 06, editor's decision).**

| Source | How it describes the 17.5% weekly fall | Date |
|---|---|---|
| CNA / Focus Taiwan | A **record**: "Taiwan stocks plunged a record 17.5 percent this week" | 20 Nov 2026, 17:40 Taipei |
| Bloomberg | The **worst week since 1991** (headline and URL; the article was not read directly because it returned 403) | 20 Nov 2026 |
| Reuters-based reports (aggregator copies) | Heading for the **worst week since 1990** (written during Friday's session) | 20 Nov 2026 |

These three cannot all be true. A record means no earlier week was worse. "Since 1991" and "since 1990" each say an earlier week was worse, and they disagree with each other about which year. No index-history source (TWSE, or a Bloomberg or Reuters article read directly) has been checked to settle it.

The narration therefore names **no year and no record**: "its worst week in more than thirty years". That is true under every version. A record is also worse than anything in the last thirty years, and both 1990 and 1991 are more than thirty years before 2026. **Do not add a year or "record" on screen or in the caption unless this conflict is settled with a primary index source.**

*The Draft 05 note below is kept for the audit trail and is resolved by Draft 06.*

**Draft 05 flag: "its biggest weekly decline on record, according to Taiwan's Central News Agency".** The attribution is accurate, because CNA does say "plunged a record 17.5 percent this week". But it **conflicts with Bloomberg** ("worst week since 1991") and with the Reuters-based copies ("since 1990"). If either of those is right, at least one week around 1990–91 fell further in percentage terms, so 17.5% would not be a record.

A possible explanation, **not verified**: CNA's "record" may describe the size of the fall in **points** (7,641.83 points; the index is near record levels, so point drops are historically large), and CNA's sentence may have been written loosely. CNA uses points-based records elsewhere in the same story ("third-largest one-day point drop on record").

Until an index-history source (TWSE data, Bloomberg or Reuters) settles this, attributing the claim does not cure it: the narration would be repeating a claim that two other major outlets contradict. Options for the editor:
- (a) go back to "its worst week in more than thirty years" (true under all three sources);
- (b) keep the CNA wording if the editor is satisfied with CNA's "record" in percentage terms;
- (c) say "its worst week since 1991, according to Bloomberg" (one source, attributed).

**Causes:** the reports cite worries about AI and about US interest rates. Some also mention chip stocks, the sudden resignation of Nvidia CEO Jensen Huang, and doubts about US data-centre construction after Republican election losses. The script names AI valuations and "worries about US interest rates" as contributing fears. It does not say AI alone caused the selloff, and it should not be made to.

**Not used in the narration:** MSCI EM Asia (down nearly 9% this week, its worst since March 2020), KOSPI −5.2% and Nikkei −5.1% on Friday, Jensen Huang's resignation, the iShares South Korea ETF.

Sources:
- Reuters via Investing.com, "The snowballing selloff in global markets", 20 Nov 2026. https://au.investing.com/news/economy-news/the-snowballing-selloff-in-global-markets-4787059
- 24/7 Wall St, "Taiwan Stock Market Falls 6.2% to Cap Its Worst Week Since 1991 ...", 20 Nov 2026. https://247wallst.com/investing/2026/11/20/taiwan-stock-market-falls-6-2-to-cap-its-worst-week-since-1991-as-kospi-closes-down-5-2-and-nikkei-225-drops-5-1-in-ai-chip-selloff/
- Reuters via rallies.ai, "AI selloff drives Taiwan to worst week since 1990, rattles Asia markets", 20 Nov 2026. https://rallies.ai/news/ai-selloff-drives-taiwan-to-worst-week-since-1990-rattles-asia-markets-fbb82862632f018d
- KuCoin News (aggregator; secondary), "Global Market Selloff Erases $9 Trillion ...". https://www.kucoin.com/news/flash/global-market-selloff-erases-9-trillion-from-stocks-amid-ai-and-rate-concerns

---

## 03 — ANTHROPIC: the largest IPO on record

**Conflict-of-interest note:** this story is about Anthropic, and the assistant that did this research was built by Anthropic. Every figure below is checked against independent reporting as well as Anthropic's own announcement. An editor who is not that assistant should approve this item.

**What happened.** Anthropic priced about 980 million shares at $83 on 18 November 2026, which raised about $81.3 billion (CNBC, Al Jazeera). The underwriters then used their option to buy more shares (the "greenshoe"), and the offering closed with about $93.5 billion in gross IPO proceeds. At the same time there was a separate private placement of Class N shares, sold at the IPO price, worth about $26.0 billion.

**Keep these figures separate**

| Figure | Amount | What it is | Source |
|---|---|---|---|
| Base IPO | ~$81.3B | Before the greenshoe; out of date as a total | CNBC, 18 Nov; Al Jazeera, 19 Nov |
| **IPO gross proceeds** | **~$93.5B** | Includes the greenshoe and shares sold by existing stockholders; before discounts and expenses | Anthropic closing announcement; CNBC, 20 Nov; Quartz; Seeking Alpha |
| Received by Anthropic | ~$91.6B | The part of the IPO proceeds that went to the company (the rest went to selling stockholders) | Anthropic closing announcement |
| **Private placement** | **~$26.0B** | Separate sale to strategic investors (AMD, Broadcom, Google, Micron, Microsoft, Nvidia, TSMC Partners) | Anthropic closing announcement |
| **Combined** | **~$119.5B** | IPO plus placement, gross | Anthropic closing announcement; Investing.com |
| Earlier combined figure | ~$107.3B | Base IPO plus placement before the greenshoe; out of date | Earlier coverage |

**Cross-check (20 Nov 2026), Anthropic release vs CNBC vs SEC**

| Item | Anthropic release ("Published Nov 20, 2026"; read directly) | CNBC (20 Nov 2026, 08:11 EST; read directly) | SEC filing |
|---|---|---|---|
| Price | $83.00 per Class A share | — | 424(b)(4), dated 18 Nov 2026, filed 19 Nov: $83.00 (search result excerpt only) |
| Base offer | — | 980 million shares, "$81.3 billion on Wednesday" | 956,351,354 shares from the company + 23,648,646 from selling stockholders = 980,000,000 (search result excerpt only) |
| Greenshoe | Option to buy 147,000,000 more shares, exercised in full | "up to an additional 147 million shares"; "an additional $12.2 billion" | Option on up to 147 million shares (search result excerpt only) |
| **IPO gross proceeds** | 1,127,000,000 Class A shares in total (1,103,351,354 from Anthropic, 23,648,646 from selling stockholders); "approximately $93.5 billion, of which approximately $91.6 billion was received by Anthropic" | "bringing the total raised to $93.5 billion" | — |
| **Private placement (separate)** | 313,253,007 Class N shares at $83.00 to AMD, Broadcom, Google, Micron, Microsoft, NVIDIA and TSMC Partners; "approximately $26.0 billion" | — | Prospectus excerpt: Google 120,481,927 Class N shares, about $10.0B; NVIDIA about the same (rest not seen) |
| **Combined** | "approximately $119.5 billion, before deducting underwriting discounts and commissions and other offering expenses" | — | — |

Arithmetic check: 980,000,000 × $83 = $81.34B. 147,000,000 × $83 = $12.20B. 1,127,000,000 × $83 = $93.54B. 1,103,351,354 × $83 = $91.58B (Anthropic's share). 313,253,007 × $83 = $26.00B. $93.54B + $26.00B = $119.54B. **Every figure matches.**

**SEC check: INCOMPLETE.** The 424(b)(4) final prospectus (https://www.sec.gov/Archives/edgar/data/2130357/000162828026074944/anthropicpbc-424b4.htm) is over 10 MB, too large for the web fetch tool. A direct download got HTTP 403, because SEC EDGAR requires automated clients to name a contact email in the User-Agent header, and no contact details were sent without the editor's approval. The SEC figures above come from search result excerpts only. No closing 8-K was found. To finish this check, either the editor opens the 424(b)(4) in a browser, or approves a contact address to send to EDGAR.

**None of these is a valuation.** No valuation figure is used in the script. (Coverage mentions the market value and a "seventh most valuable company" ranking; these are not used.)

**"Record-breaking":** comparing the base offers, Anthropic's $81.3B is larger than SpaceX's $75B IPO of June 2026 (CNBC, Al Jazeera, Motley Fool, Morningstar). Comparing the totals after both greenshoes, Anthropic's ~$93.5B is larger than SpaceX's ~$86.2B. Some coverage published before Anthropic's greenshoe was used (Decrypt) said SpaceX still had the larger completed IPO. That is no longer true now that Anthropic's offering has closed at $93.5B. Saudi Aramco's 2019 IPO ($25.6B, later $29.4B) held the record until SpaceX's IPO.

**Not used in the narration:** share-price performance (opened at about $111.50, closed day one at $97.17), underwriting fees (Goldman Sachs and Morgan Stanley about $113M each, Fortune), Fortune's "money left on the table" argument, and the reported compute commitments.

Sources:
- Anthropic, "Anthropic announces closing of initial public offering, including full exercise of underwriters' option to purchase additional shares, and closing of concurrent private placement". https://www.anthropic.com/news/ipo-close (primary; company source)
- CNBC, "Anthropic raises $93.5 billion total as underwriters scoop up 'greenshoe' overallotment", 20 Nov 2026. https://www.cnbc.com/2026/11/20/anthropic-ipo-greenshoe.html
- CNBC, "Anthropic IPO raises over $81 billion in largest offering on record, topping SpaceX", 18 Nov 2026. https://www.cnbc.com/2026/11/18/anthropic-ipo-ai-offering-price.html
- Quartz, "Anthropic's IPO closes at $93.5 billion after underwriters exercise greenshoe", 20 Nov 2026. https://qz.com/anthropic-ipo-closes-greenshoe-billion-proceeds-112026
- Investing.com, "Anthropic raises $119.5B in IPO and private placement". https://www.investing.com/news/stock-market-news/anthropic-raises-1195b-in-ipo-and-private-placement-432SI-5041612
- Seeking Alpha, "Anthropic's aggregate gross proceeds reach $93.5B from landmark IPO". https://seekingalpha.com/news/4675145-anthropics-aggregate-gross-proceeds-reach-93_5b-from-landmark-ipo
- Al Jazeera, "Anthropic raises $81.3bn in biggest IPO of all time", 19 Nov 2026. https://www.aljazeera.com/economy/2026/11/19/anthropic-raises-81-3bn-in-biggest-ipo-of-all-time
- Decrypt, "Anthropic Tops SpaceX's Initial IPO With $81 Billion Deal". https://decrypt.co/383623/anthropic-tops-spacex-initial-ipo-81-billion-deal-where-the-money-went
- Fortune, IPO fees, 19 Nov 2026. https://fortune.com/2026/11/19/anthropics-ipo-nets-goldman-sachs-and-morgan-stanley-113-million-apiece-in-fees-eclipsing-their-spacex-paydays/

---

## 04 — MYANMAR: the ICJ finds that Myanmar committed genocide against the Rohingya

**What happened.** On 19 November 2026 the International Court of Justice delivered its judgment on the merits in *The Gambia v. Myanmar* (case 178). By nine votes to six, it found that Myanmar committed genocide against the Rohingya in northern Rakhine State during the 2017 "clearance operations". It also found that Myanmar had breached its duties under the Genocide Convention to prevent and to punish genocide. The Court ordered reparations, including a programme of restitution and compensation, and gave Myanmar two years to report back. Reports say it also ordered Myanmar to ensure the safe, voluntary return of the Rohingya and to prosecute suspected perpetrators. The judgment is final and cannot be appealed.

**Nature of the ruling (important):** the ICJ decides disputes between states. This is a finding of **state responsibility** under the 1948 Genocide Convention. It is **not** a criminal conviction of any individual, soldier or commander. Individual criminal cases belong to other forums, such as the ICC (a separate court). The script says "found Myanmar responsible for committing genocide" and "held a state responsible", which describes it correctly.

**"First time in the Court's history":** HRW, CNN and others report that this is the first time the ICJ has held a state responsible for committing genocide. (In 2007, in *Bosnia v. Serbia*, the Court found that Serbia had failed to prevent genocide, not that it had committed it.)

**Myanmar's response:** a Myanmar government spokesperson called the ruling "unfair" and pointed out that it was not unanimous (AP, as cited by NPR; Manila Times, 21 Nov). She did not say whether Myanmar would comply. China raised concerns about judicial overreach. The UK, Australia and Norway welcomed the verdict; the US took a cautious position; India "took note" without using the word genocide (The Wire).

**Not used in the narration:** reparations details, other states' reactions, and any link to other genocide cases (Time discusses Israel; not used).

Sources:
- ICJ press release, "The Court delivers its Judgment on the merits", 19 Nov 2026 (primary). https://www.icj-cij.org/sites/default/files/case-related/178/178-20261119-pre-01-00-en.pdf
- ICJ judgment of 19 Nov 2026, copy hosted by Courthouse News. https://courthousenews.com/wp-content/uploads/2026/11/the-gambia-v-myanmar-icj-judgment.pdf
- Human Rights Watch, "World Court Finds Myanmar Committed Rohingya Genocide", 19 Nov 2026. https://www.hrw.org/news/2026/11/19/world-court-finds-myanmar-committed-rohingya-genocide
- CNN, "In historic first, UN top court rules a country committed genocide", 19 Nov 2026. https://cnn.com/2026/11/19/asia/icj-myanmar-genocide-rohingya-ruling-intl-hnk
- NPR, "The U.N.'s top court rules Myanmar committed genocide against the Rohingya", 19 Nov 2026. https://www.npr.org/2026/11/19/g-s1-154340/un-court-myanmar-genocide-rohingya
- The Manila Times, "Myanmar: ICJ genocide ruling unfair", 21 Nov 2026 (as dated). https://www.manilatimes.net/2026/11/21/world/asia-oceania/myanmar-icj-genocide-ruling-unfair/2474978
- Time, "What Comes Next After Historic Myanmar Genocide Ruling", 20 Nov 2026. https://time.com/article/2026/11/20/rohingya-genocide-icj-history-myanmar-israel/
- The Diplomat, "The ICJ's Myanmar Genocide Ruling: What Comes Next?", Nov 2026. https://thediplomat.com/2026/11/the-icjs-myanmar-genocide-ruling-what-comes-next
- The Wire, India's response. https://m.thewire.in/article/world/india-takes-note-of-icj-verdict-on-myanmar-does-not-mention-genocide

---

## 05 — GAZA: winter deepens the humanitarian emergency

**What happened.** Heavy winter rain since 6 November has flooded and damaged shelters across Gaza. In a joint statement on 17 November 2026, IOM and WFP warned that food and shelter aid is running short because of funding gaps and restrictions on access.

**Figures, each with its own definition. Do not add them together or swap one for another.**

| Figure | What it measures | Source, date |
|---|---|---|
| **More than 1.7 million** | People who **remain displaced** | IOM/WFP joint statement, 17 Nov 2026 (used in the script) |
| 1.4 million | People facing **acute hunger** | IOM/WFP, 17 Nov 2026; Middle East Monitor, 17 Nov |
| 1.98 million ("nearly 2 million" in some reports) | People who **need shelter assistance** | IOM/WFP, 17 Nov 2026 |
| 46,000+ households | Households estimated to be affected by the rain since 6 Nov, **as of 9 Nov** | OCHA situation report, 13 Nov 2026 |
| "Tens of thousands" of shelters | Damaged or destroyed after one day of rain | Karl Baker, IOM regional crisis coordinator |
| US$173 million | IOM's funding need for the shelter response | IOM/WFP |
| US$436 million | WFP's funding shortfall over the next six months | IOM/WFP |

"UN agencies" in the script means IOM and WFP, plus OCHA reporting. Access restrictions: the agencies point to limits at Kerem Shalom / Kerem Abu Salem, the only authorised crossing for goods, which they say are delaying winter supplies. **Counterpoint:** Israel's COGAT says it has a "winterisation plan" and that supplies and medicines keep entering Gaza. The script attributes the warning to the UN agencies, which is accurate. If an access claim appears on screen, it must carry the same attribution.

**Not used in the narration:** the suspected hypothermia death of a 9-month-old baby (one report; not checked further), hot meals now being given out every other day, and the funding totals.

Note: an Al Jazeera result dated 15 Nov **2025** (the previous winter) appeared in the searches. It is excluded.

Sources:
- IOM, "Winter Hits Gaza Hard as Food and Shelter Aid Runs Short, IOM and WFP Warn", 17 Nov 2026 (primary). https://www.iom.int/news/winter-hits-gaza-hard-food-and-shelter-aid-runs-short-iom-and-wfp-warn
- UN News, "Winter rains deepen Gaza crisis amid restricted access and aid cuts", Nov 2026. https://news.un.org/en/story/2026/11/1168821
- OCHA oPt, "Humanitarian Situation Report", 13 Nov 2026 (primary). https://www.ochaopt.org/content/humanitarian-situation-report-13-november-2026
- WFP, "Hunger crisis looms as winter hits Gaza". https://www.wfp.org/stories/hunger-crisis-looms-winter-hits-gaza
- Middle East Monitor, "UN agencies warn winter threatens Gaza aid operations as 1.4M face acute hunger", 17 Nov 2026. https://www.middleeastmonitor.com/20261117-un-agencies-warn-winter-threatens-gaza-aid-operations-as-1-4m-face-acute-hunger/
- Jerusalem Post, "UN warns of Gaza hypothermia deaths as winter storms flood displaced tents". https://www.jpost.com/middle-east/article-915210

---

## Recheck log

| When | Who | What changed |
|---|---|---|
| 20 Nov 2026 (Fri) | assistant | Ukraine: the combined official toll is now at least 9 (it was 8). A replacement is proposed; the editor has not yet decided. The Anthropic "record" claim was confirmed on both comparison bases. Myanmar's "unfair" response was added. No material change to markets or Gaza. |
| 20 Nov 2026 (Fri), later | assistant, on the editor's instruction | **Draft 04:** Ukraine "at least eight" became "at least nine" (an aggregation of official figures, not independent verification). sha256 `454b4fce…06454`. caption.md updated to match. Taiwan 17.5% confirmed by CNA, read directly; Reuters and Bloomberg not read directly (flagged). Anthropic figures cross-checked: the company release and CNBC agree, and the arithmetic matches; the SEC 424(b)(4) could not be read directly (incomplete). |
| 20 Nov 2026 (Fri), latest | editor; saved by assistant | **Draft 05** saved verbatim, sha256 `c7529048…a5373`, 314 words. Ukraine toll sentence restructured; Taiwan wording changed to "biggest weekly decline on record, according to Taiwan's Central News Agency" (**flagged**: conflicts with Bloomberg/Reuters); Myanmar wording tightened. caption.md updated to match. |
| 20 Nov 2026 (Fri), latest | assistant, on the editor's instruction | **Draft 06:** Taiwan sentence only, changed to "— its worst week in more than thirty years." 310 words, sha256 `e2ef5791…1cb8c7`. The conflicting historical comparisons (CNA, Bloomberg, Reuters) are recorded in story 02. caption.md updated to match. |
| **Sat 21 Nov 2026** | assistant | **Saturday recheck done, before recording. No material change.** Ukraine: no report newer than 20 Nov found. The latest figures are still Kyiv Mayor Klitschko's 7 dead in Kyiv (17 injured; Ukrinform, Interfax-Ukraine, RBC-Ukraine) and PM Koretskyi's 8 nationwide, including 6 in Kyiv (Interfax-Ukraine). No reports of people under rubble for this attack. "At least nine" (an aggregation of official figures) stands. Markets, Anthropic, Myanmar and Gaza: no newer development found in the 21 Nov searches. Myanmar's "unfair" response (AP via NPR, Manila Times) is unchanged. **Limit:** the search results showed nothing dated 21 Nov, so "no change" means no newer report was found, not that one was confirmed. |
| Sat 21 Nov 2026 | assistant, on the editor's instruction ("reverify & proceed to render") | Narration generated from Draft 06 (see `offpage/reel/narration/final/now-003-world-in-five-001/`). The key was passed from `space-shorts/.env` through the child process environment only. |
