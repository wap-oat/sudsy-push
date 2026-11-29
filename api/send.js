const admin = require('firebase-admin');

const serviceAccount = JSON.parse(process.env.FIREBASE_KEY);

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

  const { customerEmail, orderNo, newStatus, broadcastAnnouncement } = req.body;

  try {
    // 1. BROADCAST TO ALL USERS
    if (broadcastAnnouncement) {
      const usersSnapshot = await admin.firestore().collection('users').get();
      const tokens = [];
      usersSnapshot.forEach(doc => {
          const t = doc.data().fcmToken;
          if (t) tokens.push(t);
      });
      
      // Send to each user individually to prevent one bad token from failing the whole batch
      for (const token of tokens) {
          try {
              await admin.messaging().send({
                  token: token,
                  notification: { title: "Sudsy Announcement", body: broadcastAnnouncement }
              });
          } catch (err) {
              console.log("Error sending to token:", token, err.message);
          }
      }
      return res.status(200).json({ success: true, message: "Broadcasted to " + tokens.length + " users" });
    }

    // 2. SINGLE ORDER UPDATE
    const db = admin.firestore();
    const userDoc = await db.collection('users').doc(customerEmail).get();
    const token = userDoc.data()?.fcmToken;

    if (!token) return res.status(404).json({ error: 'No FCM token found' });

    await admin.messaging().send({
      token: token,
      notification: { 
          title: "Laundry Update",
          body: `Order #${orderNo} is now ${newStatus}!`
      }
    });

    return res.status(200).json({ success: true });
  } catch (error) {
    console.log("Vercel Server Error:", error);
    return res.status(500).json({ error: error.message });
  }
}
