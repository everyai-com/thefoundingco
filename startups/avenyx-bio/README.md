# Avenyx Bio: TFC diligence folder

**Company:** Avenyx Bio, which makes native Type I collagen in about 6 hours from slaughterhouse by-products. Solo founder Parth Shinde (BITS Pilani Goa). In TFC's Assembly programme, raising a USD 1.3M pre-seed with a USD 150k first step.
**Prepared:** 17 Dec 2026 by an agent from public sources (Exa search, about USD 0.49 spent). Nobody was contacted. The data room itself is **not** in this repo.

## Summary
The founder and most of the people named are real, and many have relevant roles. Tvashtr Biotech, the Haus Fund backing, the CellHaus residency and the Mirai Tech City cohort place all check out. Lab collagen prices back up the data room's price gap.
The weak spots are the **science claim** (47 °C), the **independence of the LOIs**, a **round-size mismatch** (USD 500k on Haus's page vs USD 1.3M to TFC), a **possible fourth Tvashtr co-founder** missing from the data room, and several founder credentials (EV grant, patents, award win) that can't be checked publicly.
**Call: Maybe.** A small first tranche is fine if the conditions in [diligence-like-yc.md](diligence-like-yc.md) are met; the full USD 1.3M is not justified yet.

## Top findings
1. **The melt-temperature claim is contradicted.** Avenyx's own evidence page says ~45 °C is a visual onset estimate from 5 °C CD steps and that no fitted melting temperature is reported. The 47 °C figure isn't backed by their own data, and Dr Abhishek Jalan (Bayreuth, collagen-folding PI) has challenged it.
2. **The round size doesn't match.** Haus Fund's portfolio page says Avenyx is "Raising $500k for 12 months, to a paid supply agreement"; TFC was pitched USD 1.3M.
3. **The LOIs are not independent.**
   - Two signers (Mandal, M. Chaubey) are advisors.
   - Two are cohort peers: Muse Bio from Mirai Cohort 0, and Zyogen's founder, who is an Emergent Ventures India grantee.
   - One is from BITS Goa, the founder's own institute.
   - **"RSM Centre Varanasi" and Dr Yamini Chaubey could not be found.** We found no evidence of a relation between Yamini and Manish Chaubey; only the surname is shared, so none is asserted.
4. **The cap table needs checking.** Tvashtr co-founders are Yash Saini and Shounak Amit Bhattacharya. YourStory (Aug 2025) also names **Nidhish Nagar** as a co-founder/director, and he isn't in the data room.
5. **Some credentials are unverified (not contradicted):** the EV $15k grant, the five provisional patents (202511012115), the ₹6L and ₹4L amounts, and the Japan Landing Award win. Dr Manish Chaubey's Brown postdoc appears to have ended in 2025.

## Claim verdicts (short)
See [claims-check.md](claims-check.md) for all 24.
- **Verified:** Tvashtr company and date, Haus portfolio listing, CellHaus/Mirai cohort, lab price range.
- **Plausible:** age 19 at founding, MSc, NSRCEL, Geltor and Impossible Fibers talks.
- **Unverified:** EV grant, patents, grant amounts, award win, 6 h process, USD 3.68/g cost, Charité, Manipal, 1517, RSM, Yamini Chaubey, Loren F.
- **Contradicted or inconsistent:** 47 °C Tm, round size.

## Top diligence questions for the founder
1. Send the raw CD and DSC data. Is there a fitted Tm, and how was 47 °C derived?
2. Which is the current round: USD 500k (Haus page) or USD 1.3M? What did Haus invest, and on what terms?
3. What is Nidhish Nagar's equity history in Tvashtr? Are the Yash and Shounak exits signed?
4. Who owns the collagen IP: Avenyx, Tvashtr or BITS? Is the provisional 202511012115 on collagen or diagnostics? Please send the filing receipts.
5. Please send the Emergent Ventures award email and the SISFS and NSRCEL sanction letters.
6. What are the full name, address and CDSCO/ethics registration of "RSM Centre, Varanasi"? How did you meet Dr Yamini Chaubey?
7. Who is Loren F.? (Full name and LinkedIn.)
8. Is there a paid pilot or PO from Geltor or Impossible Fibers? What volumes and price?
9. What are the inputs to the USD 3.68/g model (scale, yield, QC, sterility, BSE sourcing)?
10. Who is the first technical hire (bioprocess and QA)?

## Folder contents
- [claims-check.md](claims-check.md): claim → evidence → verdict table
- [diligence-like-yc.md](diligence-like-yc.md): YC/VC-style memo and call
- [market-tam.md](market-tam.md): price check, TAM/SAM, bottom-up SOM
- [competitors.md](competitors.md): landscape with funding
- `people/`: one file per person (24)
- `orgs/`: one file per organisation (13)

## Template for future TFC startups
Each startup gets `startups/<slug>/` with this layout:
```
startups/<slug>/
  README.md              summary, verdicts, top questions, call
  claims-check.md        claim | evidence | verdict (verified/plausible/unverified/contradicted)
  diligence-like-yc.md   founder, problem, why now, market, competition, moat, traction, risks, call
  market-tam.md          price/TAM check + bottom-up 3-year SOM
  competitors.md         landscape with public funding
  people/<person-slug>.md  role, links, relevant work, stated link, check, conflicts, sources
  orgs/<org-slug>.md       what it is, link to startup, verdict, sources
```
Rules: public sources only; cite URLs; keep "not found" separate from "contradicted"; never assert a relationship without evidence; never commit the data room or API keys.
