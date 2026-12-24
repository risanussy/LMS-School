"use client";

import { useEffect } from "react";
import { useLanguage } from "@/components/ui/LanguageProvider";
import { translateUiText } from "@/lib/ui-dict-en";
import type { Language } from "@/lib/i18n";

const SKIP_TAGS = new Set([
  "SCRIPT",
  "STYLE",
  "NOSCRIPT",
  "TEXTAREA",
  "CODE",
  "PRE",
]);

const TRANSLATABLE_ATTRS = ["placeholder", "title", "aria-label"] as const;

const originalTextMap = new WeakMap<Text, string>();
const appliedTextMap = new WeakMap<Text, string>();
const originalAttrMap = new WeakMap<Element, Map<string, string>>();
const appliedAttrMap = new WeakMap<Element, Map<string, string>>();

function shouldSkipElement(el: Element | null): boolean {
  let cur: Element | null = el;
  while (cur) {
    if (SKIP_TAGS.has(cur.tagName.toUpperCase())) return true;
    if (cur.hasAttribute("data-no-translate")) return true;
    if (cur.getAttribute("contenteditable") === "true") return true;
    cur = cur.parentElement;
  }
  return false;
}

function translatePreservingWhitespace(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const translated = translateUiText(trimmed);
  if (translated === null || translated === trimmed) return null;
  const idx = raw.indexOf(trimmed);
  const leading = raw.slice(0, idx);
  const trailing = raw.slice(idx + trimmed.length);
  return `${leading}${translated}${trailing}`;
}

function processTextNode(node: Text, lang: Language) {
  const current = node.nodeValue ?? "";
  if (!current.trim()) return;

  if (lang === "en") {
    if (appliedTextMap.has(node) && current === appliedTextMap.get(node)) {
      return;
    }
    if (shouldSkipElement(node.parentElement)) return;
    const translated = translatePreservingWhitespace(current);
    if (translated !== null && translated !== current) {
      originalTextMap.set(node, current);
      appliedTextMap.set(node, translated);
      node.nodeValue = translated;
    } else {
      originalTextMap.delete(node);
      appliedTextMap.delete(node);
    }
  } else {
    if (appliedTextMap.has(node) && current === appliedTextMap.get(node)) {
      const orig = originalTextMap.get(node);
      appliedTextMap.delete(node);
      originalTextMap.delete(node);
      if (orig !== undefined && orig !== current) {
        node.nodeValue = orig;
      }
    } else {
      appliedTextMap.delete(node);
      originalTextMap.delete(node);
    }
  }
}

function processElementAttrs(el: Element, lang: Language) {
  if (shouldSkipElement(el)) return;
  for (const attr of TRANSLATABLE_ATTRS) {
    if (!el.hasAttribute(attr)) continue;
    const current = el.getAttribute(attr) ?? "";
    if (!current.trim()) continue;

    let origMap = originalAttrMap.get(el);
    let appMap = appliedAttrMap.get(el);

    if (lang === "en") {
      if (appMap?.get(attr) === current) continue;
      const translated = translateUiText(current.trim());
      if (translated !== null && translated !== current) {
        if (!origMap) {
          origMap = new Map();
          originalAttrMap.set(el, origMap);
        }
        if (!appMap) {
          appMap = new Map();
          appliedAttrMap.set(el, appMap);
        }
        origMap.set(attr, current);
        appMap.set(attr, translated);
        el.setAttribute(attr, translated);
      } else {
        origMap?.delete(attr);
        appMap?.delete(attr);
      }
    } else {
      if (appMap?.get(attr) === current) {
        const orig = origMap?.get(attr);
        appMap.delete(attr);
        origMap?.delete(attr);
        if (orig !== undefined && orig !== current) {
          el.setAttribute(attr, orig);
        }
      } else {
        appMap?.delete(attr);
        origMap?.delete(attr);
      }
    }
  }
}

function walkNode(root: Node, lang: Language) {
  if (root.nodeType === Node.TEXT_NODE) {
    processTextNode(root as Text, lang);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) {
    return;
  }
  if (root.nodeType === Node.ELEMENT_NODE) {
    const el = root as Element;
    if (shouldSkipElement(el)) return;
    processElementAttrs(el, lang);
  }
  const walker = document.createTreeWalker(
    root,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
  );
  let node = walker.nextNode();
  while (node) {
    if (node.nodeType === Node.TEXT_NODE) {
      processTextNode(node as Text, lang);
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      processElementAttrs(node as Element, lang);
    }
    node = walker.nextNode();
  }
}

export function AutoI18n() {
  const { lang } = useLanguage();

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.title = lang === "en" ? "ION EDU — School LMS" : "ION EDU — LMS Sekolah";
    walkNode(document.body, lang);

    if (lang !== "en") return;

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === "characterData") {
          if (m.target.nodeType === Node.TEXT_NODE) {
            processTextNode(m.target as Text, "en");
          }
        } else if (m.type === "attributes") {
          if (m.target.nodeType === Node.ELEMENT_NODE) {
            processElementAttrs(m.target as Element, "en");
          }
        } else if (m.type === "childList") {
          m.addedNodes.forEach((added) => walkNode(added, "en"));
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...TRANSLATABLE_ATTRS],
    });

    return () => observer.disconnect();
  }, [lang]);

  return null;
}
