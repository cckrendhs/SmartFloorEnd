(function() {
  const CLIENT_ID = 'client_' + Math.random().toString(36).slice(2, 9);
  const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  


  // --- Firebase 管理類別 (支援原有的 Avatar 更新與地墊監聽) ---
  class FirebaseManager {
    constructor() {
      this.db = null;
      this.ready = false;
      this.listener = null;
    }

    init() {
      try {
        if (!firebase.apps.length) {
          firebase.initializeApp(window.firebaseConfig || {});
        }
        this.db = firebase.database();
        this.ready = true;
        console.log('Firebase 系統已啟動');
        return true;
      } catch (err) {
        console.warn('Firebase 尚未就緒', err);
        return false;
      }
    }

    setAvatar(pos) {
      if (this.ready) this.db.ref('avatar').set({ ...pos, client: CLIENT_ID });
    }

    // 開始監聽地墊 (GroupId: 1)
    startMatListening(onMatTrigger) {
      if (!this.ready) return;
      const matRef = this.db.ref('mat_presses');
      this.listener = matRef.orderByChild('groupId').equalTo(1).limitToLast(1).on('child_added', (snapshot) => {
        const data = snapshot.val();
        if (data && data.matNumber >= 1 && data.matNumber <= 9) {
          onMatTrigger(data.matNumber);
        }
      });
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    const fb = new FirebaseManager();
    fb.init();

    const gridEl = document.getElementById('grid');
    const avatar = document.getElementById('avatar');
    const msgEl = document.getElementById('msg');
    const rowsInput = document.getElementById('rows');
    const colsInput = document.getElementById('cols');
    
    let obstacleMode = false;
    let setMode = null; 
    let avatarPos = { r: 0, c: 0 };
    let isMoving = false;
    let currentTab = 'gridTab'; 
    
    const obstacles = new Set();
    const targets = { leave: null, toilet: null, kitchen: null }; 

    // --- 地墊座標映射表 (將 1-9 號對應到 8x8 網格的特定位置) ---
    // 你可以根據地墊在房間的實際擺放位置修改這些 r (列) 和 c (欄)
    const matMapping = {
      1: {r: 1, c: 1}, 2: {r: 1, c: 4}, 3: {r: 1, c: 6},
      4: {r: 4, c: 1}, 5: {r: 4, c: 4}, 6: {r: 4, c: 6},
      7: {r: 6, c: 1}, 8: {r: 6, c: 4}, 9: {r: 6, c: 6}
    };

    // 啟動地墊監聽
    fb.startMatListening((num) => {
      const pos = matMapping[num];
      if (pos) {
        const cell = document.querySelector(`.cell[data-r="${pos.r}"][data-c="${pos.c}"]`);
        if (cell) {
          console.log(`地墊 ${num} 觸發點擊位置: [${pos.r}, ${pos.c}]`);
          cell.classList.add('mat-pressed'); // 視覺反饋特效
          cell.click(); // 觸發原本的點擊邏輯
          setTimeout(() => cell.classList.remove('mat-pressed'), 500);
        }
      }
    });

    // --- Tab 切換 ---
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabPanes = document.querySelectorAll('.tab-pane');

    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        tabBtns.forEach(b => b.classList.remove('active'));
        tabPanes.forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        currentTab = btn.getAttribute('data-tab');
        document.getElementById(currentTab).classList.add('active');
        obstacleMode = false;
        setMode = null;
        document.querySelectorAll('.route-btn').forEach(b => b.classList.remove('active-target'));
        msgEl.textContent = "";
      });
    });

    // --- 網格與定位 ---
    function buildGrid(rows, cols) {
      gridEl.innerHTML = '';
      gridEl.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
      gridEl.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cell = document.createElement('div');
          cell.className = 'cell';
          cell.dataset.r = r;
          cell.dataset.c = c;
          cell.addEventListener('click', onCellClick);
          gridEl.appendChild(cell);
        }
      }
      // 初始位置：上方中間
      placeAvatarAt(0, Math.floor(cols / 2));
    }

    function placeAvatarAt(r, c) {
      const cell = [...gridEl.children].find(ch => +ch.dataset.r === r && +ch.dataset.c === c);
      if (!cell) return;
      const x = cell.offsetLeft + (cell.offsetWidth / 2) - (avatar.offsetWidth / 2);
      const y = cell.offsetTop + (cell.offsetHeight / 2) - (avatar.offsetHeight / 2);
      avatar.style.transform = `translate(${x}px, ${y}px)`;
      avatarPos = { r, c };
    }

    function getPath(start, goal) {
      const rows = parseInt(rowsInput.value);
      const cols = parseInt(colsInput.value);
      const queue = [[start]];
      const visited = new Set([`${start.r},${start.c}`]);

      while (queue.length > 0) {
        const path = queue.shift();
        const cur = path[path.length - 1];
        if (cur.r === goal.r && cur.c === goal.c) return path;

        const dirs = [[-1,0], [1,0], [0,-1], [0,1]];
        for (const [dr, dc] of dirs) {
          const nr = cur.r + dr, nc = cur.c + dc;
          const key = `${nr},${nc}`;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !visited.has(key) && !obstacles.has(key)) {
            visited.add(key);
            queue.push([...path, { r: nr, c: nc }]);
          }
        }
      }
      return null;
    }

    async function moveAlongPath(path, colorClass = 'path-default') {
      if (!path || isMoving) return;
      isMoving = true;
      path.forEach(pos => {
        const cell = [...gridEl.children].find(ch => +ch.dataset.r === pos.r && +ch.dataset.c === pos.c);
        if(cell) cell.classList.add(colorClass);
      });
      for (let i = 1; i < path.length; i++) {
        placeAvatarAt(path[i].r, path[i].c);
        await sleep(250);
      }
      await sleep(300);
      document.querySelectorAll('.cell').forEach(c => {
        c.classList.remove('path-default', 'path-leave', 'path-toilet', 'path-kitchen');
      });
      fb.setAvatar(avatarPos);
      isMoving = false;
    }

    async function onCellClick(e) {
      if (isMoving) return;
      const r = +e.currentTarget.dataset.r;
      const c = +e.currentTarget.dataset.c;
      const key = `${r},${c}`;

      if (obstacleMode) {
        if (obstacles.has(key)) {
          obstacles.delete(key);
          e.currentTarget.classList.remove('obstacle');
        } else {
          if (r === avatarPos.r && c === avatarPos.c) return;
          obstacles.add(key);
          e.currentTarget.classList.add('obstacle');
        }
        return;
      }

      if (setMode) {
        targets[setMode] = { r, c };
        if (setMode === 'leave') {
          placeAvatarAt(r, c);
        }
        document.querySelectorAll(`.target-${setMode}`).forEach(el => el.classList.remove(`target-${setMode}`));
        e.currentTarget.classList.add(`target-${setMode}`);
        msgEl.textContent = "位置已儲存！";
        document.querySelectorAll('.route-btn').forEach(b => b.classList.remove('active-target'));
        setMode = null;
        return;
      }

      if (currentTab === 'gridTab') {
        const path = getPath(avatarPos, { r, c });
        if (path) moveAlongPath(path, 'path-default');
      }
    }

    const setupRouteBtn = (id, key, name, colorClass) => {
      const btn = document.getElementById(id);
      if(!btn) return;
      btn.addEventListener('click', () => {
        if (!targets[key]) {
          setMode = key;
          document.querySelectorAll('.route-btn').forEach(b => b.classList.remove('active-target'));
          btn.classList.add('active-target');
          msgEl.textContent = `請點擊地圖標記「${name}」位置`;
        } else {
          const path = getPath(avatarPos, targets[key]);
          if (path) {
            msgEl.textContent = `前往${name}中...`;
            moveAlongPath(path, colorClass);
          } else {
            msgEl.textContent = "目的地不可達 (有障礙物)";
          }
        }
      });
    };

    setupRouteBtn('leaveBtn', 'leave', '外出', 'path-leave');
    setupRouteBtn('toiletBtn', 'toilet', '廁所', 'path-toilet');
    setupRouteBtn('kitchenBtn', 'kitchen', '食藥', 'path-kitchen');

    document.getElementById('clearAllTargetsBtn')?.addEventListener('click', () => {
      targets.leave = null; targets.toilet = null; targets.kitchen = null;
      document.querySelectorAll('.cell').forEach(c => c.classList.remove('target-leave', 'target-toilet', 'target-kitchen'));
      msgEl.textContent = "目的地已重設";
    });

    document.getElementById('obstacleBtn')?.addEventListener('click', (e) => {
      obstacleMode = !obstacleMode;
      e.target.textContent = obstacleMode ? "完成設置" : "進入障礙設定模式";
    });
    
    document.getElementById('clearObs')?.addEventListener('click', () => {
      obstacles.clear();
      document.querySelectorAll('.cell.obstacle').forEach(c => c.classList.remove('obstacle'));
    });

    document.getElementById('regen').addEventListener('click', () => {
      buildGrid(parseInt(rowsInput.value), parseInt(colsInput.value));
    });

    buildGrid(8, 8);
  });
})();