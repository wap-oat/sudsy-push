const admin = require('firebase-admin');

// This tells the server to use the secret key you will paste into Vercel later
const serviceAccount = JSON.parse(process.env.FIREBASE_KEY);

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

  const { customerEmail, orderNo, newStatus } = req.body;

  try {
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
    return res.status(500).json({ error: error.message });
  }
}
