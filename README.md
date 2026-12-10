# Qwitter (qwitter)

A Cross-Platrom Twitter Clone created with Quasar Framework, VueJS & Firebase

## Setup Firebase

### 1. Create Firebase Project
- Create a new Firebase project named Qwitter at [Firebase Console](https://console.firebase.google.com/)
- Create a Web App named Qwitter
- Copy the config from the code sample that appears and add it to `src/boot/firebase.js`

### 2. Setup Cloud Firestore Database
- Create a Cloud Firestore database
- For initial development, you can choose "Start in test mode"
- **Important:** Test mode allows unrestricted access and should only be used temporarily during development

### 3. Deploy Production Security Rules
Once you're ready to deploy or want to secure your database, you must deploy the production security rules:

#### Option A: Using Firebase Console (Recommended for beginners)
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your Qwitter project
3. Navigate to **Firestore Database** → **Rules** tab
4. Copy the contents of `firestore.rules` from this repository
5. Paste into the rules editor
6. Click **Publish**

#### Option B: Using Firebase CLI
1. Install Firebase CLI globally:
   ```bash
   npm install -g firebase-tools
   ```

2. Login to Firebase:
   ```bash
   firebase login
   ```

3. Initialize Firebase in your project (if not already done):
   ```bash
   firebase init firestore
   ```
   - Select your Qwitter project
   - Accept the default `firestore.rules` file
   - Accept the default `firestore.indexes.json` file

4. Deploy the security rules:
   ```bash
   firebase deploy --only firestore:rules
   ```

### 4. Understanding the Security Rules
The `firestore.rules` file in this repository contains production-ready security rules:

- **Read access**: Anyone can read qweets (public feed)
- **Create access**: Anyone can create qweets with valid data (content, date, liked fields)
- **Update access**: Anyone can update qweets (for like/unlike functionality)
- **Delete access**: Anyone can delete qweets
- **Data validation**: Enforces 280 character limit and required fields

**⚠️ Important Security Note:**
The current rules allow unauthenticated access for demonstration purposes. For a production application, you should:
- Implement Firebase Authentication (email/password, Google, etc.)
- Restrict create/update/delete operations to authenticated users only
- Add user ownership checks so users can only modify their own qweets
- Consider adding rate limiting to prevent abuse

Example authenticated rules:
```javascript
// Require authentication for all write operations
allow create: if request.auth != null && isValidQweet(request.resource.data);
allow update: if request.auth != null && isValidQweetUpdate(request.resource.data);
allow delete: if request.auth != null;
```

## Install the dependencies
```bash
npm install
```

## Web Version

### Start  in development mode
```bash
quasar dev
```

### Build for production
```bash
quasar build
```

## Desktop Version (Electron)

### Start  in development mode
```bash
quasar dev -m electron
```

### Build for production
To build for different platforms, change the `electron > packager > platform` setting in `quasar.conf.js` to `win32`, `darwin`, `mas` or `linux` 
```bash
quasar build -m electron
```

## iOS Version (Cordova)

### Install Cordova globally
```bash
npm install -g cordova
```
or
```bash
sudo npm install -g cordova
```

### Install Xcode

[Install Xcode](https://developer.apple.com/download/more/)

### Start  in development mode
```bash
quasar dev -m cordova -T ios
```

### Start on other Simulator Devices
```bash
cd src-cordova
cordova run ios --list
cd ..
quasar dev -m cordova -T ios -e "iPhone-12, 14.3"
```

### Build for production
```bash
quasar build -m cordova -T ios
```

## Android Version (Cordova)

### Install Cordova globally
```bash
npm install -g cordova
```
or
```bash
sudo npm install -g cordova
```

### Follow all steps on Quasar site

[Follow all steps on Quasar site](https://quasar.dev/quasar-cli/developing-cordova-apps/preparation#Android-setup)

### Launch Android Virtual Device
Android Studio > Configure > AVD Manager > Launch an AVD

### Start  in development mode
```bash
quasar dev -m cordova -T android
```

### Build for production
```bash
quasar build -m cordova -T android
```