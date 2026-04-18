import type { BgMessage, BgResponse, UserSettings } from "../types";
import { DEFAULT_SETTINGS } from "../types";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export function parseFormValues(form: {
  enabled: boolean;
  minRating: string;
  minVoteCount: string;
  highlightColor: string;
}): UserSettings {
  return {
    enabled: form.enabled,
    minRating: parseFloat(form.minRating) || DEFAULT_SETTINGS.minRating,
    minVoteCount: parseInt(form.minVoteCount, 10) || DEFAULT_SETTINGS.minVoteCount,
    highlightColor: form.highlightColor,
  };
}

export function applySettingsToForm(
  settings: UserSettings,
  els: {
    enabled: HTMLInputElement;
    minRating: HTMLInputElement;
    minVoteCount: HTMLInputElement;
    highlightColor: HTMLInputElement;
    colorHex: HTMLElement;
  }
) {
  els.enabled.checked = settings.enabled;
  els.minRating.value = String(settings.minRating);
  els.minVoteCount.value = String(settings.minVoteCount);
  els.highlightColor.value = settings.highlightColor;
  els.colorHex.textContent = settings.highlightColor.toUpperCase();
}

function initPopup() {
  const enabledEl = $<HTMLInputElement>("enabled");
  const minRatingEl = $<HTMLInputElement>("minRating");
  const minVoteCountEl = $<HTMLInputElement>("minVoteCount");
  const highlightColorEl = $<HTMLInputElement>("highlightColor");
  const colorHexEl = $("colorHex");
  const btnSave = $("btnSave");
  const savedMsg = $("savedMsg");

  if (!enabledEl || !minRatingEl || !btnSave) return;

  function loadSettings() {
    chrome.runtime.sendMessage({ type: "GET_SETTINGS" } satisfies BgMessage, (res: BgResponse) => {
      const s: UserSettings = res.success && "settings" in res ? res.settings : DEFAULT_SETTINGS;
      applySettingsToForm(s, {
        enabled: enabledEl,
        minRating: minRatingEl,
        minVoteCount: minVoteCountEl,
        highlightColor: highlightColorEl,
        colorHex: colorHexEl,
      });
    });
  }

  function saveSettings() {
    const settings = parseFormValues({
      enabled: enabledEl.checked,
      minRating: minRatingEl.value,
      minVoteCount: minVoteCountEl.value,
      highlightColor: highlightColorEl.value,
    });
    const msg: BgMessage = { type: "SAVE_SETTINGS", settings };
    chrome.runtime.sendMessage(msg, () => {
      savedMsg.textContent = "저장되었습니다 ✓";
      setTimeout(() => (savedMsg.textContent = ""), 2000);
    });
  }

  highlightColorEl.addEventListener("input", () => {
    colorHexEl.textContent = highlightColorEl.value.toUpperCase();
  });

  btnSave.addEventListener("click", saveSettings);
  loadSettings();
}

initPopup();
