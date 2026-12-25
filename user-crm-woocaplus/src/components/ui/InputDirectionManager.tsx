"use client";

import { useEffect } from "react";

const LTR_HINTS = /email|mail|password|pass|phone|mobile|tel|national.?id|national.?code|card|sheba|iban|account|postal|zip|amount|price|number|code|token|username|url|domain|ایمیل|رمز|گذرواژه|تلفن|موبایل|شماره|کد ملی|کارت|شبا|حساب|پستی|مبلغ|قیمت|دامنه|توکن/i;
const RTL_HINTS = /name|first.?name|last.?name|full.?name|title|description|address|city|province|نام|نام خانوادگی|عنوان|توضیح|آدرس|شهر|استان/i;
const SEARCH_HINTS = /search|query|filter|جست|فیلتر/i;
const RTL_CHAR = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
const LTR_CHAR = /[A-Za-z0-9]/;

type DirectionField = HTMLInputElement | HTMLTextAreaElement;

function hints(field: DirectionField) {
  return [field.name, field.id, field.placeholder, field.autocomplete, field.getAttribute("aria-label")]
    .filter(Boolean)
    .join(" ");
}

function applyDirection(field: DirectionField) {
  if (field.dataset.directionLock === "true") return;

  const fieldHints = hints(field);
  const inputMode = field.getAttribute("inputmode") || "";
  const isSearch = field instanceof HTMLInputElement && (field.type === "search" || SEARCH_HINTS.test(fieldHints));

  let direction: "rtl" | "ltr" = "rtl";
  if (isSearch) {
    const firstMeaningful = field.value.match(/[\u0600-\u06FFA-Za-z0-9]/)?.[0] || "";
    direction = RTL_CHAR.test(firstMeaningful) ? "rtl" : LTR_CHAR.test(firstMeaningful) ? "ltr" : "rtl";
  } else if (
    field instanceof HTMLInputElement &&
    (["number", "password", "email", "tel", "url"].includes(field.type) || /numeric|decimal|tel|email|url/.test(inputMode))
  ) {
    direction = "ltr";
  } else if (LTR_HINTS.test(fieldHints)) {
    direction = "ltr";
  } else if (RTL_HINTS.test(fieldHints) || field instanceof HTMLTextAreaElement) {
    direction = "rtl";
  } else {
    const firstMeaningful = field.value.match(/[\u0600-\u06FFA-Za-z0-9]/)?.[0] || "";
    direction = LTR_CHAR.test(firstMeaningful) ? "ltr" : "rtl";
  }

  field.dir = direction;
  field.style.textAlign = direction === "ltr" ? "left" : "right";
}

export default function InputDirectionManager() {
  useEffect(() => {
    const selector = "input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=file]), textarea";
    const applyAll = (root: ParentNode = document) => root.querySelectorAll<DirectionField>(selector).forEach(applyDirection);
    const handleInput = (event: Event) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) applyDirection(event.target);
    };

    applyAll();
    document.addEventListener("input", handleInput, true);
    document.addEventListener("focusin", handleInput, true);
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => mutation.addedNodes.forEach((node) => {
        if (!(node instanceof Element)) return;
        if (node.matches(selector)) applyDirection(node as DirectionField);
        applyAll(node);
      }));
    });
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      document.removeEventListener("input", handleInput, true);
      document.removeEventListener("focusin", handleInput, true);
    };
  }, []);

  return null;
}
