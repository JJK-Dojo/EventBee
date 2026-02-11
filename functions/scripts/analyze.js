const results = require('../test-results.json');

let failed = 0;

results.suites.forEach(s =>
  s.specs.forEach(sp =>
    sp.tests.forEach(t => {
      if (t.status !== 'passed') failed++;
    })
  )
);

console.log('\n📊 TEST SUMMARY');
console.log('Failures:', failed);

if (failed > 0) {
  console.log('❌ Fix failing features first');
}

console.log('\n⚡ PERFORMANCE TIPS');
console.log('- Enable Firestore caching');
console.log('- Minify JS/CSS');
console.log('- Lazy load images');
console.log('- Use Workbox caching');
console.log('- Reduce bundle size');
