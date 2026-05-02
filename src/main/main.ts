import { app, BrowserWindow, ipcMain, Notification, Menu, Tray, nativeImage } from 'electron';
import path from 'path';
import fs from 'fs';
import log from 'electron-log';
import cron from 'node-cron';
import { Client, LocalAuth } from 'whatsapp-web.js';
import QRCode from 'qrcode';

log.initialize();
log.transports.file.level = 'info';
log.transports.console.level = 'debug';
log.info('Application starting...');

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let waClient: Client | null = null;
let waStatus: 'disconnected' | 'qr' | 'connecting' | 'ready' = 'disconnected';

// ── Interfaces ──────────────────────────────────────────────────────────────

interface Contact {
  id: string;
  name: string;
  relation: string;
  channel: string;
  phone?: string;
  dailyTarget: boolean;
  weeklyTarget: boolean;
  lastContacted: string | null;
  locale?: string;
  notes?: string;
}

interface Template {
  id: string;
  dayOfWeek: number;
  channel: string;
  relation?: string;
  content: string;
  isActive: boolean;
}

interface MessageLog {
  id: string;
  contactId: string;
  timestamp: string;
  status: string;
  content: string;
  method?: 'auto' | 'manual';
  replySummary?: string;
}

interface Schedule {
  id: string;
  group: string;
  days: number[];
  timeOfDay: string;
  enabled: boolean;
}

interface AppConfig {
  startupEnabled: boolean;
  followUpHours: number;
  notificationEnabled: boolean;
}

interface DataStore {
  contacts: Contact[];
  templates: Template[];
  schedules: Schedule[];
  logs: MessageLog[];
  config: AppConfig;
}

let dataStore: DataStore = {
  contacts: [],
  templates: [],
  schedules: [],
  logs: [],
  config: { startupEnabled: true, followUpHours: 24, notificationEnabled: true },
};

// ── Data helpers ─────────────────────────────────────────────────────────────

function getDataPath(): string {
  return path.join(app.getPath('userData'), 'data');
}

function ensureDataDir(): void {
  const p = getDataPath();
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
}

function loadJSON<T>(filename: string, defaultValue: T): T {
  const dataPath = getDataPath();
  const userDataPath = path.join(dataPath, filename);
  const bundledPath = path.join(__dirname, '../../data', filename);
  try {
    if (fs.existsSync(userDataPath)) {
      log.info(`Loaded ${filename} from user data`);
      return JSON.parse(fs.readFileSync(userDataPath, 'utf-8'));
    }
    if (fs.existsSync(bundledPath)) {
      log.info(`Loaded ${filename} from bundled data`);
      return JSON.parse(fs.readFileSync(bundledPath, 'utf-8'));
    }
  } catch (err) {
    log.error(`Error loading ${filename}:`, err);
  }
  return defaultValue;
}

function saveJSON(filename: string, data: unknown): void {
  const filePath = path.join(getDataPath(), filename);
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    log.info(`Saved ${filename}`);
  } catch (err) {
    log.error(`Error saving ${filename}:`, err);
  }
}

function loadData(): void {
  ensureDataDir();
  const defaultContacts: Contact[] = [
    { id: '1', name: 'Mom', relation: 'parent', channel: 'WhatsApp', dailyTarget: true, weeklyTarget: false, lastContacted: null },
    { id: '2', name: 'Dad', relation: 'parent', channel: 'WhatsApp', dailyTarget: true, weeklyTarget: false, lastContacted: null },
    { id: '3', name: 'Uncle John', relation: 'uncle', channel: 'Call', dailyTarget: false, weeklyTarget: true, lastContacted: null },
    { id: '4', name: 'Aunt Mary', relation: 'aunt', channel: 'SMS', dailyTarget: false, weeklyTarget: true, lastContacted: null },
  ];
  const defaultTemplates: Template[] = [
    { id: 't1', dayOfWeek: 1, channel: 'WhatsApp', content: 'Hi {name}, hope you are having a great day! Just checking in.', isActive: true },
    { id: 't2', dayOfWeek: 5, channel: 'Call', content: 'Hello {name}! Just wanted to call and see how you are this week.', isActive: true },
  ];
  const defaultSchedules: Schedule[] = [
    { id: 's1', group: 'parents', days: [0, 1, 2, 3, 4, 5, 6], timeOfDay: '09:00', enabled: true },
    { id: 's2', group: 'uncles_aunts', days: [0, 6], timeOfDay: '10:00', enabled: true },
  ];
  dataStore.contacts = loadJSON('contacts.json', defaultContacts);
  dataStore.templates = loadJSON('templates.json', defaultTemplates);
  dataStore.schedules = loadJSON('schedules.json', defaultSchedules);
  dataStore.logs = loadJSON('logs.json', []);
  dataStore.config = loadJSON('config.json', { startupEnabled: true, followUpHours: 24, notificationEnabled: true });
  log.info('Data loaded', { contacts: dataStore.contacts.length, templates: dataStore.templates.length });
}

// ── WhatsApp ─────────────────────────────────────────────────────────────────

function initWhatsApp(): void {
  if (waClient) return;
  log.info('Initialising WhatsApp client...');
  waStatus = 'connecting';
  mainWindow?.webContents.send('whatsapp-status', waStatus);

  waClient = new Client({
    authStrategy: new LocalAuth({ dataPath: path.join(getDataPath(), 'wwebjs_auth') }),
    puppeteer: {
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
    },
  });

  waClient.on('qr', async (qr) => {
    waStatus = 'qr';
    log.info('WhatsApp QR received');
    try {
      const dataUrl = await QRCode.toDataURL(qr, { width: 280, margin: 2 });
      mainWindow?.webContents.send('whatsapp-qr', dataUrl);
      mainWindow?.webContents.send('whatsapp-status', waStatus);
    } catch (err) {
      log.error('QR generation error:', err);
    }
  });

  waClient.on('authenticated', () => {
    log.info('WhatsApp authenticated');
  });

  waClient.on('ready', () => {
    log.info('WhatsApp ready — waiting for page to settle...');
    // WhatsApp Web does an internal SPA navigation right after ready fires,
    // which detaches the Puppeteer frame. Wait for it to finish before accepting sends.
    setTimeout(() => {
      waStatus = 'ready';
      mainWindow?.webContents.send('whatsapp-status', waStatus);
      if (dataStore.config.notificationEnabled) {
        showNotification('WhatsApp connected', 'You can now send messages directly from Family Reminders.');
      }
      log.info('WhatsApp accepting sends');
    }, 3000);
  });

  waClient.on('disconnected', (reason) => {
    waStatus = 'disconnected';
    waClient = null;
    log.warn('WhatsApp disconnected:', reason);
    mainWindow?.webContents.send('whatsapp-status', waStatus);
  });

  waClient.initialize().catch((err) => {
    waStatus = 'disconnected';
    waClient = null;
    log.error('WhatsApp init error:', err);
    mainWindow?.webContents.send('whatsapp-status', waStatus);
  });
}

async function sendWhatsAppMessage(phone: string, message: string, attempt = 1): Promise<void> {
  if (!waClient || waStatus !== 'ready') throw new Error('WhatsApp is not connected');
  const clean = phone.replace(/\D/g, '');
  if (!clean) throw new Error('Invalid phone number');
  try {
    await waClient.sendMessage(`${clean}@c.us`, message);
    log.info(`WhatsApp message sent to ${clean}`);
  } catch (err) {
    const isDetachedFrame = err instanceof Error && err.message.includes('detached Frame');
    if (isDetachedFrame && attempt <= 3) {
      const delay = attempt * 1500;
      log.warn(`Detached frame on attempt ${attempt}, retrying in ${delay}ms...`);
      await new Promise(r => setTimeout(r, delay));
      return sendWhatsAppMessage(phone, message, attempt + 1);
    }
    throw err;
  }
}

// ── Window ────────────────────────────────────────────────────────────────────

process.on('uncaughtException', (err) => { log.error('Uncaught Exception:', err); });
process.on('unhandledRejection', (reason) => { log.error('Unhandled Rejection:', reason); });

function createWindow(): void {
  log.info('Creating main window');
  mainWindow = new BrowserWindow({
    width: 1000,
    height: 700,
    minWidth: 780,
    minHeight: 560,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    show: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#F1F5F9',
  });

  mainWindow.once('ready-to-show', () => { mainWindow?.show(); });

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => { mainWindow = null; });

  mainWindow.webContents.on('did-finish-load', () => {
    mainWindow?.webContents.send('data-loaded', dataStore);
    mainWindow?.webContents.send('whatsapp-status', waStatus);
  });
}

function createTray(): void {
  tray = new Tray(nativeImage.createEmpty());
  tray.setToolTip('Family Reminders');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open', click: () => mainWindow?.show() },
    { type: 'separator' },
    { label: 'Check reminders now', click: () => checkReminders() },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]));
  tray.on('click', () => mainWindow?.show());
}

function setupAutoStart(): void {
  if (dataStore.config.startupEnabled) {
    app.setLoginItemSettings({ openAtLogin: true, openAsHidden: true, path: app.getPath('exe') });
  }
}

// ── Notifications & reminders ─────────────────────────────────────────────────

function showNotification(title: string, body: string): void {
  if (Notification.isSupported() && dataStore.config.notificationEnabled) {
    const n = new Notification({ title, body });
    n.on('click', () => mainWindow?.show());
    n.show();
  }
}

function getTodayTemplate(contact: Contact): Template | undefined {
  const day = new Date().getDay();
  const specific = dataStore.templates.find(
    (t) => t.isActive && t.dayOfWeek === day && t.channel === contact.channel && t.relation === contact.relation
  );
  return specific ?? dataStore.templates.find(
    (t) => t.isActive && t.dayOfWeek === day && t.channel === contact.channel && !t.relation
  );
}

function getSalutation(contact: Contact): string {
  return ['uncle', 'father'].includes(contact.relation) ? 'sir' : 'ma';
}

function getMessageForContact(contact: Contact): string {
  const t = getTodayTemplate(contact);
  const salutation = getSalutation(contact);
  return t
    ? t.content.replace('{name}', salutation)
    : `Good day, ${salutation}. Just checking in!`;
}

async function checkReminders(): Promise<void> {
  const today = new Date();
  const day = today.getDay();
  const todayStr = today.toISOString().split('T')[0];
  const due = [
    ...dataStore.contacts.filter((c) => c.dailyTarget),
    ...dataStore.contacts.filter((c) => c.weeklyTarget && day === 6),
  ];

  for (const contact of due) {
    const todayLogs = dataStore.logs.filter((l) => l.contactId === contact.id && l.timestamp.startsWith(todayStr));
    const hasSent = todayLogs.some((l) => l.status === 'sent' || l.status === 'delivered');
    const hasReplied = todayLogs.some((l) => l.status === 'replied');

    if (!hasSent) {
      const message = getMessageForContact(contact);
      const canAutoSend = contact.channel === 'WhatsApp' && !!contact.phone && waStatus === 'ready';

      if (canAutoSend) {
        try {
          await sendWhatsAppMessage(contact.phone!, message);
          const entry: MessageLog = {
            id: Date.now().toString(),
            contactId: contact.id,
            timestamp: new Date().toISOString(),
            status: 'sent',
            content: message,
            method: 'auto',
          };
          dataStore.logs.push(entry);
          contact.lastContacted = entry.timestamp;
          saveJSON('logs.json', dataStore.logs);
          saveJSON('contacts.json', dataStore.contacts);
          mainWindow?.webContents.send('data-loaded', dataStore);
          showNotification(`Sent to ${contact.name}`, message);
          log.info(`Auto-sent to ${contact.name}`);
        } catch (err) {
          log.error(`Auto-send failed for ${contact.name}:`, err);
          showNotification(`Couldn't auto-send to ${contact.name}`, 'Open the app to send manually.');
          mainWindow?.webContents.send('reminder-due', { contact, message });
        }
      } else {
        showNotification(`Reminder: ${contact.name}`, message);
        mainWindow?.webContents.send('reminder-due', { contact, message });
      }
    } else if (hasSent && !hasReplied) {
      const sentLog = todayLogs.find((l) => l.status === 'sent');
      if (sentLog) {
        const hours = (today.getTime() - new Date(sentLog.timestamp).getTime()) / 3_600_000;
        if (hours >= dataStore.config.followUpHours) {
          showNotification(`Follow up: ${contact.name}`, `No reply yet from ${contact.name}.`);
          mainWindow?.webContents.send('follow-up-due', { contact });
        }
      }
    }
  }
}

function setupCronJobs(): void {
  cron.schedule('0 9 * * *', () => { checkReminders(); });   // parents daily 9am
  cron.schedule('0 15 * * 6', () => { checkReminders(); }); // uncles/aunts Saturday 3pm
  cron.schedule('0 * * * *', () => { checkReminders(); });  // hourly follow-up check
  log.info('Cron jobs scheduled');
}

// ── App lifecycle ─────────────────────────────────────────────────────────────

app.whenReady().then(() => {
  log.info('App ready');
  loadData();
  createWindow();
  createTray();
  setupCronJobs();
  setupAutoStart();
  initWhatsApp();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

// ── IPC handlers ──────────────────────────────────────────────────────────────

ipcMain.handle('get-data', () => dataStore);

ipcMain.handle('save-log', (_e, entry: MessageLog) => {
  dataStore.logs.push(entry);
  saveJSON('logs.json', dataStore.logs);
  const contact = dataStore.contacts.find((c) => c.id === entry.contactId);
  if (contact) {
    contact.lastContacted = entry.timestamp;
    saveJSON('contacts.json', dataStore.contacts);
  }
  return { success: true };
});

ipcMain.handle('mark-as-replied', (_e, contactId: string) => {
  const today = new Date().toISOString().split('T')[0];
  const entry = dataStore.logs.find(
    (l) => l.contactId === contactId && l.timestamp.startsWith(today) && (l.status === 'sent' || l.status === 'delivered')
  );
  if (entry) { entry.status = 'replied'; saveJSON('logs.json', dataStore.logs); }
  return { success: true };
});

ipcMain.handle('update-contact', (_e, contact: Contact) => {
  const i = dataStore.contacts.findIndex((c) => c.id === contact.id);
  if (i >= 0) { dataStore.contacts[i] = contact; saveJSON('contacts.json', dataStore.contacts); return { success: true }; }
  return { success: false };
});

ipcMain.handle('add-contact', (_e, contact: Contact) => {
  dataStore.contacts.push(contact);
  saveJSON('contacts.json', dataStore.contacts);
  return { success: true };
});

ipcMain.handle('show-notification', (_e, title: string, body: string) => { showNotification(title, body); });

ipcMain.handle('get-app-path', () => app.getPath('userData'));

ipcMain.handle('toggle-startup', (_e, enabled: boolean) => {
  dataStore.config.startupEnabled = enabled;
  saveJSON('config.json', dataStore.config);
  app.setLoginItemSettings({ openAtLogin: enabled, openAsHidden: true, path: app.getPath('exe') });
  return { success: true };
});

// WhatsApp IPC
ipcMain.handle('whatsapp-init', () => {
  initWhatsApp();
  return { status: waStatus };
});

ipcMain.handle('whatsapp-status', () => ({ status: waStatus }));

ipcMain.handle('whatsapp-send', async (_e, phone: string, message: string) => {
  await sendWhatsAppMessage(phone, message);
  return { success: true };
});

ipcMain.handle('whatsapp-disconnect', async () => {
  if (waClient) {
    await waClient.destroy();
    waClient = null;
    waStatus = 'disconnected';
    mainWindow?.webContents.send('whatsapp-status', waStatus);
  }
  return { success: true };
});
