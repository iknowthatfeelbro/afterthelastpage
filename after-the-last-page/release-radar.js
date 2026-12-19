const usDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
});
function updateCountdowns() {
  const parts = Object.fromEntries(usDate.formatToParts(new Date()).map(({type, value}) => [type, value]));
  const today = Date.UTC(+parts.year, +parts.month - 1, +parts.day);
  for (const card of document.querySelectorAll('.release-grid .card')) {
    const date = card.querySelector('time').dateTime;
    const days = (Date.parse(date) - today) / 86400000;
    const badge = card.querySelector('.countdown');
    badge.textContent = days < 0 ? 'Listed release date has passed'
      : days === 0 ? 'Scheduled for today'
      : days === 1 ? '1 day to release' : `${days} days to release`;
    badge.hidden = false;
  }
}
updateCountdowns();
setInterval(updateCountdowns, 60000);
