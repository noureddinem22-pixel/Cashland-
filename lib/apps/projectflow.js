import { AppInputError, asEnum, asList, asNumber, asString } from "./validation.js";

const STATUSES = ["todo", "doing", "review", "done"];

function detectCycles(tasks) {
  const state = new Map();
  const cycles = [];
  const stack = [];

  function visit(id) {
    const current = state.get(id);
    if (current === "done") return;
    if (current === "visiting") {
      const start = stack.indexOf(id);
      cycles.push([...stack.slice(start), id]);
      return;
    }
    state.set(id, "visiting");
    stack.push(id);
    const task = tasks.find((entry) => entry.id === id);
    for (const dependency of task?.dependsOn || []) {
      visit(dependency);
    }
    stack.pop();
    state.set(id, "done");
  }

  for (const task of tasks) visit(task.id);
  return cycles;
}

export function planProject(input = {}) {
  const raw = asList(input.tasks, { name: "tasks", min: 1, max: 200 });
  const wipLimit = asNumber(input.wipLimit, {
    name: "wipLimit",
    min: 1,
    max: 50,
    required: false,
    fallback: 3,
    integer: true,
  });

  const tasks = raw.map((task, index) => {
    const id = asString(task?.id, { name: `tasks[${index}].id`, max: 80 });
    const title = asString(task?.title, {
      name: `tasks[${index}].title`,
      max: 200,
    });
    const status = asEnum(task?.status, STATUSES, {
      name: `tasks[${index}].status`,
    });
    const estimate = asNumber(task?.estimate, {
      name: `tasks[${index}].estimate`,
      min: 0,
      max: 100,
      required: false,
      fallback: 1,
    });
    const dependsOn = Array.isArray(task?.dependsOn)
      ? task.dependsOn.filter((dependency) => typeof dependency === "string")
      : [];
    return {
      id,
      title,
      status,
      estimate,
      dependsOn,
      owner: asString(task?.owner, {
        name: `tasks[${index}].owner`,
        max: 80,
        required: false,
        fallback: "",
      }),
    };
  });

  const ids = new Set();
  for (const task of tasks) {
    if (ids.has(task.id)) {
      throw new AppInputError(
        `Identifiant de tâche dupliqué : ${task.id}.`,
        "DUPLICATE_TASK",
      );
    }
    ids.add(task.id);
  }
  for (const task of tasks) {
    for (const dependency of task.dependsOn) {
      if (!ids.has(dependency)) {
        throw new AppInputError(
          `La tâche ${task.id} dépend d'une tâche inconnue : ${dependency}.`,
          "UNKNOWN_DEPENDENCY",
        );
      }
    }
  }

  const cycles = detectCycles(tasks);
  const doneIds = new Set(
    tasks.filter((task) => task.status === "done").map((task) => task.id),
  );
  const ready = tasks.filter(
    (task) =>
      task.status !== "done" &&
      task.dependsOn.every((dependency) => doneIds.has(dependency)),
  );
  const blocked = tasks.filter(
    (task) =>
      task.status !== "done" &&
      task.dependsOn.some((dependency) => !doneIds.has(dependency)),
  );

  const inDegree = new Map(tasks.map((task) => [task.id, task.dependsOn.length]));
  const queue = tasks
    .filter((task) => task.dependsOn.length === 0)
    .map((task) => task.id)
    .sort();
  const order = [];
  while (queue.length > 0) {
    const id = queue.shift();
    order.push(id);
    for (const task of tasks) {
      if (task.dependsOn.includes(id)) {
        inDegree.set(task.id, inDegree.get(task.id) - 1);
        if (inDegree.get(task.id) === 0) queue.push(task.id);
      }
    }
    queue.sort();
  }
  for (const task of tasks) {
    if (!order.includes(task.id)) order.push(task.id);
  }

  const doing = tasks.filter((task) => task.status === "doing");
  const wipBreaches =
    doing.length > wipLimit
      ? [{ limit: wipLimit, count: doing.length, tasks: doing.map((task) => task.id) }]
      : [];

  const nextActions = ready
    .slice()
    .sort((a, b) => a.estimate - b.estimate || a.title.localeCompare(b.title))
    .slice(0, 5)
    .map((task) => ({ id: task.id, title: task.title, estimate: task.estimate }));

  return {
    taskCount: tasks.length,
    order,
    cycles,
    ready: ready.map((task) => task.id),
    blocked: blocked.map((task) => task.id),
    wipBreaches,
    totalEstimate: tasks
      .filter((task) => task.status !== "done")
      .reduce((total, task) => total + task.estimate, 0),
    nextActions,
    gate: cycles.length > 0 ? "blocked" : "ok",
    tasks,
  };
}
