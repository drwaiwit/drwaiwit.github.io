// =========================================================
// เชื่อมต่อ Firebase Online Leaderboard (Modular SDK v10+)
// ใช้ Firebase Authentication (Anonymous Sign-in) + Cloud Firestore
// =========================================================

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {
  getFirestore,
  collection,
  addDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

// =========================================================================
// >>> จุดใส่ค่า firebaseConfig ของคุณ <<<
// คัดลอกค่าจาก Firebase Console > Project Settings > Your apps (Web app)
// แล้วนำมาวางแทนที่ค่าตัวอย่างด้านล่างนี้
// =========================================================================
const firebaseConfig = {
  apiKey: 'AIzaSyDuM2i2043Z462seZmrMTAc2oTF0FIwsDg',
  authDomain: 'wwcgbubbleshooter.firebaseapp.com',
  projectId: 'wwcgbubbleshooter',
  storageBucket: 'wwcgbubbleshooter.firebasestorage.app',
  messagingSenderId: '517754438359',
  appId: '1:517754438359:web:4cfef29a9e96b871e12692',
};

const COLLECTION_NAME = 'leaderboard';
const LOCAL_STORAGE_KEY = 'bubble_shooter_demo_leaderboard_v1';

// ตรวจสอบว่าผู้ใช้ใส่ค่า firebaseConfig จริงแล้วหรือยัง
function isFirebaseConfigured() {
  return (
    firebaseConfig.apiKey &&
    !firebaseConfig.apiKey.startsWith('YOUR_') &&
    firebaseConfig.projectId &&
    !firebaseConfig.projectId.startsWith('YOUR_')
  );
}

class LeaderboardService {
  constructor() {
    this.isOnline = false;
    this.app = null;
    this.auth = null;
    this.db = null;
    this.currentUser = null;
    this.unsubscribe = null;
    this.listeners = new Set();
  }

  async init() {
    if (!isFirebaseConfigured()) {
      this.isOnline = false;
      this._notifyListeners(this._getLocalEntries(), 'offline');
      return { online: false };
    }

    try {
      this.app = initializeApp(firebaseConfig);
      this.auth = getAuth(this.app);
      this.db = getFirestore(this.app);

      // เข้าสู่ระบบแบบ Anonymous อัตโนมัติ
      onAuthStateChanged(this.auth, (user) => {
        this.currentUser = user;
      });
      await signInAnonymously(this.auth);

      this.isOnline = true;
      this._startRealtimeListener();
      return { online: true };
    } catch (err) {
      console.warn('ไม่สามารถเชื่อมต่อ Firebase ได้ สลับไปใช้โหมดออฟไลน์ชั่วคราว:', err);
      this.isOnline = false;
      this._notifyListeners(this._getLocalEntries(), 'error');
      return { online: false, error: err };
    }
  }

  _startRealtimeListener() {
    if (!this.db) return;
    const q = query(
      collection(this.db, COLLECTION_NAME),
      orderBy('score', 'desc'),
      limit(10)
    );

    this.unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const entries = snapshot.docs.map((doc) => {
          const data = doc.data();
          return {
            id: doc.id,
            name: String(data.name || 'ผู้เล่นปริศนา'),
            score: Number(data.score || 0),
            theme: String(data.theme || 'avengers'),
          };
        });
        this._notifyListeners(entries, 'online');
      },
      (err) => {
        console.error('เกิดข้อผิดพลาดในการรับข้อมูลตารางอันดับ:', err);
        this._notifyListeners(this._getLocalEntries(), 'error');
      }
    );
  }

  subscribe(callback) {
    this.listeners.add(callback);
    if (!this.isOnline) {
      callback(this._getLocalEntries(), 'offline');
    }
    return () => this.listeners.delete(callback);
  }

  _notifyListeners(entries, mode) {
    this.listeners.forEach((cb) => cb(entries, mode));
  }

  async submitScore({ name, score, theme }) {
    const cleanName = String(name || '').trim().slice(0, 24);
    const cleanScore = Math.max(0, Math.floor(Number(score) || 0));
    const cleanTheme = ['avengers', 'jla', 'eggs'].includes(theme) ? theme : 'avengers';

    if (!cleanName) {
      throw new Error('กรุณากรอกชื่อผู้เล่นก่อนบันทึกคะแนน');
    }

    if (this.isOnline && this.db) {
      if (!this.currentUser && this.auth) {
        const cred = await signInAnonymously(this.auth);
        this.currentUser = cred.user;
      }

      await addDoc(collection(this.db, COLLECTION_NAME), {
        name: cleanName,
        score: cleanScore,
        theme: cleanTheme,
        uid: this.currentUser ? this.currentUser.uid : 'anonymous',
        createdAt: serverTimestamp(),
      });
      return { savedOnline: true };
    }

    // โหมดออฟไลน์/ทดสอบในเครื่อง (ก่อนใส่ค่า firebaseConfig)
    const entries = this._getLocalEntries();
    entries.push({
      id: `local_${Date.now()}`,
      name: cleanName,
      score: cleanScore,
      theme: cleanTheme,
    });
    entries.sort((a, b) => b.score - a.score);
    const top10 = entries.slice(0, 10);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(top10));
    this._notifyListeners(top10, 'offline');
    return { savedOnline: false };
  }

  _getLocalEntries() {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, 10) : [];
    } catch {
      return [];
    }
  }
}

export const leaderboardService = new LeaderboardService();
