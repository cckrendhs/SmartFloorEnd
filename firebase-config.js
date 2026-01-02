// Firebase 配置檔案範本
// Firebase Configuration Template
// 
// 使用說明：
// 1. 複製此檔案並重新命名為 firebase-config.js
// 2. 將下方的佔位符號替換為您的實際 Firebase 專案資訊
// 3. firebase-config.js 已加入 .gitignore，不會被推送到 Git
//
// Instructions:
// 1. Copy this file and rename it to firebase-config.js
// 2. Replace the placeholders below with your actual Firebase project information
// 3. firebase-config.js is included in .gitignore and won't be pushed to Git

const firebaseConfig = {
    apiKey: "AIzaSyBoLxigUmAC6oOJWCWESSN9GJYOl1cTfwY",
    authDomain: "smart-floor-mat.firebaseapp.com",
    databaseURL: "https://smart-floor-mat-default-rtdb.firebaseio.com",
    projectId: "smart-floor-mat",
    storageBucket: "smart-floor-mat.firebasestorage.app",
    messagingSenderId: "854162617207",
    appId: "1:854162617207:web:4e356938ef597628946772"
};
// 讓其他前端 script 可以穩定取得（window 層級）
window.firebaseConfig = firebaseConfig;