const QUOTES = [
  "Don't just tell us you studied. Tell us what you learned.",
  'Small, honest steps every day. That is how exams are won.',
  'One focused hour beats three distracted ones.',
  "You don't have to feel ready. You just have to start.",
  'Explain it simply, and you really know it.',
  'Consistency is louder than motivation.',
  "Today's revision is tomorrow's confidence.",
  'Your future self is grateful for what you study today.',
  'Hard topics get easier the second time. Keep going.',
  'Show up, write it down, and help someone else understand it.',
];

export function quoteFor(dateStr) {
  const n = dateStr.split('-').reduce((sum, part) => sum + Number(part), 0);
  return QUOTES[n % QUOTES.length];
}
