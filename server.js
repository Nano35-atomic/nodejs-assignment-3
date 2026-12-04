const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 3000;
const USERS_FILE = path.join(__dirname, "users.json");

app.use(express.json());

function readUsers() {
  if (!fs.existsSync(USERS_FILE)) {
    fs.writeFileSync(USERS_FILE, "[]", "utf8");
  }
  const data = fs.readFileSync(USERS_FILE, "utf8").trim();
  return data ? JSON.parse(data) : [];
}

function writeUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), "utf8");
}

// 1. Add User (POST /user)
app.post("/user", (req, res) => {
  const { name, age, email } = req.body;
  if (!name || age === undefined || !email) {
    return res.status(400).json({ message: "name, age, and email are required" });
  }

  const users = readUsers();
  const emailExists = users.some((u) => u.email === email);
  if (emailExists) {
    return res.status(409).json({ message: "Email already exists" });
  }

  const nextId = users.length > 0 ? Math.max(...users.map((u) => Number(u.id) || 0)) + 1 : 1;
  const newUser = {
    id: nextId,
    name,
    age: Number(age),
    email,
  };

  users.push(newUser);
  writeUsers(users);
  res.status(201).json({ message: "User added successfully", user: newUser });
});

// 2. Update User by ID (PATCH /user/:id)
app.patch("/user/:id", (req, res) => {
  const id = Number(req.params.id);
  const users = readUsers();
  const userIndex = users.findIndex((u) => Number(u.id) === id);

  if (userIndex === -1) {
    return res.status(404).json({ message: "User not found" });
  }

  const { name, age, email } = req.body;
  if (email && email !== users[userIndex].email) {
    const emailTaken = users.some((u, idx) => idx !== userIndex && u.email === email);
    if (emailTaken) {
      return res.status(409).json({ message: "Email already exists" });
    }
  }

  if (name !== undefined) users[userIndex].name = name;
  if (age !== undefined) users[userIndex].age = Number(age);
  if (email !== undefined) users[userIndex].email = email;

  writeUsers(users);
  res.json({ message: "User updated successfully", user: users[userIndex] });
});

// 3. Delete User by ID (DELETE /user/:id)
app.delete("/user/:id", (req, res) => {
  const id = Number(req.params.id);
  const users = readUsers();
  const userIndex = users.findIndex((u) => Number(u.id) === id);

  if (userIndex === -1) {
    return res.status(404).json({ message: "User not found" });
  }

  const deletedUser = users.splice(userIndex, 1)[0];
  writeUsers(users);
  res.json({ message: "User deleted successfully", user: deletedUser });
});

// 4. Get User by Name (GET /user/getByName?name=...)
app.get("/user/getByName", (req, res) => {
  const nameQuery = (req.query.name || "").trim().toLowerCase();
  const users = readUsers();
  const matchedUsers = users.filter((u) => String(u.name).toLowerCase() === nameQuery);

  if (matchedUsers.length === 0) {
    return res.status(404).json({ message: "User not found" });
  }

  res.json(matchedUsers.length === 1 ? matchedUsers[0] : matchedUsers);
});

// 5. Get All Users (GET /user)
app.get("/user", (req, res) => {
  const users = readUsers();
  res.json(users);
});

// 6. Filter Users by Min Age (GET /user/filter?minAge=...)
app.get("/user/filter", (req, res) => {
  const minAge = Number(req.query.minAge);
  if (Number.isNaN(minAge)) {
    return res.status(400).json({ message: "minAge query parameter must be a number" });
  }

  const users = readUsers();
  const filteredUsers = users.filter((u) => Number(u.age) >= minAge);
  res.json(filteredUsers);
});

// 7. Get User by ID (GET /user/:id)
app.get("/user/:id", (req, res) => {
  const id = Number(req.params.id);
  const users = readUsers();
  const user = users.find((u) => Number(u.id) === id);

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  res.json(user);
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});