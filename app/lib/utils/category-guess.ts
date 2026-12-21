import { TransactionType } from "@/app/generated/prisma";

type Guess = { type: TransactionType; category: string };

const { NEEDS, WANTS } = TransactionType;

// Names of the default categories. The first match wins, so specific words come before general ones.
const RULES: [RegExp, TransactionType, string][] = [
  [/\b(uber eats|doordash|skip ?the ?dishes)\b/, WANTS, "Restaurants/Takeaway"],
  [/\b(starbucks|tim hortons|blenz|jj bean|waves|coffee|cafe|espresso)\b/, WANTS, "Coffee"],
  [/\b(save on foods|safeway|superstore|no frills|walmart|costco|whole foods|t t supermarket|h mart|iga|thrifty foods|loblaws|sobeys|freshco|buy low|persia foods|supermarket|grocery|market)\b/, NEEDS, "Groceries"],
  [/\b(translink|compass|bc transit|uber|lyft|evo car|modo|shell|chevron|esso|petro canada|parking|paybyphone|easypark|impark|taxi)\b/, NEEDS, "Transportation"],
  [/\b(shoppers drug mart|london drugs|rexall|pharmasave|pharmacy|clinic|dental|dentist|physio)\b/, NEEDS, "Health"],
  [/\b(rogers|telus|bell|fido|koodo|freedom mobile|virgin plus|public mobile|lucky mobile)\b/, NEEDS, "Phone Bill"],
  [/\b(bc hydro|fortisbc)\b/, NEEDS, "Utilities"],
  [/\bicbc\b/, NEEDS, "Insurances"],
  [/\b(7 eleven|circle k|convenience)\b/, WANTS, "Snacks/Convenience"],
  [/\b(steam|playstation|nintendo|xbox|epic games)\b/, WANTS, "Games"],
  [/\b(netflix|spotify|disney|apple com bill|youtube|crave|openai|anthropic|github)\b/, WANTS, "Subscriptions"],
  [/\b(cineplex|cinema|landmark|theatre|gym|fitness|bowling)\b/, WANTS, "Leisure/Hobbies"],
  [/\b(barber|salon|sephora|spa)\b/, WANTS, "Personal Care"],
  [/\b(air canada|westjet|flair|airbnb|booking com|expedia|hotel|hostel)\b/, WANTS, "Travel"],
  [/\b(mcdonald s|a w|subway|wendy s|burger king|kfc|chipotle|white spot|cactus club|earls|freshslice|pizza|sushi|ramen|pho|grill|restaurant|kitchen|bistro|burger|bakery|pub)\b/, WANTS, "Restaurants/Takeaway"],
  [/\b(amazon|indigo|ndigo|best buy|ikea|winners|h m|zara|uniqlo|dollarama|canadian tire|home depot|apple store|nike|sport chek)\b/, WANTS, "Shopping"],
];

/** A first suggestion for a store the user has never categorized. Always shown for confirmation. */
export function guessCategory(storeKey: string): Guess | null {
  const rule = RULES.find(([pattern]) => pattern.test(storeKey));
  return rule ? { type: rule[1], category: rule[2] } : null;
}
