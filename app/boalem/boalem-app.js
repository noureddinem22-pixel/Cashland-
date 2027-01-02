"use client";

import Link from "next/link";
import { Icon, Markdown, MODE_ICONS } from "./boalem-render.js";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  BRAND,
  HUMOR,
  MODES,
  PERSONAS,
  PROVERBS,
  SCRIPTS,
  SOURCES,
  WILAYAS,
  uiText,
} from "../../lib/boalem/content.js";

const STORE_KEY = "boalem.state.v1";
const THEME_KEY = "boalem.theme.v1";
const MAX_CONVERSATIONS = 30;
const MAX_HISTORY = 8;

const DEFAULT_SETTINGS = Object.freeze({
  persona: "boulam",
  wilaya: "",
  script: "ar",
  humor: "gentle",
  local: "",
});

function subscribeColorScheme(callback) {
  const query = window.matchMedia("(prefers-color-scheme: dark)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function readColorScheme() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function newId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `b-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function makeTitle(text) {
  return String(text || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 64);
}

function downloadFile(name, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function conversationToMarkdown(conversation) {
  const lines = [
    `# ${conversation.title || "BOALEM"}`,
    "",
    `_${new Date(conversation.createdAt).toISOString()}_`,
    "",
  ];
  for (const message of conversation.messages) {
    lines.push(
      `## ${message.role === "user" ? "Vous / نتا" : "BOALEM · بوعلام"}`,
      "",
      message.content,
      "",
    );
  }
  return lines.join("\n");
}

export default function BoalemApp() {
  const t = useCallback((key) => uiText(key, "ar"), []);
  const tf = useCallback((key) => uiText(key, "fr"), []);

  const [loaded, setLoaded] = useState(false);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [themeChoice, setThemeChoice] = useState("system");
  const systemDark = useSyncExternalStore(
    subscribeColorScheme,
    readColorScheme,
    () => false,
  );
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [mode, setMode] = useState("chat");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
  const [voice, setVoice] = useState(false);
  const [listening, setListening] = useState(false);
  const [proverbIndex, setProverbIndex] = useState(0);

  const textareaRef = useRef(null);
  const threadRef = useRef(null);
  const abortRef = useRef(null);
  const revealRef = useRef({ timer: null });
  const recognitionRef = useRef(null);
  const toastTimer = useRef(null);

  const resolvedTheme =
    themeChoice === "system" ? (systemDark ? "dark" : "light") : themeChoice;
  const activeConversation = useMemo(
    () => conversations.find((item) => item.id === activeId) || null,
    [conversations, activeId],
  );
  const messages = useMemo(
    () => activeConversation?.messages || [],
    [activeConversation],
  );
  const currentMode = MODES.find((item) => item.id === mode) || MODES[0];
  const proverb = PROVERBS[proverbIndex % PROVERBS.length];

  const filteredConversations = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return conversations;
    return conversations.filter((conversation) => {
      if ((conversation.title || "").toLowerCase().includes(term)) return true;
      return conversation.messages.some((message) =>
        message.content.toLowerCase().includes(term),
      );
    });
  }, [conversations, search]);

  const showToast = useCallback((message) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2200);
  }, []);

  /* ------------------------------------------------------------ persistance */

  // L'historique vit dans le navigateur : il ne peut être lu qu'après le montage,
  // sinon le rendu serveur et le premier rendu client divergeraient. C'est le cas
  // documenté « lire une source externe au montage », que la règle signale par
  // prudence : aucun autre chemin ne préserve l'hydratation.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed?.conversations)) {
          setConversations(parsed.conversations.slice(0, MAX_CONVERSATIONS));
        }
        if (parsed?.settings && typeof parsed.settings === "object") {
          setSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
        }
        if (typeof parsed?.mode === "string" && MODES.some((item) => item.id === parsed.mode)) {
          setMode(parsed.mode);
        }
        if (typeof parsed?.sidebarOpen === "boolean") setSidebarOpen(parsed.sidebarOpen);
      }
      const storedTheme = window.localStorage.getItem(THEME_KEY);
      if (["light", "dark", "system"].includes(storedTheme)) setThemeChoice(storedTheme);
    } catch {
      /* stockage indisponible : la conversation reste utilisable */
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded || busy) return;
    try {
      window.localStorage.setItem(
        STORE_KEY,
        JSON.stringify({ conversations, settings, mode, sidebarOpen }),
      );
    } catch {
      /* quota plein : on continue sans historique durable */
    }
  }, [loaded, busy, conversations, settings, mode, sidebarOpen]);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(THEME_KEY, themeChoice);
    } catch {
      /* ignore */
    }
  }, [loaded, themeChoice]);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  /* --------------------------------------------------------------- helpers */

  const focusComposer = useCallback(() => {
    const node =
      document.getElementById("boalem-draft") ||
      document.getElementById("boalem-draft-chat");
    node?.focus();
  }, []);

  const upsertConversation = useCallback(
    (conversationId, nextMessages, titleSeed) => {
      setConversations((previous) => {
        const now = Date.now();
        const existing = previous.find((item) => item.id === conversationId);
        const updated = existing
          ? {
              ...existing,
              messages: nextMessages,
              title: existing.title || makeTitle(titleSeed),
              updatedAt: now,
            }
          : {
              id: conversationId,
              title: makeTitle(titleSeed),
              mode,
              messages: nextMessages,
              createdAt: now,
              updatedAt: now,
            };
        const others = previous.filter((item) => item.id !== conversationId);
        return [updated, ...others]
          .sort((a, b) => b.updatedAt - a.updatedAt)
          .slice(0, MAX_CONVERSATIONS);
      });
    },
    [mode],
  );

  const patchMessage = useCallback((conversationId, messageId, patch) => {
    setConversations((previous) =>
      previous.map((conversation) =>
        conversation.id === conversationId
          ? {
              ...conversation,
              updatedAt: Date.now(),
              messages: conversation.messages.map((message) =>
                message.id === messageId ? { ...message, ...patch } : message,
              ),
            }
          : conversation,
      ),
    );
  }, []);

  const stopReveal = useCallback(() => {
    if (revealRef.current.timer) {
      clearTimeout(revealRef.current.timer);
      revealRef.current.timer = null;
    }
  }, []);

  const speak = useCallback(
    (text) => {
      if (!voice || !text || typeof window === "undefined" || !window.speechSynthesis) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text.slice(0, 1200));
      utterance.lang = settings.script === "fr" ? "fr-FR" : "ar-DZ";
      window.speechSynthesis.speak(utterance);
    },
    [voice, settings.script],
  );

  const requestReply = useCallback(
    async (conversationId, priorMessages, titleSeed) => {
      const assistantId = newId();
      const placeholder = {
        id: assistantId,
        role: "assistant",
        content: "",
        streaming: true,
        at: Date.now(),
      };
      upsertConversation(conversationId, [...priorMessages, placeholder], titleSeed);
      setBusy(true);
      setError("");
      setStatus(t("thinking"));

      const controller = new AbortController();
      abortRef.current = controller;
      const history = priorMessages.slice(-MAX_HISTORY).map((message) => ({
        role: message.role,
        content: message.content,
      }));

      try {
        const response = await fetch("/api/boalem", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            message: priorMessages[priorMessages.length - 1]?.content || "",
            history: history.slice(0, -1),
            mode,
            ...settings,
          }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data?.code || "BOALEM_UNAVAILABLE");
        const text = String(data.reply || "").trim();
        if (!text) throw new Error("BOALEM_EMPTY");

        const reduced =
          typeof window !== "undefined" &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        if (reduced || text.length < 60) {
          patchMessage(conversationId, assistantId, {
            content: text,
            streaming: false,
            engine: data.engine || null,
            degraded: data.degraded === true,
            model: data.model || null,
          });
        } else {
          await new Promise((resolve) => {
            let index = 0;
            const step = Math.max(2, Math.ceil(text.length / 120));
            const tick = () => {
              index = Math.min(text.length, index + step);
              patchMessage(conversationId, assistantId, {
                content: text.slice(0, index),
                streaming: index < text.length,
                engine: index < text.length ? null : data.engine || null,
                degraded: data.degraded === true,
                model: data.model || null,
                full: text,
              });
              if (index < text.length) {
                revealRef.current.timer = setTimeout(tick, 24);
              } else {
                revealRef.current.timer = null;
                resolve();
              }
            };
            revealRef.current.timer = setTimeout(tick, 24);
          });
        }
        setStatus("");
        speak(text);
      } catch (caught) {
        stopReveal();
        if (caught?.name === "AbortError") {
          setStatus(t("stopped"));
          patchMessage(conversationId, assistantId, { streaming: false, stopped: true });
        } else {
          setError(t("errorGeneric"));
          setStatus("");
          patchMessage(conversationId, assistantId, {
            content: t("errorGeneric"),
            streaming: false,
            error: true,
          });
        }
      } finally {
        abortRef.current = null;
        setBusy(false);
        window.setTimeout(() => focusComposer(), 20);
      }
    },
    [focusComposer, mode, patchMessage, settings, speak, stopReveal, t, upsertConversation],
  );

  const send = useCallback(
    async (rawText) => {
      const text = String(rawText ?? draft).trim();
      if (!text || busy) return;
      const conversationId = activeConversation?.id || newId();
      if (!activeId) setActiveId(conversationId);
      const userMessage = { id: newId(), role: "user", content: text, at: Date.now() };
      const prior = [...(activeConversation?.messages || []), userMessage];
      setDraft("");
      await requestReply(conversationId, prior, text);
    },
    [activeConversation, activeId, busy, draft, requestReply],
  );

  const regenerate = useCallback(
    async (messageId) => {
      if (busy || !activeConversation) return;
      const index = activeConversation.messages.findIndex((item) => item.id === messageId);
      if (index < 0) return;
      let userIndex = index;
      while (userIndex >= 0 && activeConversation.messages[userIndex].role !== "user") {
        userIndex -= 1;
      }
      if (userIndex < 0) return;
      const trimmed = activeConversation.messages.slice(0, index);
      setError("");
      await requestReply(
        activeConversation.id,
        trimmed,
        trimmed[userIndex]?.content || activeConversation.title,
      );
    },
    [activeConversation, busy, requestReply],
  );

  const stop = useCallback(() => {
    stopReveal();
    abortRef.current?.abort();
    setStatus(t("stopped"));
  }, [stopReveal, t]);

  const startNewChat = useCallback(
    (nextMode = mode) => {
      if (busy) stop();
      setActiveId(null);
      setDraft("");
      setError("");
      setStatus("");
      setMobileOpen(false);
      setMode(nextMode);
      setTimeout(focusComposer, 30);
    },
    [busy, focusComposer, mode, stop],
  );

  const deleteConversation = useCallback(
    (conversationId) => {
      setConversations((previous) =>
        previous.filter((conversation) => conversation.id !== conversationId),
      );
      if (activeId === conversationId) setActiveId(null);
    },
    [activeId],
  );

  const clearActive = useCallback(() => {
    if (!activeConversation) return;
    if (!window.confirm(t("confirmClear"))) return;
    const id = activeConversation.id;
    setConversations((previous) => previous.filter((conversation) => conversation.id !== id));
    setActiveId(null);
    setDraft("");
  }, [activeConversation, t]);

  const exportJson = useCallback(() => {
    if (!activeConversation) return;
    downloadFile(
      `boalem-${activeConversation.id}.json`,
      JSON.stringify(
        { app: "BOALEM", exportedAt: new Date().toISOString(), conversation: activeConversation },
        null,
        2,
      ),
      "application/json",
    );
    showToast(t("exportedToast"));
  }, [activeConversation, showToast, t]);

  const exportMarkdown = useCallback(() => {
    if (!activeConversation) return;
    downloadFile(
      `boalem-${activeConversation.id}.md`,
      conversationToMarkdown(activeConversation),
      "text/markdown",
    );
    showToast(t("exportedToast"));
  }, [activeConversation, showToast, t]);

  const copyText = useCallback(
    async (text) => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(t("copiedToast"));
      } catch {
        setStatus(t("copyFailed"));
      }
    },
    [showToast, t],
  );

  const cycleTheme = useCallback(() => {
    setThemeChoice((previous) => {
      if (previous === "system") return systemDark ? "light" : "dark";
      if (previous === "dark") return "light";
      return "system";
    });
  }, [systemDark]);

  /* ----------------------------------------------------------------- effects */

  useEffect(() => {
    const onKeyDown = (event) => {
      const meta = event.metaKey || event.ctrlKey;
      if (meta && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
        return;
      }
      if (meta && event.shiftKey && event.key.toLowerCase() === "o") {
        event.preventDefault();
        startNewChat();
        return;
      }
      if (event.key === "Escape") {
        setPaletteOpen(false);
        setSettingsOpen(false);
        setShortcutsOpen(false);
        setMobileOpen(false);
        return;
      }
      const target = event.target;
      const typing =
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (!typing && event.key === "/") {
        event.preventDefault();
        focusComposer();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [focusComposer, startNewChat]);

  useEffect(() => {
    const node = textareaRef.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${Math.min(node.scrollHeight, 240)}px`;
  }, [draft]);

  useEffect(() => {
    const node = threadRef.current;
    if (!node) return;
    const onScroll = () => {
      const distance = node.scrollHeight - node.scrollTop - node.clientHeight;
      setAtBottom(distance < 90);
      setScrolled(node.scrollTop > 8);
    };
    onScroll();
    node.addEventListener("scroll", onScroll, { passive: true });
    return () => node.removeEventListener("scroll", onScroll);
  }, [activeId]);

  useEffect(() => {
    if (!atBottom || messages.length === 0) return;
    const node = threadRef.current;
    if (!node) return;
    node.scrollTop = node.scrollHeight;
  }, [messages, atBottom]);

  useEffect(
    () => () => {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      stopReveal();
    },
    [stopReveal],
  );

  /* -------------------------------------------------------------------- voix */

  const toggleListening = useCallback(() => {
    if (typeof window === "undefined") return;
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setStatus(t("micUnavailable"));
      return;
    }
    if (listening) {
      recognitionRef.current?.stop?.();
      setListening(false);
      return;
    }
    const recognition = recognitionRef.current || new Recognition();
    recognitionRef.current = recognition;
    recognition.lang = settings.script === "fr" ? "fr-FR" : "ar-DZ";
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      setDraft((previous) => (previous ? `${previous} ${transcript}` : transcript).slice(0, 1600));
      setStatus("");
    };
    recognition.onerror = () => {
      setListening(false);
      setStatus(t("micDenied"));
    };
    recognition.onend = () => setListening(false);
    try {
      recognition.start();
      setListening(true);
      setStatus(t("micStop"));
    } catch {
      setStatus(t("micUnavailable"));
    }
  }, [listening, settings.script, t]);

  const toggleVoice = useCallback(() => {
    if (typeof window !== "undefined" && !window.speechSynthesis) {
      setStatus(t("voiceUnavailable"));
      return;
    }
    setVoice((previous) => !previous);
  }, [t]);

  /* ---------------------------------------------------------------- commandes */

  // Les commandes ne portent que des données : la palette renvoie un identifiant
  // et l'exécution (qui touche refs et état) reste dans un gestionnaire d'événement.
  const commands = [];
  commands.push({ id: "new", label: t("newChat"), hint: "⌘⇧O", icon: "plus" });
  commands.push({ id: "home", label: t("home"), icon: "arrow-left" });
  commands.push({ id: "settings", label: t("commandSettings"), icon: "settings" });
  commands.push({
    id: "theme",
    label: t("commandTheme"),
    icon: resolvedTheme === "dark" ? "sun" : "moon",
  });
  commands.push({ id: "shortcuts", label: t("shortcuts"), icon: "command" });
  for (const item of MODES) {
    commands.push({
      id: `mode:${item.id}`,
      label: `${t("commandMode")} · ${item.ar}`,
      hint: item.fr,
      icon: "spark",
    });
  }
  if (activeConversation) {
    commands.push({ id: "export-json", label: t("exportJson"), icon: "download" });
    commands.push({ id: "export-md", label: t("exportMd"), icon: "download" });
    commands.push({ id: "clear", label: t("clearChat"), icon: "trash" });
  }

  const runCommand = useCallback(
    (commandId) => {
      setPaletteOpen(false);
      if (commandId === "new" || commandId === "home") {
        startNewChat();
        return;
      }
      if (commandId === "settings") {
        setSettingsOpen(true);
        return;
      }
      if (commandId === "theme") {
        cycleTheme();
        return;
      }
      if (commandId === "shortcuts") {
        setShortcutsOpen(true);
        return;
      }
      if (commandId === "export-json") {
        exportJson();
        return;
      }
      if (commandId === "export-md") {
        exportMarkdown();
        return;
      }
      if (commandId === "clear") {
        clearActive();
        return;
      }
      if (commandId.startsWith("mode:")) {
        const next = commandId.slice(5);
        if (MODES.some((item) => item.id === next)) {
          setMode(next);
          setTimeout(focusComposer, 20);
        }
      }
    },
    [clearActive, cycleTheme, exportJson, exportMarkdown, focusComposer, startNewChat],
  );

  const onComposerKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      send();
    }
  };

  const chooseSuggestion = (text) => {
    setDraft(text);
    setTimeout(focusComposer, 20);
  };

  const explainProverb = () => {
    setMode("proverb");
    setDraft(`فسّرلي هذا المثل: ${proverb.text}، واعطيني مثال نقدر نستعملو اليوم.`);
    setTimeout(focusComposer, 20);
  };

  const showHome = !activeConversation;
  const conversationMode =
    MODES.find((item) => item.id === activeConversation?.mode) || currentMode;

  return (
    <div className="boalem" id="boalem-app" data-theme={resolvedTheme}>
      <div
        className="boalem-shell"
        data-sidebar={sidebarOpen ? "open" : "closed"}
        data-mobile-open={mobileOpen ? "true" : "false"}
      >
        {mobileOpen ? (
          <div
            className="boalem-mobile-scrim boalem-mobile-only"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
        ) : null}

        <aside className="boalem-sidebar" aria-label={t("conversations")}>
          <Link className="boalem-sidebar-brand" href="/">
            <span className="boalem-mark" aria-hidden="true">
              ب
            </span>
            <span>
              <strong>{BRAND.name}</strong>
              <small>{BRAND.taglineAr}</small>
            </span>
          </Link>

          <button type="button" className="boalem-new" onClick={() => startNewChat()}>
            <Icon name="plus" size={16} />
            {t("newChat")}
            <small className="boalem-desktop-only">{tf("newChat")}</small>
          </button>

          <label className="boalem-search">
            <Icon name="search" size={16} />
            <span className="boalem-live">{t("searchConversations")}</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("searchConversations")}
              aria-label={t("searchConversations")}
            />
          </label>

          <div className="boalem-history-head">
            <span>{t("conversations")}</span>
            <span>{conversations.length}</span>
          </div>

          <ul className="boalem-history">
            {conversations.length === 0 ? (
              <li className="boalem-empty-history">{t("noConversations")}</li>
            ) : filteredConversations.length === 0 ? (
              <li className="boalem-empty-history">{t("noResults")}</li>
            ) : (
              filteredConversations.map((conversation) => (
                <li
                  key={conversation.id}
                  className="boalem-history-item"
                  data-active={conversation.id === activeId ? "true" : "false"}
                >
                  <button
                    type="button"
                    className="boalem-history-open"
                    onClick={() => {
                      setActiveId(conversation.id);
                      setMode(conversation.mode || "chat");
                      setMobileOpen(false);
                    }}
                    aria-current={conversation.id === activeId ? "true" : undefined}
                  >
                    <span className="boalem-history-title" dir="auto">
                      {conversation.title || t("untitled")}
                    </span>
                    <span className="boalem-history-meta">{conversation.messages.length}</span>
                  </button>
                  <button
                    type="button"
                    className="boalem-history-delete"
                    aria-label={`${t("deleteChat")} — ${conversation.title || t("untitled")}`}
                    onClick={() => deleteConversation(conversation.id)}
                  >
                    <Icon name="trash" size={15} />
                  </button>
                </li>
              ))
            )}
          </ul>

          <div className="boalem-sidebar-foot">
            <button
              type="button"
              className="boalem-side-link"
              onClick={() => setSettingsOpen(true)}
            >
              <Icon name="settings" size={17} />
              {t("settings")}
            </button>
            <button
              type="button"
              className="boalem-side-link"
              onClick={() => setPaletteOpen(true)}
            >
              <Icon name="command" size={17} />
              {t("paletteTitle")}
              <small>⌘K</small>
            </button>
            <button type="button" className="boalem-side-link" onClick={toggleVoice}>
              <Icon name={voice ? "volume" : "volume-off"} size={17} />
              {voice ? t("voiceOn") : t("voiceOff")}
            </button>
            <small>{t("historyNote")}</small>
          </div>
        </aside>

        <div className="boalem-main">
          <header className="boalem-topbar" data-scrolled={scrolled ? "true" : "false"}>
            <button
              type="button"
              className="boalem-icon-btn boalem-mobile-only"
              onClick={() => setMobileOpen(true)}
              aria-label={t("sidebarToggle")}
            >
              <Icon name="menu" />
            </button>
            <button
              type="button"
              className="boalem-icon-btn boalem-desktop-only"
              onClick={() => setSidebarOpen((open) => !open)}
              aria-label={t("sidebarToggle")}
              aria-pressed={sidebarOpen}
            >
              <Icon name="panel" />
            </button>

            <span className="boalem-engine">
              <span
                className="boalem-dot"
                data-state={busy ? "busy" : activeConversation ? "local" : "live"}
              />
              <span className="boalem-desktop-only">
                {busy ? t("thinking") : t("liveEngine")}
              </span>
              <span className="boalem-mobile-only">{BRAND.nameAr}</span>
            </span>

            <span className="boalem-topbar-spacer" />

            <button
              type="button"
              className="boalem-kbd boalem-desktop-only"
              onClick={() => setPaletteOpen(true)}
            >
              <Icon name="command" size={14} />K
            </button>
            <button
              type="button"
              className="boalem-icon-btn"
              onClick={cycleTheme}
              aria-label={t("theme")}
              title={`${t("theme")} · ${tf("theme")}`}
            >
              <Icon name={resolvedTheme === "dark" ? "sun" : "moon"} />
            </button>
            <button
              type="button"
              className="boalem-icon-btn"
              onClick={() => setSettingsOpen(true)}
              aria-label={t("settings")}
              title={t("settings")}
            >
              <Icon name="settings" />
            </button>
            <button
              type="button"
              className="boalem-icon-btn"
              onClick={() => startNewChat()}
              aria-label={t("newChat")}
              title={t("newChat")}
            >
              <Icon name="plus" />
            </button>
          </header>

          <main
            id="contenu"
            className={showHome ? "boalem-home" : "boalem-thread"}
            ref={threadRef}
          >
            {showHome ? (
              <>
                <section className="boalem-hero">
                  <svg
                    className="boalem-hero-art"
                    viewBox="0 0 96 96"
                    role="img"
                    aria-label={`${BRAND.name} — ${BRAND.taglineAr}`}
                  >
                    <rect
                      x="3"
                      y="3"
                      width="90"
                      height="90"
                      rx="30"
                      fill="#edc598"
                      stroke="var(--gold)"
                      strokeWidth="3"
                    />
                    <circle cx="35" cy="38" r="5" fill="#173e36" />
                    <circle cx="61" cy="38" r="5" fill="#173e36" />
                    <path
                      d="M33 60c7 8 23 8 30 0"
                      fill="none"
                      stroke="#173e36"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                  </svg>
                  <p className="boalem-eyebrow">
                    {BRAND.name} · {BRAND.taglineFr}
                  </p>
                  <h1 className="boalem-wordmark">{BRAND.nameAr}</h1>
                  <p className="boalem-tagline">{t("heroTagline")}</p>
                </section>

                <div className="boalem-modes" role="group" aria-label={t("modeHelp")}>
                  {MODES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="boalem-chip"
                      aria-pressed={mode === item.id}
                      onClick={() => setMode(item.id)}
                      title={item.fr}
                    >
                      <Icon name={MODE_ICONS[item.id] || "spark"} size={16} />
                      {item.ar}
                    </button>
                  ))}
                </div>

                <div className="boalem-composer">
                  <div className="boalem-composer-box">
                    <label className="boalem-live" htmlFor="boalem-draft">
                      {t("composerLabel")}
                    </label>
                    <textarea
                      id="boalem-draft"
                      ref={textareaRef}
                      value={draft}
                      rows={1}
                      maxLength={1600}
                      placeholder={currentMode.placeholderAr}
                      onChange={(event) => setDraft(event.target.value)}
                      onKeyDown={onComposerKeyDown}
                      aria-describedby="boalem-mode-help"
                    />
                    <div className="boalem-composer-row">
                      <button
                        type="button"
                        className="boalem-tool"
                        onClick={toggleListening}
                        aria-pressed={listening}
                      >
                        <Icon name="mic" size={16} />
                        {listening ? t("micStop") : t("mic")}
                      </button>
                      <span className="boalem-topbar-spacer" />
                      <button
                        type="button"
                        className="boalem-send"
                        onClick={() => send()}
                        disabled={!draft.trim() || busy}
                        aria-label={t("send")}
                        data-busy={busy ? "true" : "false"}
                      >
                        <Icon name={busy ? "stop" : "send"} />
                      </button>
                    </div>
                  </div>
                  <p className="boalem-composer-hint" id="boalem-mode-help">
                    <span>{currentMode.helpAr}</span>
                    <bdi dir="ltr"> · {currentMode.helpFr}</bdi>
                  </p>
                </div>

                <div className="boalem-suggests">
                  {currentMode.suggestions.map((suggestion) => (
                    <button
                      key={suggestion.ar}
                      type="button"
                      className="boalem-suggest"
                      onClick={() => chooseSuggestion(suggestion.ar)}
                    >
                      <span>{t("suggestionsTitle")}</span>
                      <span>{suggestion.ar}</span>
                    </button>
                  ))}
                </div>

                <section className="boalem-proverb-card" aria-label={t("proverbOfDay")}>
                  <p className="boalem-eyebrow">{t("proverbOfDay")}</p>
                  <blockquote>{proverb.text}</blockquote>
                  <p lang="fr" dir="ltr">
                    {proverb.latin} — {proverb.fr}
                  </p>
                  <p>{proverb.meaning}</p>
                  <div className="boalem-row">
                    <button
                      type="button"
                      className="boalem-btn"
                      onClick={() =>
                        setProverbIndex((index) => (index + 1) % PROVERBS.length)
                      }
                    >
                      {t("proverbNext")}
                    </button>
                    <button
                      type="button"
                      className="boalem-btn"
                      data-variant="primary"
                      onClick={explainProverb}
                    >
                      {t("proverbExplain")}
                    </button>
                  </div>
                </section>

                <details className="boalem-disclosure">
                  <summary>{t("sourcesTitle")}</summary>
                  <p>{t("privacy")}</p>
                  <p>
                    {t("sourceProverbs")} :{" "}
                    <a href={SOURCES.proverbs.url} target="_blank" rel="noopener noreferrer">
                      {SOURCES.proverbs.label}
                    </a>
                  </p>
                  <p>
                    {t("sourceWilayas")} :{" "}
                    <a href={SOURCES.wilayas.url} target="_blank" rel="noopener noreferrer">
                      {SOURCES.wilayas.label}
                    </a>{" "}
                    ({WILAYAS.length})
                  </p>
                  <p>{t("disclaimer")}</p>
                </details>
              </>
            ) : (
              <>
                <div className="boalem-thread-head">
                  <h2 className="boalem-thread-title" dir="auto">
                    {activeConversation.title || t("untitled")}
                  </h2>
                  <span className="boalem-badge">{conversationMode.ar}</span>
                </div>

                <div role="log" aria-live="polite" aria-relevant="additions text">
                  {messages.map((message) => (
                    <article
                      key={message.id}
                      className="boalem-msg"
                      data-role={message.role}
                      aria-label={message.role === "user" ? t("you") : t("bot")}
                    >
                      <span className="boalem-avatar" aria-hidden="true">
                        {message.role === "user" ? "ن" : "ب"}
                      </span>
                      <div className="boalem-msg-body">
                        <div className="boalem-msg-who">
                          <strong>{message.role === "user" ? t("you") : t("bot")}</strong>
                          {message.role === "assistant" && message.degraded ? (
                            <span className="boalem-badge" data-tone="gold">
                              {t("engineBadgeLocal")}
                            </span>
                          ) : null}
                          {message.stopped ? (
                            <span className="boalem-badge">{t("stopped")}</span>
                          ) : null}
                        </div>

                        {message.streaming && !message.content ? (
                          <div className="boalem-thinking">
                            {t("thinking")}
                            <span aria-hidden="true">
                              <i />
                              <i />
                              <i />
                            </span>
                          </div>
                        ) : (
                          <>
                            <Markdown text={message.content} />
                            {message.streaming ? (
                              <span className="boalem-caret" aria-hidden="true" />
                            ) : null}
                          </>
                        )}

                        <div className="boalem-msg-actions">
                          {message.content ? (
                            <button
                              type="button"
                              className="boalem-msg-action"
                              onClick={() => copyText(message.content)}
                            >
                              <Icon name="copy" size={14} />
                              {t("copy")}
                            </button>
                          ) : null}
                          {message.role === "assistant" && !message.streaming ? (
                            <button
                              type="button"
                              className="boalem-msg-action"
                              onClick={() => regenerate(message.id)}
                              disabled={busy}
                            >
                              <Icon name="refresh" size={14} />
                              {t("regenerate")}
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>

                {error ? <p className="boalem-error">{error}</p> : null}
              </>
            )}
          </main>

          {!showHome ? (
            <>
              {!atBottom ? (
                <button
                  type="button"
                  className="boalem-scroll-pill"
                  onClick={() => {
                    const node = threadRef.current;
                    if (node) node.scrollTop = node.scrollHeight;
                  }}
                >
                  <Icon name="arrow-down" size={14} />
                  {t("scrollBottom")}
                </button>
              ) : null}
              <div className="boalem-bottom-composer">
                <div className="boalem-composer-box">
                  <label className="boalem-live" htmlFor="boalem-draft-chat">
                    {t("composerLabel")}
                  </label>
                  <textarea
                    id="boalem-draft-chat"
                    ref={textareaRef}
                    value={draft}
                    rows={1}
                    maxLength={1600}
                    placeholder={currentMode.placeholderAr}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={onComposerKeyDown}
                  />
                  <div className="boalem-composer-row">
                    <button
                      type="button"
                      className="boalem-tool"
                      onClick={toggleListening}
                      aria-pressed={listening}
                    >
                      <Icon name="mic" size={16} />
                      {listening ? t("micStop") : t("mic")}
                    </button>
                    <button
                      type="button"
                      className="boalem-tool"
                      onClick={() => setSettingsOpen(true)}
                    >
                      <Icon name="settings" size={16} />
                      {t("settings")}
                    </button>
                    <span className="boalem-topbar-spacer" />
                    {busy ? (
                      <button
                        type="button"
                        className="boalem-send"
                        onClick={stop}
                        aria-label={t("stop")}
                        data-busy="true"
                      >
                        <Icon name="stop" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="boalem-send"
                        onClick={() => send()}
                        disabled={!draft.trim()}
                        aria-label={t("send")}
                      >
                        <Icon name="send" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="boalem-composer-hint">{t("disclaimer")}</p>
              </div>
            </>
          ) : null}
        </div>
      </div>

      <p className="boalem-live" role="status" aria-live="polite">
        {status}
      </p>

      {paletteOpen ? (
        <CommandPalette
          commands={commands}
          onCommand={runCommand}
          onClose={() => setPaletteOpen(false)}
          labels={{
            title: t("paletteTitle"),
            placeholder: t("palettePlaceholder"),
            hint: t("paletteHint"),
            empty: t("noResults"),
          }}
        />
      ) : null}

      {settingsOpen ? (
        <SettingsPanel
          settings={settings}
          onSettings={(patch) => setSettings((previous) => ({ ...previous, ...patch }))}
          onReset={() => setSettings(DEFAULT_SETTINGS)}
          onClose={() => setSettingsOpen(false)}
          voice={voice}
          onVoice={toggleVoice}
          labels={{
            title: t("settingsTitle"),
            persona: t("persona"),
            wilaya: t("wilaya"),
            wilayaNone: t("wilayaNone"),
            wilayaHint: t("wilayaHint"),
            script: t("script"),
            humor: t("humor"),
            local: t("localExpression"),
            localHint: t("localHint"),
            close: t("close"),
            reset: t("reset"),
            voiceOn: t("voiceOn"),
            voiceOff: t("voiceOff"),
          }}
        />
      ) : null}

      {shortcutsOpen ? (
        <Modal
          title={t("shortcutsTitle")}
          onClose={() => setShortcutsOpen(false)}
          closeLabel={t("close")}
        >
          <div className="boalem-shortcuts">
            <div>
              <span>{t("shortcutSend")}</span>
              <span>Enter</span>
            </div>
            <div>
              <span>{t("shortcutPalette")}</span>
              <span>⌘K</span>
            </div>
            <div>
              <span>{t("shortcutNew")}</span>
              <span>⌘⇧O</span>
            </div>
            <div>
              <span>{t("shortcutEscape")}</span>
              <span>Esc</span>
            </div>
          </div>
        </Modal>
      ) : null}

      {toast ? (
        <div className="boalem-toast" role="status">
          <span>{toast}</span>
        </div>
      ) : null}
    </div>
  );
}

function Modal({ title, children, onClose, closeLabel }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <div
      className="boalem-scrim"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="boalem-panel"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        ref={ref}
      >
        <div className="boalem-panel-head">
          <h2>{title}</h2>
          <span className="boalem-topbar-spacer" />
          <button
            type="button"
            className="boalem-icon-btn"
            onClick={onClose}
            aria-label={closeLabel}
          >
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function CommandPalette({ commands, onCommand, onClose, labels }) {
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const inputRef = useRef(null);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return commands;
    return commands.filter((command) =>
      `${command.label} ${command.hint || ""}`.toLowerCase().includes(term),
    );
  }, [commands, query]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const run = (command) => {
    if (!command) return;
    onCommand(command.id);
  };

  return (
    <div
      className="boalem-scrim"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="boalem-palette" role="dialog" aria-modal="true" aria-label={labels.title}>
        <input
          ref={inputRef}
          className="boalem-palette-input"
          type="text"
          value={query}
          placeholder={labels.placeholder}
          aria-label={labels.placeholder}
          onChange={(event) => {
            setQuery(event.target.value);
            setIndex(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setIndex((current) => Math.min(current + 1, filtered.length - 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setIndex((current) => Math.max(current - 1, 0));
            } else if (event.key === "Enter") {
              event.preventDefault();
              run(filtered[index]);
            } else if (event.key === "Escape") {
              event.preventDefault();
              onClose();
            }
          }}
        />
        <ul className="boalem-palette-list" role="listbox" aria-label={labels.title}>
          {filtered.length === 0 ? (
            <li className="boalem-palette-empty">{labels.empty}</li>
          ) : (
            filtered.map((command, commandIndex) => (
              <li
                key={command.id}
                role="option"
                aria-selected={commandIndex === index}
                className="boalem-palette-item"
                data-active={commandIndex === index ? "true" : "false"}
                onMouseEnter={() => setIndex(commandIndex)}
                onClick={() => run(command)}
              >
                <Icon name={command.icon} size={16} />
                {command.label}
                {command.hint ? <small>{command.hint}</small> : null}
              </li>
            ))
          )}
        </ul>
        <p className="boalem-palette-hint">{labels.hint}</p>
      </div>
    </div>
  );
}

function SettingsPanel({ settings, onSettings, onReset, onClose, voice, onVoice, labels }) {
  return (
    <Modal title={labels.title} onClose={onClose} closeLabel={labels.close}>
      <div className="boalem-field">
        <label htmlFor="boalem-persona">{labels.persona}</label>
        <select
          id="boalem-persona"
          value={settings.persona}
          onChange={(event) => onSettings({ persona: event.target.value })}
        >
          {PERSONAS.map((item) => (
            <option key={item.id} value={item.id}>
              {item.ar} · {item.fr}
            </option>
          ))}
        </select>
      </div>

      <div className="boalem-field">
        <label htmlFor="boalem-wilaya">{labels.wilaya}</label>
        <select
          id="boalem-wilaya"
          value={settings.wilaya}
          onChange={(event) => onSettings({ wilaya: event.target.value })}
        >
          <option value="">{labels.wilayaNone}</option>
          {WILAYAS.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        <small>{labels.wilayaHint}</small>
      </div>

      <div className="boalem-field">
        <label htmlFor="boalem-script">{labels.script}</label>
        <select
          id="boalem-script"
          value={settings.script}
          onChange={(event) => onSettings({ script: event.target.value })}
        >
          {SCRIPTS.map((item) => (
            <option key={item.id} value={item.id}>
              {item.ar}
            </option>
          ))}
        </select>
      </div>

      <div className="boalem-field">
        <label htmlFor="boalem-humor">{labels.humor}</label>
        <select
          id="boalem-humor"
          value={settings.humor}
          onChange={(event) => onSettings({ humor: event.target.value })}
        >
          {HUMOR.map((item) => (
            <option key={item.id} value={item.id}>
              {item.ar} · {item.fr}
            </option>
          ))}
        </select>
      </div>

      <div className="boalem-field">
        <label htmlFor="boalem-local">{labels.local}</label>
        <input
          id="boalem-local"
          type="text"
          maxLength={220}
          value={settings.local}
          placeholder={labels.localHint}
          onChange={(event) => onSettings({ local: event.target.value })}
        />
        <small>{labels.localHint}</small>
      </div>

      <div className="boalem-panel-foot">
        <button type="button" className="boalem-btn" onClick={onVoice} aria-pressed={voice}>
          <Icon name={voice ? "volume" : "volume-off"} size={15} />
          {voice ? labels.voiceOn : labels.voiceOff}
        </button>
        <span className="boalem-topbar-spacer" />
        <button type="button" className="boalem-btn" onClick={onReset}>
          {labels.reset}
        </button>
        <button type="button" className="boalem-btn" data-variant="primary" onClick={onClose}>
          {labels.close}
        </button>
      </div>
    </Modal>
  );
}
