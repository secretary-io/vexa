/**
 * Host a meeting and auto-admit bots.
 *
 * Usage: node host-meeting.js [--platform google_meet|teams] [--meeting-url URL]
 *
 * If no meeting URL: creates a new Google Meet via meet.new
 * If meeting URL provided: joins that meeting as host
 *
 * Stays running and auto-admits any bot that appears in lobby.
 * Ctrl+C to stop.
 */

const { chromium } = require('playwright');

const CDP_URL = process.env.CDP_URL || 'http://localhost:9222';
const POLL_INTERVAL = 500; // Check for bots every 500ms — admit FAST

async function main() {
  const args = process.argv.slice(2);
  let meetingUrl = null;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--meeting-url' && args[i+1]) meetingUrl = args[i+1];
  }

  console.log(`Connecting to CDP at ${CDP_URL}...`);
  const browser = await chromium.connectOverCDP(CDP_URL);
  const ctx = browser.contexts()[0];
  const page = ctx.pages()[0] || await ctx.newPage();

  // Create or join meeting
  if (!meetingUrl) {
    console.log('Creating new Google Meet...');
    await page.goto('https://meet.new', { waitUntil: 'networkidle', timeout: 30000 });

    for (let i = 0; i < 15; i++) {
      const m = page.url().match(/meet\.google\.com\/([a-z]{3}-[a-z]{4}-[a-z]{3})/);
      if (m) {
        meetingUrl = page.url();
        console.log(`MEETING:${meetingUrl}`);
        console.log(`CODE:${m[1]}`);
        break;
      }
      await page.waitForTimeout(1000);
    }

    // Dismiss dialogs
    try { await page.locator('button:has-text("Got it")').click({ timeout: 2000 }); } catch {}
  } else {
    console.log(`Joining ${meetingUrl}...`);
    await page.goto(meetingUrl, { waitUntil: 'load', timeout: 30000 });
  }

  console.log('Host in meeting. Starting auto-admit watcher...');

  let admitCount = 0;

  // Poll for bots in lobby and admit them
  const admitLoop = setInterval(async () => {
    try {
      const admitted = await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        const admitBtn = buttons.find(b => b.textContent.includes('Admit'));
        if (admitBtn) {
          admitBtn.click();
          return admitBtn.textContent.trim();
        }
        return null;
      });

      if (admitted) {
        admitCount++;
        console.log(`ADMITTED #${admitCount}: ${admitted}`);
      }
    } catch (e) {
      // Page may be navigating, ignore
    }
  }, POLL_INTERVAL);

  // Keep alive until Ctrl+C
  console.log('Auto-admitting bots. Press Ctrl+C to stop.');

  process.on('SIGINT', async () => {
    console.log(`\nStopping. Admitted ${admitCount} bots total.`);
    clearInterval(admitLoop);
    await browser.close();
    process.exit(0);
  });

  // Keep process alive
  await new Promise(() => {});
}

main().catch(e => {
  console.error('ERROR:', e.message);
  process.exit(1);
});
