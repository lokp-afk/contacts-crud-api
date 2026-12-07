const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 8080;
const DATA_FILE = path.join(__dirname, "contacts.json");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.get("/", (req, res) => {
  const pub = path.join(__dirname, "public", "index.html");
  res.sendFile(fs.existsSync(pub) ? pub : path.join(__dirname, "index.html"));
});

function readContacts() {
  if (!fs.existsSync(DATA_FILE)) return [];
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

function writeContacts(list) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(list, null, 2), "utf8");
}

function handleError(res, reason, message, code = 500) {
  console.log("Ошибка:", reason);
  res.status(code).json({ error: message });
}

// GET /v1/contact — получить список всех контактов
app.get("/v1/contact", (req, res) => {
  res.status(200).json(readContacts());
});

// POST /v1/contact — добавить новый контакт
app.post("/v1/contact", (req, res) => {
  const body = req.body || {};
  if (!body.name || !String(body.name).trim()) {
    return handleError(res, "Invalid input", "Поле name обязательно", 400);
  }
  const contacts = readContacts();
  const newContact = {
    _id: crypto.randomBytes(12).toString("hex"),
    name: String(body.name).trim(),
    email: body.email ? String(body.email).trim() : "",
    phone: {
      mobile: body.phone?.mobile ? String(body.phone.mobile).trim() : "",
      work: body.phone?.work ? String(body.phone.work).trim() : ""
    },
    createDate: new Date().toISOString()
  };
  contacts.push(newContact);
  writeContacts(contacts);
  res.status(201).json(newContact);
});

// DELETE /v1/contact — удалить все контакты
app.delete("/v1/contact", (req, res) => {
  writeContacts([]);
  res.status(200).json({ deletedAll: true });
});

// GET /v1/contact/:uid — получить контакт по ID
app.get("/v1/contact/:uid", (req, res) => {
  const contact = readContacts().find((c) => c._id === req.params.uid);
  if (!contact) return handleError(res, "Not found", "Контакт не найден", 404);
  res.status(200).json(contact);
});

// PUT /v1/contact/:uid — обновить контакт по ID
app.put("/v1/contact/:uid", (req, res) => {
  const contacts = readContacts();
  const idx = contacts.findIndex((c) => c._id === req.params.uid);
  if (idx === -1) return handleError(res, "Not found", "Контакт не найден", 404);

  const body = req.body || {};
  contacts[idx] = {
    ...contacts[idx],
    name: body.name !== undefined ? String(body.name).trim() : contacts[idx].name,
    email: body.email !== undefined ? String(body.email).trim() : contacts[idx].email,
    phone: {
      mobile: body.phone?.mobile !== undefined ? String(body.phone.mobile) : contacts[idx].phone.mobile,
      work: body.phone?.work !== undefined ? String(body.phone.work) : contacts[idx].phone.work
    }
  };
  writeContacts(contacts);
  res.status(200).json(contacts[idx]);
});

// DELETE /v1/contact/:uid — удалить контакт по ID
app.delete("/v1/contact/:uid", (req, res) => {
  const contacts = readContacts();
  const idx = contacts.findIndex((c) => c._id === req.params.uid);
  if (idx === -1) return handleError(res, "Not found", "Контакт не найден", 404);

  contacts.splice(idx, 1);
  writeContacts(contacts);
  res.status(200).json(req.params.uid);
});

app.listen(PORT, () => {
  console.log(`Сервер телефонного справочника запущен: http://localhost:${PORT}`);
});
