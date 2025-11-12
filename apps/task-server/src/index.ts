import express from "express";
import multer from "multer";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { spawn, ChildProcess } from "child_process";
dotenv.config();

const app = express();
const upload = multer({ dest: process.env.STORAGE_DIR || "storage" });
app.use(express.json());

const SECRET = process.env.JWT_SECRET || "supersecret";
const ALLOWED_COMMANDS = ["ls", "echo", "cat", "npm run build", "ping"];
const runningTasks = new Map<string, ChildProcess>();

// JWT Authorization middleware
app.use((req, res, next) => {
  if (
    req.path.startsWith("/upload") ||
    req.path.startsWith("/tasks") ||
    req.path.startsWith("/logs")
  ) {
    const authHeader = req.headers.authorization;
    if (!authHeader)
      return res.status(401).json({ error: "Missing auth" });
    try {
      jwt.verify(authHeader.split(" ")[1], SECRET);
      next();
    } catch {
      return res.status(401).json({ error: "Invalid token" });
    }
  } else {
    next();
  }
});

// Upload endpoint
app.post("/upload", upload.single("file"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded" });
  }
  res.json({ message: "File uploaded successfully", path: req.file.path });
});

// Run task endpoint
app.post("/tasks/run", (req, res) => {
  const { name, commands } = req.body;

  if (!name || !Array.isArray(commands) || commands.length === 0) {
    return res.status(400).json({ error: "Invalid request: name and commands are required" });
  }

  if (runningTasks.has(name)) {
    return res.status(409).json({ error: `Task "${name}" is already running` });
  }

  // Validate all commands
  for (const cmd of commands) {
    const cmdName = cmd.split(" ")[0];
    if (!ALLOWED_COMMANDS.includes(cmdName)) {
      return res.status(400).json({ error: `Command "${cmdName}" not allowed` });
    }
  }

  let index = 0;
  const runNext = () => {
    if (index >= commands.length) {
      runningTasks.delete(name);
      return;
    }
    const command = commands[index];
    const child = spawn(command, { shell: true });
    runningTasks.set(name, child);

    child.stdout.on("data", (data) => {
      console.log(`[${name}] stdout: ${data}`);
    });

    child.stderr.on("data", (data) => {
      console.error(`[${name}] stderr: ${data}`);
    });

    child.on("exit", (code) => {
      console.log(`[${name}] exited with code ${code}`);
      index++;
      runNext();
    });
  };

  runNext();

  res.json({ message: "Task started", name });
});

app.get("/logs/:name", (req, res) => {
  const name = req.params.name;
  const task = runningTasks.get(name);
  if (!task) {
    return res.status(404).json({ error: "Task not found" });
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const send = (type: "stdout" | "stderr", data: Buffer) => {
    res.write(`event: ${type}\ndata: ${data.toString()}\n\n`);
  };

  task.stdout?.on("data", (data) => send("stdout", data));
  task.stderr?.on("data", (data) => send("stderr", data));

  task.on("exit", () => {
    res.write("event: end\ndata: Task finished\n\n");
    res.end();
  });

  req.on("close", () => {
    // Clean up listeners
    task.stdout?.removeAllListeners("data");
    task.stderr?.removeAllListeners("data");
  });
});

app.delete("/tasks/:name", (req, res) => {
  const name = req.params.name;
  const task = runningTasks.get(name);
  if (!task) {
    return res.status(404).json({ error: "Task not found" });
  }

  task.kill();
  runningTasks.delete(name);

  res.json({ message: `Task ${name} killed` });
});

// You can add log streaming and kill task endpoints here

app.listen(process.env.PORT || 5000, () => console.log("Task server running"));
