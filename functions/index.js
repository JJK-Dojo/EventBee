const functions = require("firebase-functions");
const { exec } = require("child_process");
const admin = require("firebase-admin");

admin.initializeApp();

exports.runPortalTests = functions.https.onCall(async (data, context) => {
  const timestamp = new Date().toISOString();

  return new Promise((resolve, reject) => {
    // We execute `npm run qa` from within the `functions` directory.
    // All required scripts and configs must be inside the `functions` folder.
    exec("npm run qa", { cwd: __dirname }, (err, stdout, stderr) => {
      if (err) {
        console.error("Error executing 'npm run qa':", stderr);
        // Reject the promise with a structured error for the client
        return reject(new functions.https.HttpsError('internal', 'The QA script failed to execute.', stderr));
      }

      const result = {
        time: timestamp,
        log: stdout,
        stderr: stderr // Also log stderr in case of non-fatal warnings
      };

      // Save the result to Firestore
      admin.firestore()
        .collection("testReports")
        .add(result)
        .then((docRef) => {
          console.log("Test report saved with ID: ", docRef.id);
          resolve({ success: true, reportId: docRef.id });
        })
        .catch(firestoreErr => {
          console.error("Error saving test report to Firestore:", firestoreErr);
          // Reject with a structured error
          reject(new functions.https.HttpsError('internal', 'Failed to save the test report to the database.', firestoreErr));
        });
    });
  });
});
