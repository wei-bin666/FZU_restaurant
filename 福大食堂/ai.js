(function (root) {
  "use strict";

  const state = {
    checked: false,
    enabled: false,
    mode: "local",
    reason: "offline",
    model: "",
  };

  function snapshot() {
    return {
      checked: state.checked,
      enabled: state.enabled,
      mode: state.mode,
      reason: state.reason,
      model: state.model,
    };
  }

  async function init() {
    if (typeof fetch !== "function") {
      state.checked = true;
      return snapshot();
    }

    try {
      const response = await fetch("/api/health", { cache: "no-store" });
      if (!response.ok) throw new Error("health_failed");
      const data = await response.json();
      state.enabled = Boolean(data && data.enabled);
      state.mode = state.enabled ? "ai" : "local";
      state.reason = (data && data.reason) || "";
      state.model = (data && data.model) || "";
    } catch (error) {
      state.enabled = false;
      state.mode = "local";
      state.reason = "offline";
      state.model = "";
    }

    state.checked = true;
    return snapshot();
  }

  async function chat(payload) {
    if (!state.enabled) throw new Error("ai_disabled");

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload || {}),
        signal: controller.signal,
      });

      if (!response.ok) {
        const detail = await response.json().catch(() => ({}));
        const error = new Error(
          (detail && detail.message) || `请求失败（HTTP ${response.status}）`
        );
        error.status = response.status;
        error.code = (detail && detail.error) || "ai_request_failed";
        error.detail = (detail && detail.detail) || "";
        error.upstreamStatus = (detail && detail.upstreamStatus) || null;
        error.upstreamCode = (detail && detail.upstreamCode) || null;
        error.requestId = (detail && detail.requestId) || "";
        throw error;
      }

      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }

  function markOffline() {
    state.enabled = false;
    state.mode = "local";
    state.reason = "request_failed";
  }

  root.FzuAI = {
    init,
    chat,
    status: snapshot,
    markOffline,
  };
})(typeof window !== "undefined" ? window : globalThis);