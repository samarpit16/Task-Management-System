// ================= LOGIN =================
function login(event) {
  event.preventDefault();

  let username = document.getElementById("username").value;
  let password = document.getElementById("password").value;

  fetch("http://localhost:8080/api/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ username, password })
  })
    .then(res => {
      if (!res.ok) throw new Error();
      return res.text(); // ✅ FIXED (was json)
    })
    .then(data => {
      if (data === "SUCCESS") { // ✅ FIXED
        localStorage.setItem("isLoggedIn", "true");
        window.location.href = "dashboard.html";
      } else {
        alert("Invalid username or password!");
      }
    })
    .catch(() => alert("Invalid username or password!"));
}

// ================= AUTH CHECK =================
if (window.location.pathname.includes("dashboard.html")) {
  if (localStorage.getItem("isLoggedIn") !== "true") {
    window.location.href = "index.html";
  }
}

// ================= LOGOUT =================
function logout() {
  localStorage.clear();
  window.location.href = "index.html";
}

// ================= GLOBAL TASKS =================
let tasks = [];

// ================= LOAD TASKS =================
function loadTasks() {
  fetch("http://localhost:8080/api/tasks")
    .then(res => res.json())
    .then(data => {
      tasks = data;
      updateUI();
    })
    .catch(err => console.error(err));
}

// ================= ADD TASK =================
function addTask() {

  let title = document.getElementById("title").value.trim();
  let description = document.getElementById("description").value.trim();
  let assignedTo = document.getElementById("assignedTo").value.trim();
  let creationDate = document.getElementById("creationDate").value;
  let deadline = document.getElementById("deadline").value;
  let status = document.getElementById("status").value;

  // ✅ VALIDATION (EMPTY CHECK)
  if (!title || !description || !assignedTo || !creationDate || !deadline || !status) {
    alert("Please fill all fields!");
    return;
  }

  // ✅ VALIDATION (DATE CHECK)
  let today = new Date().setHours(0,0,0,0);
  let created = new Date(creationDate).setHours(0,0,0,0);
  let due = new Date(deadline).setHours(0,0,0,0);

  if (created > today) {
    alert("Creation date cannot be in the future!");
    return;
  }

  if (due < created) {
    alert("Deadline cannot be before creation date!");
    return;
  }

  // ✅ CREATE TASK OBJECT
  let task = {
    title,
    description,
    assignedTo,
    creationDate,
    deadline,
    status
  };

  // ✅ API CALL
  fetch("http://localhost:8080/api/tasks", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(task)
  })
    .then(res => {
      if (!res.ok) throw new Error("Failed to add task");
      return res.json();
    })
    .then(() => {
      clearForm();
      loadTasks();
      logActivity(`Task "${task.title}" added`);
    })
    .catch(() => {
      alert("Error adding task!");
    });
}

// ================= DELETE TASK =================
function deleteTask(id) {

  fetch(`http://localhost:8080/api/tasks/${id}`, {
    method: "DELETE"
  })
    .then(() => {
      loadTasks();
      logActivity(`Task deleted`);
    });
}

// ================= MOVE TASK =================
function moveTask(id) {
  let task = tasks.find(t => t.id === id);

  if (!task) return;

  if (task.status === "PENDING") task.status = "IN_PROGRESS";
  else if (task.status === "IN_PROGRESS") task.status = "COMPLETED";

  fetch(`http://localhost:8080/api/tasks/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(task)
  })
    .then(() => {
      loadTasks();
      logActivity(`Task moved to ${task.status}`);
    });
}

// ================= UPDATE UI =================
function updateUI() {
  let pendingList = document.getElementById("pendingTasksList");
  let progressList = document.getElementById("progressTasksList");
  let completedList = document.getElementById("completedTasksList");

  if (!pendingList) return;

  pendingList.innerHTML = "";
  progressList.innerHTML = "";
  completedList.innerHTML = "";

  let pending = 0, progress = 0, completed = 0, overdue = 0;
  let today = new Date();

  tasks.forEach(task => {
    let div = document.createElement("div");
    div.className = "card p-2 mb-2";

    div.innerHTML = `
      <b>${task.title}</b><br>
      ${task.description || ""}<br>
      👤 ${task.assignedTo || ""}<br>
	  📅 Created: ${task.creationDate || "-"}<br>
      📅 ${task.deadline}<br>

      <button class="btn btn-sm btn-warning mt-2" onclick="moveTask(${task.id})">Next</button>
      <button class="btn btn-sm btn-danger mt-2" onclick="deleteTask(${task.id})">Delete</button>
    `;

    let taskDate = new Date(task.deadline);
    if (taskDate < today && task.status !== "COMPLETED") {
      overdue++;
    }

    if (task.status === "PENDING") {
      pending++;
      pendingList.appendChild(div);
    } else if (task.status === "IN_PROGRESS") {
      progress++;
      progressList.appendChild(div);
    } else {
      completed++;
      completedList.appendChild(div);
    }
  });

  let total = tasks.length;

  document.getElementById("totalTasks").innerText = total;
  document.getElementById("pendingTasks").innerText = pending;
  document.getElementById("completedTasks").innerText = completed;
  document.getElementById("overdueTasks").innerText = overdue;

  document.getElementById("pendingPercent").innerText =
    total ? Math.round((pending / total) * 100) + "%" : "0%";

  document.getElementById("progressPercent").innerText =
    total ? Math.round((progress / total) * 100) + "%" : "0%";

  document.getElementById("completedPercent").innerText =
    total ? Math.round((completed / total) * 100) + "%" : "0%";

  calculateInsights();
}

// ================= CLEAR FORM =================
function clearForm() {
  document.getElementById("title").value = "";
  document.getElementById("description").value = "";
  document.getElementById("assignedTo").value = "";
  document.getElementById("creationDate").value = "";
  document.getElementById("deadline").value = ""; // ✅ FIXED (removed userId)
}

// ================= ACTIVITY LOG =================
function logActivity(message) {
  let log = document.getElementById("activityLog");
  if (!log) return;

  let li = document.createElement("li");
  let time = new Date().toLocaleString();

  li.innerText = `${time} - ${message}`;
  log.prepend(li);
}

// ================= INSIGHTS =================
function calculateInsights() {
  let userCount = {};
  let nearest = null;

  tasks.forEach(task => {
    if (task.assignedTo) {
      userCount[task.assignedTo] =
        (userCount[task.assignedTo] || 0) + 1;
    }

    if (!nearest || new Date(task.deadline) < new Date(nearest)) {
      nearest = task.deadline;
    }
  });

  let topUser = "-";
  let max = 0;

  for (let user in userCount) {
    if (userCount[user] > max) {
      max = userCount[user];
      topUser = user;
    }
  }

  let completed = tasks.filter(t => t.status === "COMPLETED").length;

  document.getElementById("topUser").innerText = topUser;
  document.getElementById("nearestDeadline").innerText = nearest || "-";
  document.getElementById("completionRate").innerText =
    tasks.length ? Math.round((completed / tasks.length) * 100) + "%" : "0%";
}

// ================= INIT =================
window.onload = function () {
  loadTasks();
};