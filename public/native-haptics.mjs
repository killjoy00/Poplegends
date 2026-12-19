export async function impact(style = "LIGHT") {
  try {
    navigator.vibrate?.(style === "HEAVY" ? 35 : style === "MEDIUM" ? 22 : 12);
  } catch {}
}
