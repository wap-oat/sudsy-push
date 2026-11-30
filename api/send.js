const admin = require('firebase-admin');

const serviceAccount = JSON.parse(process.env.FIREBASE_KEY);

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

  const { customerEmail, orderNo, newStatus, broadcastAnnouncement, adminNewOrder } = req.body;

  try {
    // 1. NEW ORDER ALERT FOR ADMINS
    if (adminNewOrder) {
      await admin.messaging().send({
        topic: 'admins',
        notification: { 
            title: "New Laundry Order! 🧺", 
            body: adminNewOrder 
        }
      });
      return res.status(200).json({ success: true });
    }

    // 2. BROADCAST TO CUSTOMERS
    if (broadcastAnnouncement) {
      await admin.messaging().send({
        topic: 'all_customers',
        notification: { 
            title: "Sudsy Announcement", 
            body: broadcastAnnouncement 
        }
      });
      return res.status(200).json({ success: true });
    }

    // 3. SINGLE ORDER STATUS UPDATE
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
}const admin = require('firebase-admin');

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
    // 1. BROADCAST TO TOPIC (Fixes the announcement issue)
    if (broadcastAnnouncement) {
      const message = {
        topic: 'all_customers',
        notification: { 
            title: "Sudsy Announcement", 
            body: broadcastAnnouncement 
        }
      };
      
      await admin.messaging().send(message);
      return res.status(200).json({ success: true, message: "Broadcasted to topic" });
    }

    // 2. SINGLE ORDER UPDATE (Already working, kept as is)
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
