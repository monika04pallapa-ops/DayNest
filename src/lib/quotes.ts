export const DAILY_QUOTES = [
  {
    quote: 'Small consistent steps taken daily quietly build extraordinary futures.',
    author: 'DayNest Daily Reflection',
  },
  {
    quote: 'You do not have to finish the whole mountain today—just take the next clear step.',
    author: 'DayNest Daily Reflection',
  },
  {
    quote: 'Discipline is simply choosing what you want most over what feels easy right now.',
    author: 'DayNest Daily Reflection',
  },
  {
    quote: 'Progress is rarely loud. Most growth happens in quiet, focused twenty-minute blocks.',
    author: 'DayNest Daily Reflection',
  },
  {
    quote: 'Every expert programmer once stared at a blank screen and wondered where to begin.',
    author: 'DayNest Daily Reflection',
  },
  {
    quote: 'Rest when you need to, reset without guilt, and begin again tomorrow.',
    author: 'DayNest Daily Reflection',
  },
  {
    quote: 'Clarity comes from action. Write one note, solve one problem, check off one habit.',
    author: 'DayNest Daily Reflection',
  },
];

export const DAILY_AFFIRMATIONS = [
  'I am capable of learning complex things one step at a time.',
  'My consistency matters more than perfection today.',
  'I honor my time, protect my focus, and celebrate steady growth.',
  'Challenges in my learning journey are proof that I am expanding my skills.',
  'Today I show up for my goals with calm energy and self-kindness.',
  'Every habit I keep is a promise I keep to my future self.',
  'I am building a life and mind I am proud of, one day at a time.',
];

export function getQuoteOfTheDay(offset = 0) {
  const dayIndex = Math.floor(Date.now() / (1000 * 60 * 60 * 24)) + offset;
  return DAILY_QUOTES[((dayIndex % DAILY_QUOTES.length) + DAILY_QUOTES.length) % DAILY_QUOTES.length];
}

export function getAffirmationOfTheDay(offset = 0) {
  const dayIndex = Math.floor(Date.now() / (1000 * 60 * 60 * 24)) + offset;
  return DAILY_AFFIRMATIONS[
    ((dayIndex % DAILY_AFFIRMATIONS.length) + DAILY_AFFIRMATIONS.length) % DAILY_AFFIRMATIONS.length
  ];
}
