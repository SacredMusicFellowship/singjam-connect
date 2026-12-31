// Limits how many catalogue pages one address can open, so a scraper can't overload the
// database (ENG-303). Netlify counts requests and answers 429 over the limit, before this
// function, the cache or the page runs. The function itself does nothing: returning nothing
// lets the request carry on to the page as usual.
//
// 120 pages in 3 minutes leaves room for a room full of people sharing one venue's Wi-Fi,
// who all count as one address: about 40 people opening 3 songs each. Raise it before an
// event much bigger than that. 180 seconds is the longest window Netlify allows.
//
// All the paths share one count. Set, jam, ticket and sign-in pages are left out on purpose.
// apps/web/catalogueRateLimit.test.ts fails when a new kind of catalogue page isn't listed.
export default function catalogueRateLimit() {}

export const config = {
  path: [
    "/artists/*",
    "/communities/*",
    "/cultures/*",
    "/forms/*",
    "/genres/*",
    "/languages/*",
    "/modes/*",
    "/occasions/*",
    "/people/*",
    "/prayers/*",
    "/rhythms/*",
    "/scripture/*",
    "/shows/*",
    "/songs/*",
    "/texts/*",
    "/themes/*",
    "/tunes/*",
  ],
  onError: "bypass",
  rateLimit: {
    windowLimit: 120,
    windowSize: 180,
    aggregateBy: ["ip", "domain"],
  },
};
