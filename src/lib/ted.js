/** Enlace a la charla (con subtítulos en el idioma de la página si TED los tiene) y nota sobre el idioma del audio. */
export function tedLink(L, lang, c) {
  const subs = c.subtitulos?.find((l) => l.split('-')[0] === lang);
  return { href: `https://www.ted.com/talks/${c.charla}${subs ? `?language=${subs}` : ''}`, audio: subs ? L.ted.subs : L.ted.audio };
}
