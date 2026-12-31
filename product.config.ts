/** Everything a product changes first. Safe to import anywhere: no secrets here. */
export type Limits = { members: number; storageMb: number } & Record<string, number>;
export type Plan = {
  id: string;
  name: string;
  /** Shown to buyers as a price a year. Stripe charges what its own price says, so make that one yearly. */
  monthly: number;
  yearly: number;
  currency: string;
  /** Name of the environment variable that holds the Stripe price id. */
  stripePriceEnv?: string;
  limits: Limits;
};

export const product = {
  name: "Backbearing",
  /** Short, lower case. Used for cookies and file names. */
  slug: "backbearing",
  port: 5249,
  trialDays: 45,
  /** What a new workspace gets during its trial, and what a sample workspace gets. */
  trial: { id: "trial", name: "Free trial", monthly: 0, yearly: 0, currency: "USD", limits: { members: 10, storageMb: 50, sites: 2 } } as Plan,
  plans: [
    { id: "site", name: "One site", monthly: 300, yearly: 3600, currency: "USD", stripePriceEnv: "STRIPE_PRICE_SITE", limits: { members: 10, storageMb: 200, sites: 1 } },
    { id: "group", name: "Up to five sites", monthly: 800, yearly: 9600, currency: "USD", stripePriceEnv: "STRIPE_PRICE_GROUP", limits: { members: 40, storageMb: 1000, sites: 5 } },
  ] as Plan[],
  uploads: {
    maxMb: 2,
    /** Checked against the bytes of the file, not its name. */
    types: ["application/pdf", "text/csv", "text/plain"],
  },
};
