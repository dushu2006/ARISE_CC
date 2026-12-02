# ARISE Quick Start Guide (For Beginners)

**What is ARISE?** A personal AI assistant that can run tasks, manage memories, and automate your computer.

**Current Status:** Core backend is working (Phases 1-3). Voice, automation, and AI agents coming next.

---

## 📋 What You Need (Install These First)

### 1. Install Required Software (One-time setup)

Open **PowerShell as Administrator** and run:

```powershell
# Install everything automatically
winget install Python.Python.3.11
winget install OpenJS.NodeJS
winget install Rustlang.Rust
winget install Redis.Redis
winget install Git.Git
winget install Microsoft.VisualStudio.2022.BuildTools
```

> **Note:** Restart PowerShell after installations.

### 2. Verify Installations

```powershell
python --version    # Should show 3.11+
node --version      # Should show 18+
rustc --version     # Should show 1.70+
redis-cli ping      # Should return PONG
```

---

## 🚀 Get ARISE Running

### Step 1: Open Project Folder
```powershell
cd D:\Projects\ARISE_CC
```

### Step 2: Install Python Dependencies
```powershell
cd core
poetry install
```
> Wait 2-5 minutes. This creates a virtual environment with all Python packages.

### Step 3: Setup Database
```powershell
poetry run alembic upgrade head
```
> Creates all database tables automatically.

### Step 4: Start Redis (Required - Keep This Window Open)
```powershell
# Open a NEW PowerShell window and run:
redis-server
```
> **Important:** Keep this window running! Redis handles messaging between components.

### Step 5: Set Security Keys (Required)
```powershell
# In your main project PowerShell window:
$env:ARISE_MASTER_ENCRYPTION_KEY = "abcdefghijklmnopqrstuvwxyz123456"
$env:ARISE_CREDENTIALS_KEY = "abcdefghijklmnopqrstuvwxyz1234"
```
> These keys encrypt your data. Use any 32-char and 32-char strings.

### Step 6: Start ARISE Backend
```powershell
# In your main project PowerShell window (D:\Projects\ARISE_CC\core):
poetry run uvicorn core.runtime.main:app --reload --port 8000
```

You should see:
```
INFO: Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
INFO: Started reloader process
```

---

## ✅ Test It Works

### 1. Open Browser
Go to: **http://localhost:8000/docs**

You'll see the **Swagger UI** - a visual interface to test all APIs.

### 2. Quick Health Check
Click **GET /api/v1/health/health** → **Try it out** → **Execute**

Should return:
```json
{
  "status": "healthy",
  "checks": {
    "database": "healthy",
    "redis": "healthy",
    "event_bus": "healthy"
  }
}
```

### 3. Test Memory System (Store a Memory)
1. Find **POST /api/v1/memory**
2. Click **Try it out**
3. Paste this in the request body:
```json
{
  "kind": "semantic",
  "content": "My first ARISE memory test",
  "confidence": 0.9,
  "tags": ["test", "first"]
}
```
4. Click **Execute** → You'll get a `memory_id` back

### 4. Test Task Engine (Run a Command)
1. Find **POST /api/v1/tasks**
2. Click **Try it out**
3. Paste:
```json
{
  "kind": "shell.exec",
  "name": "Test Command",
  "payload": { "command": "echo Hello from ARISE!" }
}
```
4. Click **Execute** → Task runs and returns output

### 5. Test Policy Engine (Check Permissions)
1. Find **POST /api/v1/policy/evaluate**
2. Click **Try it out**
3. Paste:
```json
{
  "capability": "filesystem.write",
  "resource": "C:\\Users\\YourName\\Documents\\test.txt"
}
```
4. Click **Execute** → Shows if action is allowed/denied/needs approval

---

## 🎯 What Just Happened?

| Component | What It Does | Tested? |
|-----------|--------------|---------|
| **Memory System** | Stores & searches your information | ✅ |
| **Task Engine** | Runs commands & scripts safely | ✅ |
| **Policy Engine** | Decides what actions are allowed | ✅ |
| **Model Router** | Connects to AI models (GPT, Claude, Gemini) | ⚠️ Needs API keys |
| **Security** | Encrypts data, blocks bad networks, detects attacks | ✅ |

---

## 🔑 Optional: Add AI Model API Keys

For the AI router to work, add your keys:

```powershell
# In PowerShell (replace with your actual keys):
$env:OPENAI_API_KEY = "sk-your-openai-key"
$env:ANTHROPIC_API_KEY = "sk-ant-your-anthropic-key"
$env:GOOGLE_API_KEY = "your-google-key"
```

Then test AI completion:
1. Go to **POST /api/v1/models/complete**
2. Try it out with:
```json
{
  "messages": [{ "role": "user", "content": "What is ARISE?" }],
  "task_type": "general"
}
```

---

## 🛑 Stop Everything

Press **Ctrl+C** in each PowerShell window:
1. ARISE backend (uvicorn)
2. Redis server

---

## 📁 Project Structure (Simple View)

```
D:\Projects\ARISE_CC\
├── core\              # Python backend (YOU ARE HERE)
│   ├── core/          # Main code
│   └── .venv\         # Python packages (created by poetry)
├── src\               # React frontend (not needed yet)
├── src-tauri\         # Desktop app (Rust) - not needed yet
├── config\            # Settings files
└── PREWORK\           # Design documents
```

---

## ❓ Common Problems & Fixes

| Problem | Fix |
|---------|-----|
| `poetry: command not found` | Restart PowerShell after installing Poetry |
| `redis-cli ping` fails | Run `redis-server` in separate window |
| `ModuleNotFoundError: numpy` | Run `poetry run pip install numpy` |
| Port 8000 already in use | Close other apps using port 8000, or change port in command |
| Database locked | Make sure only one `uvicorn` is running |

---

## 🎉 You're Done!

**What works now:**
- ✅ Store and search memories
- ✅ Run commands safely with approval
- ✅ Check permissions before actions
- ✅ Encrypted credential storage
- ✅ Network blocking for security
- ✅ Prompt injection detection

**Coming Next (Phases 4-7):**
- 🎤 Voice commands ("Hey ARISE...")
- 🖱️ Desktop automation (click, type, read screen)
- 🤖 AI agents that work together
- 🌐 Web interface
- 📦 Desktop app installer

---

## 📞 Need Help?

1. Check the **Swagger UI** at http://localhost:8000/docs - all APIs documented there
2. Look at `TESTING_GUIDE.md` for detailed testing
3. Look at `IMPLEMENTATION_CHECKLIST.md` for feature status
4. All design docs in `PREWORK/` folder

**That's it! You have a working AI assistant backend.** 🚀