// Milestones in days -> reward name
const MILESTONES = [
  { days: 7, name: '7-Day Streak Badge' },
  { days: 30, name: '30-Day Streak Badge' },
  { days: 365, name: '365-Day Streak Badge' }
];

function isSameDay(d1, d2) {
  return d1.toDateString() === d2.toDateString();
}

function isYesterday(d1, d2) {
  const oneDay = 24 * 60 * 60 * 1000;
  const diff = d2.setHours(0,0,0,0) - d1.setHours(0,0,0,0);
  return diff === oneDay;
}

// Call this whenever a user completes a task
function updateStreak(user) {
  const today = new Date();
  const lastActive = new Date(user.lastActive);

  console.log('--- updateStreak debug ---');
  console.log('user.streak before:', user.streak);
  console.log('lastActive:', lastActive);
  console.log('today:', today);
  console.log('isSameDay:', isSameDay(lastActive, today));

  if (isSameDay(lastActive, today) && user.streak > 0) {
    console.log('Branch: same day + streak>0 -> no change');
    return user;
  }

  if (user.streak > 0 && isYesterday(new Date(user.lastActive), new Date())) {
    console.log('Branch: yesterday -> increment');
    user.streak += 1;
  } else {
    console.log('Branch: first time or broken -> reset to 1');
    user.streak = 1;
  }

  user.lastActive = today;

  MILESTONES.forEach(milestone => {
    const alreadyEarned = user.rewards.some(r => r.name === milestone.name);
    if (user.streak >= milestone.days && !alreadyEarned) {
      user.rewards.push({ name: milestone.name });
    }
  });

  console.log('user.streak after:', user.streak);
  console.log('--- end debug ---');

  return user;
}
module.exports = { updateStreak };