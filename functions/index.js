
const functions = require("firebase-functions");
const { exec } = require("child_process");
const admin = require("firebase-admin");
const fs = require("fs");
const path = require("path");

admin.initializeApp();
const bucket = admin.storage().bucket();

exports.runPortalTests = functions.runWith({ timeoutSeconds: 300 }).https.onCall(async (data, context) => {
  const timestamp = new Date().toISOString().replace(/:/g, '-');

  return new Promise((resolve, reject) => {
    // We execute `npm run qa` from within the `functions` directory.
    exec("npm run qa", { cwd: __dirname }, async (err, stdout, stderr) => {
      const reportDoc = {
        time: admin.firestore.FieldValue.serverTimestamp(),
        rawLog: stdout,
        errorLog: stderr,
        status: err ? 'Failure' : 'Success',
        playwrightReportUrl: null,
        lighthouseReportUrl: null,
      };

      if (err) {
        console.error("Error executing 'npm run qa':", stderr);
        // Save failure report and reject
        try {
            const docRef = await admin.firestore().collection("testReports").add(reportDoc);
            reject(new functions.https.HttpsError('internal', 'The QA script failed. Check the logs in the latest report.', { reportId: docRef.id }));
        } catch (firestoreErr) {
            reject(new functions.https.HttpsError('internal', 'The QA script failed and the report could not be saved.', firestoreErr));
        }
        return;
      }

      // Upload reports on success
      try {
        const playwrightReportPath = path.join(__dirname, 'playwright-report', 'index.html');
        const lighthouseReportPath = path.join(__dirname, 'lighthouse-report.html');

        // Check if files exist before uploading
        if (fs.existsSync(playwrightReportPath)) {
            const [file] = await bucket.upload(playwrightReportPath, {
                destination: `reports/playwright-${timestamp}.html`,
                public: true,
            });
            reportDoc.playwrightReportUrl = file.publicUrl();
        }

        if (fs.existsSync(lighthouseReportPath)) {
            const [file] = await bucket.upload(lighthouseReportPath, {
                destination: `reports/lighthouse-${timestamp}.html`,
                public: true,
            });
            reportDoc.lighthouseReportUrl = file.publicUrl();
        }
        
        // Save the result to Firestore
        const docRef = await admin.firestore().collection("testReports").add(reportDoc);
        console.log("Test report saved with ID: ", docRef.id);
        resolve({ 
            success: true, 
            reportId: docRef.id,
            playwrightReportUrl: reportDoc.playwrightReportUrl,
            lighthouseReportUrl: reportDoc.lighthouseReportUrl,
        });

      } catch (uploadOrDbError) {
          console.error("Error uploading reports or saving to Firestore:", uploadOrDbError);
          // Try to save what we have, even if upload failed
          await admin.firestore().collection("testReports").add(reportDoc);
          reject(new functions.https.HttpsError('internal', 'Tests ran, but failed to upload reports or save details.', uploadOrDbError));
      }
    });
  });
});
