/** Single source of truth for all hoverable cards (tours, hosts) */
export const CARD_SHADOW_REST  = "0 2px 10px rgba(42,39,35,.06)";
export const CARD_SHADOW_HOVER = "0 56px 120px rgba(42,39,35,.42)";
export const CARD_TRANSFORM_REST  = "translateY(0) scale(1)";
export const CARD_TRANSFORM_HOVER = "translateY(-56px) scale(1.12)";
export const CARD_TRANSITION = "box-shadow .22s cubic-bezier(.22,.68,0,1.2), transform .22s cubic-bezier(.22,.68,0,1.2)";

export function onCardEnter(el: HTMLElement) {
  el.style.boxShadow = CARD_SHADOW_HOVER;
  el.style.transform = CARD_TRANSFORM_HOVER;
}
export function onCardLeave(el: HTMLElement) {
  el.style.boxShadow = CARD_SHADOW_REST;
  el.style.transform = CARD_TRANSFORM_REST;
}
