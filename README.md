# 100m競走ゲーム with Gaussian VRM

Three.jsとGaussian VRM技術を使った3D 100m競走ゲームです。

## 機能

- **リアルタイム3Dレンダリング**: Three.jsによる美しい3Dグラフィックス
- **Gaussian VRM対応**: Gaussian Splattingベースのアバターに対応
- **シンプルなゲームプレイ**: スペースキーを連打して100mを走破
- **レスポンシブUI**: タイマー、距離表示、リザルト画面
- **物理ベースの動き**: スムーズな加速と減速

## セットアップ

### 必要な環境

- モダンなWebブラウザ（Chrome, Firefox, Safari, Edge等）
- ローカルWebサーバー（セキュリティ制限のため）

### インストールと起動

1. このリポジトリをクローンまたはダウンロード

```bash
git clone [repository-url]
cd gs
```

2. ローカルサーバーを起動

**Python 3を使用する場合:**
```bash
python -m http.server 8000
```

**Node.jsのhttp-serverを使用する場合:**
```bash
npx http-server -p 8000
```

**VS Codeを使用する場合:**
- Live Server拡張機能をインストール
- index.htmlを右クリックして「Open with Live Server」を選択

3. ブラウザで開く

```
http://localhost:8000
```

## 使い方

1. **スタート**: 「スタート」ボタンをクリックしてゲームを開始
2. **加速**: スペースキーを連打してキャラクターを加速
3. **ゴール**: 100mを走り切るとタイムが表示されます
4. **再挑戦**: 「もう一度挑戦」ボタンで再プレイ

## Gaussian VRMモデルの使用方法

このアプリはGaussian VRMモデル（.gvrm）を使用します。

### 手順:

1. **Gaussian VRMモデルファイル（.gvrm）を入手**
   - [naruya/gaussian-vrm](https://github.com/naruya/gaussian-vrm)のサンプルモデルを使用できます
   - VRMファイル（.vrm）ではなく、.gvrm形式が必要です

2. **ファイル構成を整理**
   ```
   gs/
   ├── index.html
   ├── app.js
   ├── models/
   │   └── me.gvrm          # あなたのGVRMモデル
   └── animations/          # オプション
       └── run.fbx          # 走るアニメーション
   ```

3. **app.jsでパスを設定**

   `app.js`の302-309行目で、実際のファイル名に合わせてパスを変更:

   ```javascript
   const gvrmPath = 'models/me.gvrm';         // あなたの.gvrmファイル
   const fbxPath = 'animations/JabCross.fbx';
   ```

   アニメーションがない場合は、`fbxPath`を`null`に設定:
   ```javascript
   const fbxPath = null;  // アニメーションなし
   ```

4. **ページをリロード**

### 注意事項

- **.vrm と .gvrm の違い**: 通常のVRMファイル（.vrm）ではなく、Gaussian VRM形式（.gvrm）が必要です
- **アニメーション**: FBXアニメーションはオプションです。アニメーションがなくてもアプリは動作します
- **ファイルパス**: 必ず`models/`ディレクトリを作成し、モデルファイルを配置してください

## カスタマイズ

### ゲーム設定の変更

`app.js`内の以下のパラメータを調整できます:

- **加速度**: `handleKeyPress()`関数内の`gameState.speed`の増加量
- **最高速度**: `Math.min(gameState.speed + 0.3, 3)`の`3`の値
- **速度減衰**: `gameState.speed *= 0.98`の`0.98`の値

### トラックの外観

`createTrack()`関数内で色やサイズを変更できます:

```javascript
const groundMaterial = new THREE.MeshStandardMaterial({
    color: 0x8B4513,  // 地面の色
    roughness: 0.8
});

const laneMaterial = new THREE.MeshStandardMaterial({
    color: 0xFF6B6B,  // レーンの色
    roughness: 0.6
});
```

### カメラアングル

`initScene()`関数内でカメラの初期位置を変更:

```javascript
camera.position.set(5, 2, 10);  // X, Y, Z座標
```

## 技術スタック

- **Three.js**: 3Dグラフィックスライブラリ
- **@pixiv/three-vrm**: VRMモデルサポート
- **gaussian-splats-3d**: Gaussian Splatting実装（オプション）
- **OrbitControls**: カメラ制御

## ファイル構成

```
gs/
├── index.html          # メインHTMLファイル
├── app.js             # ゲームロジックとThree.js設定
└── README.md          # このファイル
```

## ライセンス

このプロジェクトはMITライセンスの下で公開されています。

Gaussian VRMモデルを使用する場合は、各モデルのライセンスに従ってください。

## クレジット

- [naruya/gaussian-vrm](https://github.com/naruya/gaussian-vrm) - Gaussian VRM技術
- [Three.js](https://threejs.org/) - 3Dグラフィックスライブラリ
- [@pixiv/three-vrm](https://github.com/pixiv/three-vrm) - VRMサポート

## トラブルシューティング

### モデルが表示されない

- ブラウザのコンソールでエラーを確認
- CORSエラーの場合、ローカルサーバーを使用しているか確認
- モデルファイルのパスが正しいか確認

### ゲームが重い

- ブラウザのハードウェアアクセラレーションを有効化
- 影の設定を調整（`renderer.shadowMap.enabled = false`）
- モデルの解像度を下げる

### キー入力が反応しない

- ブラウザウィンドウがアクティブか確認
- ゲームが開始されているか確認（スタートボタンをクリック）
