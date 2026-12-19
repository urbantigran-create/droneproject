'use strict';

const { app, BrowserWindow, Menu, shell } = require('electron');
const fs = require('fs');
const path = require('path');

const smokeTest = process.argv.includes('--smoke-test');
let mainWindow = null;
let smokeFinished = false;

function finishSmokeTest(success, message) {
  if (!smokeTest || smokeFinished) return;
  smokeFinished = true;
  console.log(`SKYFORGE_SMOKE_TEST=${success ? 'PASS' : 'FAIL'} ${message || ''}`);
  app.exit(success ? 0 : 1);
}

function openExternal(url) {
  if (/^https?:\/\//i.test(url)) shell.openExternal(url).catch(() => {});
}

function createWindow() {
  const entry = path.join(__dirname, '..', 'dist', 'index.html');
  if (!fs.existsSync(entry)) {
    if (smokeTest) finishSmokeTest(false, `Missing ${entry}`);
    else console.error(`SKYFORGE entry point not found: ${entry}`);
    return;
  }

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    show: !smokeTest,
    backgroundColor: '#050c16',
    title: 'SKYFORGE 2.0 — Flight Academy',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    if (!smokeTest) mainWindow.show();
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file:')) {
      event.preventDefault();
      openExternal(url);
    }
  });

  mainWindow.loadFile(entry).catch((error) => {
    if (smokeTest) finishSmokeTest(false, error.message);
    else console.error('Unable to load SKYFORGE:', error);
  });

  if (smokeTest) {
    const startedAt = Date.now();
    const check = async () => {
      if (smokeFinished || !mainWindow || mainWindow.isDestroyed()) return;
      try {
        const result = await mainWindow.webContents.executeJavaScript(`({
          ready: window.SKYFORGE_READY === true,
          title: document.title,
          menu: Boolean(document.querySelector('#menu .sk-header')),
          errors: Array.isArray(window.__AETHER_ERRORS) ? window.__AETHER_ERRORS : []
        })`);
        if (result.ready && result.menu && result.errors.length === 0) {
          finishSmokeTest(true, `${result.title}; menu and engine ready`);
        } else if (Date.now() - startedAt > 20000) {
          finishSmokeTest(false, JSON.stringify(result));
        } else {
          setTimeout(check, 500);
        }
      } catch (error) {
        if (Date.now() - startedAt > 20000) finishSmokeTest(false, error.message);
        else setTimeout(check, 500);
      }
    };
    mainWindow.webContents.on('did-finish-load', () => setTimeout(check, 500));
  }
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && !smokeTest) app.quit();
});
