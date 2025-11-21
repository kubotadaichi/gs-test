import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GVRM } from 'gvrm';

// ゲーム状態
let gameState = {
    isRunning: false,
    startTime: 0,
    currentTime: 0,
    distance: 0,
    speed: 0,
    acceleration: 0,
    lastKeyPressTime: 0,
    keyPressCount: 0
};

// Three.js基本設定
let scene, camera, renderer, controls;
let gvrm = null;
let avatarGroup = null; // モデルを格納するグループ
let clock = new THREE.Clock();

// UI要素
const loadingScreen = document.getElementById('loading-screen');
const startScreen = document.getElementById('start-screen');
const startButton = document.getElementById('start-button');
const timerDisplay = document.getElementById('timer-display');
const distanceDisplay = document.getElementById('distance-display');
const resultScreen = document.getElementById('result-screen');
const resultTime = document.getElementById('result-time');
const restartButton = document.getElementById('restart-button');
const instructions = document.getElementById('instructions');

// シーン初期化
function initScene() {
    const container = document.getElementById('canvas-container');

    // シーン
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87CEEB); // 空色

    // カメラ
    camera = new THREE.PerspectiveCamera(
        45,
        window.innerWidth / window.innerHeight,
        0.1,
        1000
    );
    camera.position.set(5, 2, 10);

    // レンダラー
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // コントロール
    controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;

    // ライト
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 20, 10);
    directionalLight.castShadow = true;
    directionalLight.shadow.camera.left = -20;
    directionalLight.shadow.camera.right = 20;
    directionalLight.shadow.camera.top = 20;
    directionalLight.shadow.camera.bottom = -20;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    scene.add(directionalLight);

    // トラック（地面）の作成
    createTrack();

    // リサイズ対応
    window.addEventListener('resize', onWindowResize);
}

// トラックの作成
function createTrack() {
    // 地面
    const groundGeometry = new THREE.PlaneGeometry(20, 120);
    const groundMaterial = new THREE.MeshStandardMaterial({
        color: 0x8B4513,
        roughness: 0.8
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.z = -60;
    ground.receiveShadow = true;
    scene.add(ground);

    // トラックレーン
    const laneGeometry = new THREE.PlaneGeometry(3, 120);
    const laneMaterial = new THREE.MeshStandardMaterial({
        color: 0xFF6B6B,
        roughness: 0.6
    });
    const lane = new THREE.Mesh(laneGeometry, laneMaterial);
    lane.rotation.x = -Math.PI / 2;
    lane.position.y = 0.01;
    lane.position.z = -60;
    lane.receiveShadow = true;
    scene.add(lane);

    // レーンマーカー（白線）
    const lineMaterial = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
    for (let i = -1; i <= 1; i += 2) {
        const lineGeometry = new THREE.PlaneGeometry(0.1, 120);
        const line = new THREE.Mesh(lineGeometry, lineMaterial);
        line.rotation.x = -Math.PI / 2;
        line.position.y = 0.02;
        line.position.x = i * 1.5;
        line.position.z = -60;
        scene.add(line);
    }

    // スタートライン
    const startLineGeometry = new THREE.PlaneGeometry(4, 0.2);
    const startLineMaterial = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
    const startLine = new THREE.Mesh(startLineGeometry, startLineMaterial);
    startLine.rotation.x = -Math.PI / 2;
    startLine.position.y = 0.02;
    startLine.position.z = 0;
    scene.add(startLine);

    // ゴールライン
    const goalLine = new THREE.Mesh(startLineGeometry, startLineMaterial);
    goalLine.rotation.x = -Math.PI / 2;
    goalLine.position.y = 0.02;
    goalLine.position.z = -100;
    scene.add(goalLine);

    // 距離マーカー
    for (let i = 10; i <= 90; i += 10) {
        const markerGeometry = new THREE.PlaneGeometry(3, 0.1);
        const markerMaterial = new THREE.MeshBasicMaterial({ color: 0xCCCCCC });
        const marker = new THREE.Mesh(markerGeometry, markerMaterial);
        marker.rotation.x = -Math.PI / 2;
        marker.position.y = 0.015;
        marker.position.z = -i;
        scene.add(marker);
    }
}

// Gaussian VRMモデルをロード
async function loadGVRMModel(gvrmPath, fbxPath = null) {
    try {
        console.log('GVRMモデルをロード中:', gvrmPath);

        // アバター用のグループを作成
        avatarGroup = new THREE.Group();
        scene.add(avatarGroup);

        // 一時的なシーンを作成してGVRMをロード
        const tempScene = new THREE.Scene();
        gvrm = await GVRM.load(gvrmPath, tempScene, camera, renderer);

        console.log('GVRMモデルのロードに成功');
        console.log('GVRM構造:', gvrm);

        // tempSceneからすべてのオブジェクトをavatarGroupに移動
        while (tempScene.children.length > 0) {
            const child = tempScene.children[0];
            tempScene.remove(child);
            avatarGroup.add(child);
        }

        // モデルの向きを修正
        avatarGroup.rotation.y = Math.PI; // 180度回転（進行方向に向ける）

        // モデルのバウンディングボックスを計算して、地面の上に配置
        const box = new THREE.Box3().setFromObject(avatarGroup);
        const minY = box.min.y;

        // モデルの最下部が地面（y=0）に接するように調整
        if (minY < 0) {
            avatarGroup.position.y = -minY;
        } else {
            avatarGroup.position.y = 0;
        }

        console.log('モデルの向きと位置を修正しました');
        console.log('モデルの高さ調整:', avatarGroup.position.y);

        // アニメーションを設定（FBXファイルがある場合）
        if (fbxPath) {
            console.log('アニメーションをロード中:', fbxPath);
            await gvrm.changeFBX(fbxPath);
            console.log('アニメーションのロードに成功');
        }

        return gvrm;
    } catch (error) {
        console.error('GVRMモデルのロードに失敗:', error);
        return null;
    }
}

// ゲーム開始
function startGame() {
    startScreen.style.display = 'none';
    instructions.classList.add('show');

    gameState = {
        isRunning: true,
        startTime: Date.now(),
        currentTime: 0,
        distance: 0,
        speed: 0,
        acceleration: 0,
        lastKeyPressTime: 0,
        keyPressCount: 0
    };

    // アバターを初期位置に
    if (avatarGroup) {
        avatarGroup.position.z = 0;
    }

    // カメラをリセット
    camera.position.set(5, 2, 10);
    controls.target.set(0, 1, 0);
}

// ゲーム更新
function updateGame(deltaTime) {
    if (!gameState.isRunning) return;

    // 時間更新
    gameState.currentTime = (Date.now() - gameState.startTime) / 1000;
    timerDisplay.textContent = gameState.currentTime.toFixed(2);

    // 速度減衰
    gameState.speed *= 0.98;

    // 距離更新
    gameState.distance += gameState.speed * deltaTime * 10;
    distanceDisplay.textContent = `${Math.floor(gameState.distance)}m / 100m`;

    // アバター移動
    if (avatarGroup) {
        avatarGroup.position.z = -gameState.distance;
    }

    // カメラ追従
    camera.position.z = 10 - gameState.distance;
    controls.target.z = -gameState.distance;

    // ゴール判定
    if (gameState.distance >= 100) {
        finishGame();
    }
}

// キー入力処理
function handleKeyPress() {
    if (!gameState.isRunning) return;

    const currentTime = Date.now();
    const timeSinceLastPress = currentTime - gameState.lastKeyPressTime;

    // スペースキーを押すと加速
    if (timeSinceLastPress < 1000) {
        gameState.speed = Math.min(gameState.speed + 0.3, 3);
    } else {
        gameState.speed = Math.min(gameState.speed + 0.1, 3);
    }

    gameState.lastKeyPressTime = currentTime;
    gameState.keyPressCount++;
}

// ゲーム終了
function finishGame() {
    gameState.isRunning = false;
    instructions.classList.remove('show');

    resultTime.textContent = gameState.currentTime.toFixed(2);
    resultScreen.classList.add('show');
}

// リスタート
function restartGame() {
    resultScreen.classList.remove('show');

    // アバターを初期位置に戻す
    if (avatarGroup) {
        avatarGroup.position.z = 0;
    }

    // カメラをリセット
    camera.position.set(5, 2, 10);
    controls.target.set(0, 1, 0);

    // スタート画面を表示
    startScreen.style.display = 'flex';
    timerDisplay.textContent = '0.00';
    distanceDisplay.textContent = '0m / 100m';
}

// ウィンドウリサイズ
function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// アニメーションループ
function animate() {
    requestAnimationFrame(animate);

    const deltaTime = clock.getDelta();

    // GVRMの更新
    if (gvrm) {
        gvrm.update();
    }

    updateGame(deltaTime);
    controls.update();
    renderer.render(scene, camera);
}

// 初期化
async function init() {
    initScene();

    try {
        // GVRMモデルをロード
        // 注: 'models/me.gvrm' と 'animations/run.fbx' のパスは実際のファイルに合わせて変更してください
        const gvrmPath = 'models/me.gvrm';
        const fbxPath = 'animations/JabCross.fbx';

        await loadGVRMModel(gvrmPath, fbxPath);
    } catch (error) {
        console.error('初期化エラー:', error);
    }

    loadingScreen.classList.add('hidden');

    // イベントリスナー
    startButton.addEventListener('click', startGame);
    restartButton.addEventListener('click', restartGame);

    document.addEventListener('keydown', (e) => {
        if (e.code === 'Space' && gameState.isRunning) {
            e.preventDefault();
            handleKeyPress();
        }
    });

    // アニメーション開始
    animate();
}

// ページロード時に初期化
init();
