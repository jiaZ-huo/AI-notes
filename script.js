const storageKeys = {
  tasks: "ai-field-notes-tasks-v1",
  theme: "ai-field-notes-theme-v1",
  project: "ai-field-notes-project-v1"
};

const templates = {
  concept: {
    goal: "理解机会成本，并判断一个选课决策",
    context: "我是大一学生，已经看过教材定义。我能复述概念，但遇到真实选择时不会比较。",
    constraint: "先别直接替我选；用校园生活例子；控制在 300 字左右",
    output: "一张三步判断表 + 两道检查题 + 一处常见误区",
    shape: (values) => [
      "请当我的学习教练，不要直接替我完成作业。",
      "",
      `我的目标：${values.goal}。`,
      `我的背景：${values.context}`,
      "",
      `先问我一个澄清问题，再按以下方式帮助我：`,
      "1. 用一句话解释核心概念；",
      "2. 用一个我能验证的生活例子展开；",
      "3. 指出一个常见误区和一个反例；",
      "4. 最后给我两道不显示答案的检查题。",
      "",
      `限制：${values.constraint}。`,
      `输出格式：${values.output}。`,
      "",
      "请明确标注你不确定的内容，不要编造数据或引用。"
    ].join("\n")
  },
  debug: {
    goal: "修复一个网页按钮点击后没有反应的问题",
    context: "这是一个纯 HTML/CSS/JavaScript 页面。控制台没有明显报错，按钮事件可能没有绑定成功。",
    constraint: "先诊断再改；只改必要文件；不要重写整个项目",
    output: "问题原因、最小修复方案、修改后的代码片段、验证步骤",
    shape: (values) => [
      "你是一名严谨的前端工程师。先检查问题，再提出最小修改。",
      "",
      `任务：${values.goal}。`,
      `已有信息：${values.context}`,
      `限制：${values.constraint}。`,
      "",
      "执行步骤：",
      "1. 先列出最可能的 2–3 个原因，并说明如何判断；",
      "2. 读取相关文件后再修改，不要猜测选择器或变量名；",
      "3. 只修复根因，保留原有设计；",
      "4. 实际运行或检查语法，并说明验证结果。",
      "",
      `请用这个格式输出：${values.output}。`,
      "如果无法确认，请明确说明，不要假装测试已经通过。"
    ].join("\n")
  },
  critique: {
    goal: "改进一个以校园安静时段为主题的网页项目",
    context: "首版已经有地图、采样时间和使用说明，但用户可能不知道数据如何采集、是否实时。",
    constraint: "优先解决可信度与理解成本；不要增加需要后端的复杂功能",
    output: "按严重程度排序的问题清单 + 三项最小改进 + 验收标准",
    shape: (values) => [
      "请作为严格但友善的评审者，审阅我的作品草稿。",
      "",
      `作品目标：${values.goal}。`,
      `已有情况：${values.context}`,
      `限制：${values.constraint}。`,
      "",
      "请从以下角度审阅：",
      "· 第一次打开的人能否在 30 秒内理解价值；",
      "· 数据、事实和 AI 生成内容是否容易混淆；",
      "· 是否有隐私、误导或可访问性问题；",
      "· 哪三件事最值得优先修改。",
      "",
      `输出：${values.output}。`,
      "请先给结论，再给理由。不要泛泛地说“加强设计”。"
    ].join("\n")
  },
  research: {
    goal: "整理校园热岛效应与夜间降温差异的相关资料",
    context: "我准备做 800 字科普，需要区分科学共识、推测和本地现象。",
    constraint: "只列可核实的来源；不要伪造论文；优先原始研究和官方报告",
    output: "概念框架 + 来源表 + 需要自行核实的 3 个问题",
    shape: (values) => [
      "请帮我建立资料框架，但不要替我写最终文章。",
      "",
      `研究问题：${values.goal}。`,
      `背景：${values.context}`,
      `证据要求：${values.constraint}。`,
      "",
      "请完成：",
      "1. 拆分 4–6 个核心概念，并说明它们之间的关系；",
      "2. 为每个关键事实寻找可追溯的原始来源；",
      "3. 用表格标注“来源、支持的观点、可能的局限”；",
      "4. 指出 3 个仅凭 AI 回答无法确认、必须自行查证的问题。",
      "",
      `输出格式：${values.output}。`,
      "所有无法提供可靠来源的内容都要明确标注为待核实。"
    ].join("\n")
  }
};

const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

function showToast(message) {
  const toast = $("#toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 1700);
}

async function copyText(text, successMessage = "已复制") {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMessage);
  } catch {
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.style.position = "fixed";
    helper.style.opacity = "0";
    document.body.appendChild(helper);
    helper.select();
    document.execCommand("copy");
    helper.remove();
    showToast(successMessage);
  }
}

function setStoredJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The page still works when storage is disabled.
  }
}

function getStoredJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function initializeTheme() {
  const saved = localStorage.getItem(storageKeys.theme);
  const preferredDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
  const theme = saved || (preferredDark ? "night" : "paper");
  document.documentElement.dataset.theme = theme;
  updateThemeLabel(theme);

  $("#themeToggle")?.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "paper" ? "night" : "paper";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(storageKeys.theme, next);
    } catch {
      // Ignore restricted storage.
    }
    updateThemeLabel(next);
  });
}

function updateThemeLabel(theme) {
  const label = $(".theme-label");
  if (label) label.textContent = theme === "night" ? "纸页" : "夜读";
  $("#themeToggle")?.setAttribute("aria-label", theme === "night" ? "切换到纸张主题" : "切换到夜读主题");
}

function initializeMenu() {
  const button = $("#menuButton");
  const nav = $("#siteNav");
  if (!button || !nav) return;

  button.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    button.setAttribute("aria-expanded", String(isOpen));
  });

  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      nav.classList.remove("open");
      button.setAttribute("aria-expanded", "false");
    }
  });
}

function initializePromptLab() {
  let activeTemplate = "concept";
  const fields = {
    goal: $("#promptGoal"),
    context: $("#promptContext"),
    constraint: $("#promptConstraint")
  };
  const outputNode = $("#promptTextOutput");
  const formOutputLabel = $("#promptFormat");

  if (!fields.goal || !fields.context || !fields.constraint || !formOutputLabel || !outputNode) return;

  const readValues = () => ({
    goal: fields.goal.value.trim() || "完成一个具体的学习任务",
    context: fields.context.value.trim() || "请先向我要背景信息",
    constraint: fields.constraint.value.trim() || "说明依据，不要编造",
    output: formOutputLabel.value.trim() || "分步骤输出，并给出检查方法"
  });

  const render = () => {
    outputNode.textContent = templates[activeTemplate].shape(readValues());
  };

  $$("[data-template]").forEach((button) => {
    button.addEventListener("click", () => {
      activeTemplate = button.dataset.template;
      const template = templates[activeTemplate];

      fields.goal.value = template.goal;
      fields.context.value = template.context;
      fields.constraint.value = template.constraint;
      formOutputLabel.value = template.output;

      $$("[data-template]").forEach((tab) => {
        const isActive = tab === button;
        tab.classList.toggle("active", isActive);
        tab.setAttribute("aria-selected", String(isActive));
      });

      render();
    });
  });

  [fields.goal, fields.context, fields.constraint, formOutputLabel].forEach((field) => {
    field.addEventListener("input", render);
  });

  $("#copyPrompt")?.addEventListener("click", () => {
    copyText(outputNode.textContent, "提示词已复制");
  });

  render();
}

function initializeProjectBuilder() {
  const form = $("#projectForm");
  const output = $("#generatedProject");
  if (!form || !output) return;

  const inputIds = ["projectTopic", "projectUser", "projectResult", "projectProof"];
  const inputs = inputIds.map((id) => document.getElementById(id));
  const saved = getStoredJson(storageKeys.project, null);

  if (saved && inputs.every(Boolean)) {
    inputs.forEach((input) => {
      if (saved[input.id]) input.value = saved[input.id];
    });
  }

  const dateNode = $("#projectDate");
  if (dateNode) {
    dateNode.textContent = new Intl.DateTimeFormat("zh-CN", {
      month: "2-digit",
      day: "2-digit"
    }).format(new Date()).replace("/", ".");
  }

  const render = () => {
    const values = Object.fromEntries(inputs.map((input) => [input.id, input.value.trim()]));
    output.textContent =
      `我想做一个“${values.projectTopic || "待填写"}”的项目。\n\n` +
      `目标用户是：${values.projectUser || "待填写"}\n\n` +
      `第一版只提供：${values.projectResult || "待填写"}\n\n` +
      `我会通过“${values.projectProof || "待填写"}”判断它是否值得继续。\n\n` +
      `暂不声称：实时性、准确性或因果关系，除非有对应证据。`;
    setStoredJson(storageKeys.project, values);
  };

  inputs.forEach((input) => input?.addEventListener("input", render));
  render();

  $("#copyProject")?.addEventListener("click", () => {
    copyText(output.textContent, "项目简报已复制");
  });
}

function initializeTasks() {
  const tasks = $$("[data-task]");
  if (!tasks.length) return;
  const saved = getStoredJson(storageKeys.tasks, {});

  const persist = () => {
    const state = {};
    tasks.forEach((task) => {
      state[task.dataset.task] = task.checked;
    });
    setStoredJson(storageKeys.tasks, state);
    updateTaskProgress(tasks);
  };

  tasks.forEach((task) => {
    task.checked = Boolean(saved[task.dataset.task]);
    task.addEventListener("change", persist);
  });

  updateTaskProgress(tasks);

  $("#resetTasks")?.addEventListener("click", () => {
    tasks.forEach((task) => {
      task.checked = false;
    });
    persist();
    showToast("本地进度已重置");
  });
}

function updateTaskProgress(tasks) {
  const done = tasks.filter((task) => task.checked).length;
  const text = $("#taskProgressText");
  const bar = $("#taskProgressBar");
  if (text) text.textContent = `${done} / ${tasks.length}`;
  if (bar) bar.style.width = `${(done / tasks.length) * 100}%`;
}

function initializeCopyCode() {
  $$(".copy-code").forEach((button) => {
    button.addEventListener("click", () => {
      const target = document.getElementById(button.dataset.copyTarget);
      if (target) copyText(target.textContent, "代码已复制");
    });
  });
}

function initializeNavigationState() {
  const sections = $$("main section[id]");
  const navLinks = $$(".site-nav a[href^='#'], .lesson-index a[href^='#']");
  if (!sections.length || !("IntersectionObserver" in window)) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const hash = `#${entry.target.id}`;
      navLinks.forEach((link) => {
        const isMatch = link.getAttribute("href") === hash;
        link.classList.toggle("active", isMatch);
        if (isMatch) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    });
  }, { rootMargin: "-28% 0px -62% 0px" });

  sections.forEach((section) => observer.observe(section));
}

function initializeReveals() {
  const reveals = $$(".reveal");
  if (!reveals.length) return;

  if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    reveals.forEach((item) => item.classList.add("visible"));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });

  reveals.forEach((item, index) => {
    item.style.transitionDelay = `${Math.min(index % 4, 3) * 55}ms`;
    observer.observe(item);
  });

  // A small fallback covers direct hash navigation and unusual browser states.
  window.setTimeout(() => {
    reveals.forEach((item) => {
      const rect = item.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        item.classList.add("visible");
      }
    });
  }, 650);
}

function initializeScrollProgress() {
  const progress = $("#readProgress");
  if (!progress) return;

  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? window.scrollY / max : 0;
    progress.style.width = `${Math.min(1, Math.max(0, ratio)) * 100}%`;
  };

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
}

initializeTheme();
initializeMenu();
initializePromptLab();
initializeProjectBuilder();
initializeTasks();
initializeCopyCode();
initializeNavigationState();
initializeReveals();
initializeScrollProgress();
