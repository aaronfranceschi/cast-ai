/**
 * Source of truth for `marketing-analytics-saas-walkthrough.json` transcript:
 * paste `MM:SS text...` blocks into `raw`, then run:
 *   node scripts/build-marketing-transcript.mjs
 * Writes `src/data/episodes/marketing-analytics-saas-walkthrough.json` (Loom-style segments).
 */

import { writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const __dirname = dirname(fileURLToPath(import.meta.url))

const raw = `
00:00 Hello, my name is Sergio and I help direct-to-consumer brands, mainly using Shopify, with their paid advertising. And in this video I want to go over the custom sheets that me and my team created.
00:18 And this is something that I want to create in its own software. Thank you Uh, think of it as just an agency owner that has Shopify brands that manages Facebook ads and Google ads, uh, being able to choose from multiple clients and then having these type of reports, which I will be going over in just
00:41 a bit. In the beginning, I just want to start simple just for, uh, me and my clients. And eventually I do want to have it as some type of SaaS product for other brand owners slash agency owners to take advantage of this, because it helps a lot when it comes to performance, um, marketing decisions.
01:07 Uh, so with that said, let me just jump right in so you can see. Well, how this looks like. So the first report here is a month to date sheet where it just does the pacing of, uh, of the budget and how much is projected to spend by the end of the month.
01:29 So this automatically just does month to date. You see right here spent today is $2,000 between Google and Meta. And sometimes it'll be like Bing ads or something else and we'll add it in there so it could do all spent to date.
01:48 Then we have our own, um, monthly budget, whatever it is. We'll have a sheet or tab down below where we set the budgets on a monthly basis for both platforms.
02:00 And then we have the month-to-date average daily spend, which it gets the average of both platforms. And then there's the projected end-of-month, um, spend.
02:16 We also have, uh, Shopify connected here. So we can see the revenue, uh, month-to-date. We could see that this is a target that we set, that we just put in here, was the target for the month.
02:31 And then we have the month-to-date average daily revenue. And then that gets us, uh, you know, uh, projected end-of-month revenue, which could fluctuate based on if we increase budget or if we decrease budget.
02:45 And then we got, uh, pacing over under budget percentage here. And the same thing with, uh, over or under budget pacing.
02:52 Uh, another tab that we have here is just the breakdown of every single month. January, February, March, April, how much we spend on Facebook, how much we spend on Google, the total spend, and the Shopify revenue.
03:09 And then we calculate the MER for that entire month. Now this updates every single month, so we're in May now, uh, once it hits June, this resets and it starts from the 1st of June all the way to the end of June and it updates every, uhm, every day.
03:27 Now sometimes I have to kind of reset it. This is, uhm, connected with P***************. So, P***************. Next is the third-party software that I use to connect all the softwares, which the main ones are MetaAds, GoogleAds, and Shopify.
03:49 So I have the unlimited plan paid like around $130 a month. Now I want to figure out how we could set it up on its own, you know, uh, hosting or how we could connect everything.
04:03 So, you know, eventually one day if I were to get, uh, members that they could connect to their Facebook ads or Google ads.
04:13 Um, I believe I, I, uh, I will go over the setup that I'm thinking of the tech stack and, um, maybe with your expertise, you could tell me what's the best approach.
04:27 But this is the first sheet. Uh, I think it's very important to understand when a client or a brand wants to understand how much is they projected to, uh, spend by the month and how much are they projected to make by the end of the month.
04:43 Uh, I think those are two very performance driven, um, targets. And then also having the historical monthly, just overall spend, so we could see high level every single month, we have a, uh, a tab for budgets on the month, the month basis, we will adjust it based on, you know, last year's, um, you know
05:10 , uh, if there's any seasonality, maybe there's some months that we increase the budget, so we'll have a higher number, and then we have tabs, where we could see every single day how much it's, um, it's spent, and I think this is just good to see like if there's any days where Google has spent a lot 
05:29 more, same thing with Facebook, same thing with Shopify sales and this is just a configuration. Alright, the next sheet is the ROAS summary slash MAR, um, like report, so basically it just gives me, it pulls the data from meta, and I have the dates here, I could just put whatever dates I want, so from
05:59 the 1st of April to, uh, the 23rd, and then all these numbers change, got the total spend from meta, total revenue from meta, all being pulled from meta, ROAS is just, um, calculated from total revenue divided by total spend, same thing with Google ads, and then we have total spend on, on ads, Google
06:20 and meta, and then we pull the total Shopify revenue, So, thank we get the MER for whatever date range we put here.
06:30 Then we have contribution margin, so the contribution margin, we have whatever the product is on the right hand side here, and then the COGS, the cost of goods, put $69 for this product, there's only one product for this brand, but there's other brands that have multiple products.
06:49 And, you know, that could be, like, in a separate sheet where we track, uhm, the, the COGS for, like, each product, and so I'm not sure how the best setup would be, but this is the main dashboard that I have, that I would like to have it in its own pretty, uh, UI, Bye.
07:13 I, uhm, design, uhm, where people could just go with any client and just go through this like this. So the contribution margin, the way it works is it just does, uhm, the total Shopify revenue and it subtracts the, uhm, the, the cost of all the products, whatever the, whatever it's sold.
07:37 So. It pulls directly from Shopify, so if there was, you know, 20 orders between the first and the 23rd, it multiplies that by the cost of goods, which is $69, and then it gets all the costs there, and then that's how it gets the contribution margin by subtracting that revenue by the COGS, and then there's
07:57 a contribution percentage, product costs. you Product cost is just basically this number, fixed cost, which adjusts based on the time range, and the fixed cost, I put its own tab, I just put $3,000, you know, whatever the management is, to, uhm, whatever cost the business has, and it will adjust based
08:20 on the time range, and then that's how I get total profit. So this is a very important part, calculating the total profit.
08:25 Seeing the different dates, uh, I think this is very important for, like, a brand owner or an agency to measure, and eventually, I would want to evolve this a little bit better, have AI give recommendations, come up with reports, but this is, uh, a simple, kind of like a dashboard that I want to create
08:51 as a software, just a lot prettier. Uh, so I will attach these sheets in a document and for you to take a look at the formulas, uh, but essentially, I wanted this main, uh, month-to-date dashboard, and then I want this summary report for ROAS and MER and contribution margin.
09:13 Fixed costs and total profits where I have the ability to change the date range to whatever I want. And maybe add some other, um, you know, um, design here that could look good with these numbers here.
09:34 I did try to create it with Claude. Um, it doesn't look the greatest, but it did it pretty quickly. Uh, the only thing is I couldn't connect Shopify, but I'm using Windsor.ai and Claude, it connected to my Google ads, it connected to Meta ads.
09:52 And I could just choose the date range, just similar how I just showed you. Legacy Total Spend, Attributed Revenue, ROAS, Firmware.
10:02 We're both Meta and Google. Then I could see the MER and then I could see the profit and everything. If I put the product costs, um, I could see the pacing.
10:11 It's not perfect here. Um, and then I have this manual side here where I could add the Shopify revenue, which like I said, I want all of this automatic.
10:20 Uh, so let me know if this is something that's doable. What we need, I was asking AI, like what we need for something like this.
10:32 And the tech stack was here somewhere. Let me So cloud storage. So month one set up off database, stripe billing, let people sign up.
10:50 Sign up free manually. This is like if I were to do it, you know, as a SaaS product, build a Shopify OAuth to revenue pools automatically.
11:00 We could also have it as a Shopify and the Shopify app store. That would be interesting. Uh, let me see here.
11:14 I gave it context. So this is what people need. They need user authentication. People need accounts, login, password reset sessions.
11:24 This is solved by Superbase or Clerk, so I could get either one of those if that's something that we need to do.
11:34 Per user data connections, I'm using Windsor, EveryPayInCount, and customer needs to connect their own Google Ads, et cetera. That means OAuth flows.
11:44 Connect your meta account buttons. Windsor actually has a reseller embed model. Not sure how that works, but maybe we could set connect Windsor.
11:55 I just want to do it, like, where it could handle, let's just say, 50 members, at least. A real database, uhm, so, real product needs a cloud database, Superbase is the easiest, and then billing is like, Stripe, and then the hosting.
12:14 Uh, Versal? Versal might be the one. Okay, so, hopefully I was clear enough on what I'm looking for, and how these reports work.
12:26 I'm a performance marketer, built this custom solution, and I want to translate it into a easy-to-navigate, uh, like, SaaS product.
12:40 That's essentially what I'm looking for.
`.trim()

function parseTimecode(tc) {
  const [mm, ss] = tc.split(":").map((x) => parseInt(x, 10))
  return mm * 60 + ss
}

const re = /(\d{2}:\d{2})\s+/g
const matches = [...raw.matchAll(re)]
const points = matches.map((m) => ({
  timecode: m[1],
  startSeconds: parseTimecode(m[1]),
  index: m.index,
}))

const segments = []
for (let i = 0; i < points.length; i++) {
  const start = points[i].startSeconds
  const textStart = points[i].index + points[i].timecode.length + 1
  const textEnd = i + 1 < points.length ? points[i + 1].index : raw.length
  let text = raw.slice(textStart, textEnd).replace(/\s+/g, " ").trim()
  const endSeconds = i + 1 < points.length ? points[i + 1].startSeconds : start + 25
  segments.push({ startSeconds: start, endSeconds, text })
}

/** Match `public/videos/marketing-analytics-saas-walkthrough.mp4` duration (12:41). */
const MARKETING_VIDEO_END_SECONDS = 12 * 60 + 41
if (segments.length > 0) {
  const last = segments[segments.length - 1]
  if (last.endSeconds > MARKETING_VIDEO_END_SECONDS) {
    last.endSeconds = Math.max(
      MARKETING_VIDEO_END_SECONDS,
      last.startSeconds + 0.05
    )
  }
}

const episode = {
  id: "marketing-analytics-saas-walkthrough",
  title: "Shopify paid ads: custom sheets walkthrough (Sergio)",
  videoUrl: "/videos/marketing-analytics-saas-walkthrough.mp4",
  transcriptStatus: "success",
  summary: [
    "Sergio helps DTC Shopify brands with paid ads and walks through custom spreadsheet reports his team built for pacing, spend, and revenue.",
    "Month-to-date sheet: spend today across Google/Meta (and Bing), monthly budgets, average daily spend, projected end-of-month spend, Shopify MTD revenue, targets, pacing over/under.",
    "Another tab breaks down each calendar month (Facebook, Google, total spend, Shopify revenue) and MER; data connects via a third-party connector to Meta, Google Ads, and Shopify.",
    "ROAS/MER summary with flexible date ranges; contribution margin uses COGS per product, fixed costs tab, and total profit—goal is a prettier standalone SaaS UI.",
    "He tried a Claude + Windsor.ai prototype (Shopify still manual); discusses auth (Supabase/Clerk as spoken), OAuth, Stripe, hosting (Vercel as “Versal”), Shopify OAuth, and app store possibilities.",
  ],
  transcript: segments,
}

const outPath = join(
  __dirname,
  "..",
  "src",
  "data",
  "episodes",
  "marketing-analytics-saas-walkthrough.json"
)
writeFileSync(outPath, JSON.stringify(episode, null, 2))
console.error("Wrote", outPath, "(" + segments.length + " segments)")
