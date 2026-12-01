// On-screen repetition latency, shown when the URL contains ?debug=voice.

export function createVoiceDebugPanel(enabled) {
  let panel = null;

  return {
    update(stats) {
      if (!enabled) return;
      if (!panel) {
        panel = document.createElement("pre");
        panel.id = "voice-debug-panel";
        panel.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:9999;margin:0;padding:8px 10px;"
          + "font:11px/1.4 ui-monospace,monospace;color:#fff;background:rgba(0,0,0,.72);border-radius:8px;pointer-events:none;";
        document.body.appendChild(panel);
      }
      const summary = stats.summary();
      const last = stats.last;
      panel.textContent = summary.turns
        ? `last ${last.ms} ms${last.preparedEarly ? " (early)" : ""} · first ${summary.firstMs} ms\n`
          + `median ${summary.medianMs} · p90 ${summary.p90Ms} · max ${summary.maxMs}\n`
          + `turns ${summary.turns} · early ${summary.preparedEarly} · fallback ${summary.fallbacks}`
        : `voice debug: waiting for first turn · fallback ${summary.fallbacks}`;
    },
  };
}
