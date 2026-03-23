import { app, BrowserWindow, ipcMain } from 'electron'

import { fileURLToPath } from 'node:url'
import path from 'node:path'
import fs from 'node:fs/promises'
import sudo from 'sudo-prompt'
import { serializeHosts, HostEntry } from '../src/common/hosts-parser'

// const require = createRequire(import.meta.url)
const __dirname = path.dirname(fileURLToPath(import.meta.url))

// The built directory structure
//
// ├─┬─┬ dist
// │ │ └── index.html
// │ │
// │ ├─┬ dist-electron
// │ │ ├── main.js
// │ │ └── preload.mjs
// │
process.env.APP_ROOT = path.join(__dirname, '..')

// 🚧 Use ['ENV_NAME'] avoid vite:define plugin - Vite@2.x
export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron')
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist')

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, 'public') : RENDERER_DIST

let win: BrowserWindow | null

function createWindow() {
  win = new BrowserWindow({
    icon: path.join(process.env.VITE_PUBLIC, 'electron-vite.svg'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
    },
  })

  // Test active push message to Renderer-process.
  win.webContents.on('did-finish-load', () => {
    win?.webContents.send('main-process-message', (new Date).toLocaleString())
  })

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
  } else {
    // win.loadFile('dist/index.html')
    win.loadFile(path.join(RENDERER_DIST, 'index.html'))
  }
}

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
  }
})

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

app.whenReady().then(() => {
  createWindow()

  // IPC Handlers
  ipcMain.handle('check-permissions', async () => {
    try {
      await fs.access('/etc/hosts', fs.constants.W_OK)
      return true
    } catch {
      return false
    }
  })

  ipcMain.handle('request-sudo', async () => {
    return new Promise((resolve, reject) => {
      const options = { name: 'Hosts Editor' }
      // Grant write permissions to everyone temporarily
      const command = 'chmod 666 /etc/hosts'
      
      sudo.exec(command, options, (error, stdout, stderr) => {
        if (error) {
          console.error('Sudo error:', error)
          reject(error)
        } else {
          resolve({ stdout, stderr })
        }
      })
    })
  })

  ipcMain.handle('read-hosts', async () => {
    try {
      const content = await fs.readFile('/etc/hosts', 'utf-8')
      return content
    } catch (error) {
      console.error('Error reading hosts file:', error)
      throw error
    }
  })

  ipcMain.handle('write-hosts', async (_, entries: HostEntry[]) => {
    try {
      const content = serializeHosts(entries)
      await fs.writeFile('/etc/hosts', content, 'utf-8')
      return { success: true }
    } catch (error) {
      console.error('Write error:', error)
      throw error
    }
  })
})

function restorePermissions() {
  const options = { name: 'Hosts Editor' }
  const command = 'chmod 644 /etc/hosts'
  // We try to restore permissions. If the session is still active in sudo, it might work without prompt.
  // We use sudo.exec but we don't await/block on it during quit.
  sudo.exec(command, options, (error) => {
    if (error) console.error('Failed to restore permissions:', error)
  })
}

app.on('will-quit', restorePermissions)
