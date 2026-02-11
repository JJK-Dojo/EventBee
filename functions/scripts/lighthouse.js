const lighthouse = require('lighthouse');
const chromeLauncher = require('chrome-launcher');
const fs = require('fs');

(async () => {
  const chrome = await chromeLauncher.launch({ chromeFlags: ['--headless'] });

  const options = { port: chrome.port, output: 'html' };
  const runnerResult = await lighthouse(
    'https://9000-firebase-bktill09febforpwa-1770736413212.cluster-edb2jv34dnhjisxuq5m7l37ccy.cloudworkstations.dev',
    options
  );

  // In a function, we might not want to write a file, but for script consistency we keep it.
  // fs.writeFileSync('lighthouse-report.html', runnerResult.report);

  console.log('Performance score:', runnerResult.lhr.categories.performance.score * 100);

  await chrome.kill();
})();
