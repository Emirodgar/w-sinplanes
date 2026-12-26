// Datos prácticos de las fichas de lugar: texto de cada valor de config/practico-lugares.yml en los seis idiomas.
export const practico = {
  es: {
    photo: 'Foto', title: 'De un vistazo', note: 'Datos orientativos. Confirma horarios y precios en la web oficial antes de ir.', go: 'Cómo llegar', next: 'Completa tu plan',
    f: { acceso: 'Precio de acceso', dura: 'Duración sugerida', ideal: 'Ideal para', momento: 'Mejor momento', temporada: 'Temporada', entorno: 'Entorno' },
    dura: { medio: 'Medio día', dia: 'Un día', 'medio-dia': 'Medio día o un día', dias: (n) => `${n} ${n === '1' ? 'día' : 'días'}` },
    acceso: { libre: 'Gratis', parcial: 'Gratis, con zonas de pago', exterior: 'Exterior gratis, interior de pago', pago: 'De pago', horas: 'De pago, con horas gratis', programa: 'Según la programación' },
    ideal: { todos: 'Todas las edades', familias: 'Familias', parejas: 'Parejas', arte: 'Arte', historia: 'Historia', arquitectura: 'Arquitectura', naturaleza: 'Naturaleza', senderismo: 'Senderismo', fotografia: 'Fotografía', gastronomia: 'Gastronomía', musica: 'Música', ciencia: 'Ciencia', aventura: 'Aventura' },
    momento: { primera: 'Primera hora', manana: 'Mañana', comer: 'Hora de comer', tarde: 'Tarde', atardecer: 'Atardecer', noche: 'Noche', cualquiera: 'Cualquier hora' },
    temporada: { todo: 'Todo el año', primavera: 'Primavera', verano: 'Verano', otono: 'Otoño', invierno: 'Invierno' },
    entorno: { exterior: 'Exterior', soportales: 'Exterior con soportales', interior: 'Interior', mixto: 'Interior y exterior' },
  },
  en: {
    photo: 'Photo', title: 'At a glance', note: 'For guidance only. Check opening hours and prices on the official website before you go.', go: 'Get directions', next: 'Round off your plan',
    f: { acceso: 'Admission', dura: 'Suggested duration', ideal: 'Ideal for', momento: 'Best time of day', temporada: 'Season', entorno: 'Setting' },
    dura: { medio: 'Half a day', dia: 'One day', 'medio-dia': 'Half a day to a day', dias: (n) => `${n} ${n === '1' ? 'day' : 'days'}` },
    acceso: { libre: 'Free', parcial: 'Free, with paid areas', exterior: 'Free outside, paid entry inside', pago: 'Paid', horas: 'Paid, with free hours', programa: 'Depends on the programme' },
    ideal: { todos: 'All ages', familias: 'Families', parejas: 'Couples', arte: 'Art', historia: 'History', arquitectura: 'Architecture', naturaleza: 'Nature', senderismo: 'Hiking', fotografia: 'Photography', gastronomia: 'Food', musica: 'Music', ciencia: 'Science', aventura: 'Adventure' },
    momento: { primera: 'Early', manana: 'Morning', comer: 'Lunchtime', tarde: 'Afternoon', atardecer: 'Sunset', noche: 'Night', cualquiera: 'Any time' },
    temporada: { todo: 'All year round', primavera: 'Spring', verano: 'Summer', otono: 'Autumn', invierno: 'Winter' },
    entorno: { exterior: 'Outdoors', soportales: 'Outdoors, with arcades', interior: 'Indoors', mixto: 'Indoors and outdoors' },
  },
  fr: {
    photo: 'Photo', title: 'En un coup d’œil', note: 'Informations indicatives. Vérifiez les horaires et les prix sur le site officiel avant d’y aller.', go: 'Itinéraire', next: 'Complétez votre sortie',
    f: { acceso: 'Prix d’accès', dura: 'Durée conseillée', ideal: 'Idéal pour', momento: 'Meilleur moment', temporada: 'Saison', entorno: 'Cadre' },
    dura: { medio: 'Une demi-journée', dia: 'Une journée', 'medio-dia': 'Une demi-journée à une journée', dias: (n) => `${n} ${n === '1' ? 'jour' : 'jours'}` },
    acceso: { libre: 'Gratuit', parcial: 'Gratuit, avec des zones payantes', exterior: 'Extérieur gratuit, intérieur payant', pago: 'Payant', horas: 'Payant, avec des heures gratuites', programa: 'Selon la programmation' },
    ideal: { todos: 'Tous les âges', familias: 'Familles', parejas: 'Couples', arte: 'Art', historia: 'Histoire', arquitectura: 'Architecture', naturaleza: 'Nature', senderismo: 'Randonnée', fotografia: 'Photographie', gastronomia: 'Gastronomie', musica: 'Musique', ciencia: 'Sciences', aventura: 'Aventure' },
    momento: { primera: 'Tôt le matin', manana: 'Matin', comer: 'Heure du déjeuner', tarde: 'Après-midi', atardecer: 'Coucher du soleil', noche: 'Soir', cualquiera: 'À toute heure' },
    temporada: { todo: 'Toute l’année', primavera: 'Printemps', verano: 'Été', otono: 'Automne', invierno: 'Hiver' },
    entorno: { exterior: 'Extérieur', soportales: 'Extérieur, avec arcades', interior: 'Intérieur', mixto: 'Intérieur et extérieur' },
  },
  de: {
    photo: 'Foto', title: 'Auf einen Blick', note: 'Unverbindliche Angaben. Prüfe Öffnungszeiten und Preise vor dem Besuch auf der offiziellen Website.', go: 'Route planen', next: 'Runde deinen Ausflug ab',
    f: { acceso: 'Eintritt', dura: 'Empfohlene Dauer', ideal: 'Ideal für', momento: 'Beste Tageszeit', temporada: 'Saison', entorno: 'Umgebung' },
    dura: { medio: 'Ein halber Tag', dia: 'Ein Tag', 'medio-dia': 'Ein halber bis ein ganzer Tag', dias: (n) => `${n} ${n === '1' ? 'Tag' : 'Tage'}` },
    acceso: { libre: 'Kostenlos', parcial: 'Kostenlos, einige Bereiche mit Eintritt', exterior: 'Außen kostenlos, innen mit Eintritt', pago: 'Mit Eintritt', horas: 'Mit Eintritt, zeitweise kostenlos', programa: 'Je nach Programm' },
    ideal: { todos: 'Jedes Alter', familias: 'Familien', parejas: 'Paare', arte: 'Kunst', historia: 'Geschichte', arquitectura: 'Architektur', naturaleza: 'Natur', senderismo: 'Wandern', fotografia: 'Fotografie', gastronomia: 'Gastronomie', musica: 'Musik', ciencia: 'Wissenschaft', aventura: 'Abenteuer' },
    momento: { primera: 'Früh am Morgen', manana: 'Vormittag', comer: 'Mittagszeit', tarde: 'Nachmittag', atardecer: 'Sonnen\u00ADuntergang', noche: 'Abend', cualquiera: 'Jederzeit' },
    temporada: { todo: 'Das ganze Jahr', primavera: 'Frühling', verano: 'Sommer', otono: 'Herbst', invierno: 'Winter' },
    entorno: { exterior: 'Im Freien', soportales: 'Im Freien, mit Arkaden', interior: 'Drinnen', mixto: 'Drinnen und draußen' },
  },
  it: {
    photo: 'Foto', title: 'In breve', note: 'Dati indicativi. Verifica orari e prezzi sul sito ufficiale prima di andare.', go: 'Come arrivare', next: 'Completa la giornata',
    f: { acceso: 'Prezzo d’ingresso', dura: 'Durata consigliata', ideal: 'Ideale per', momento: 'Momento migliore', temporada: 'Stagione', entorno: 'Ambiente' },
    dura: { medio: 'Mezza giornata', dia: 'Una giornata', 'medio-dia': 'Mezza giornata o una giornata', dias: (n) => `${n} ${n === '1' ? 'giorno' : 'giorni'}` },
    acceso: { libre: 'Gratis', parcial: 'Gratis, con aree a pagamento', exterior: 'Esterno gratis, interno a pagamento', pago: 'A pagamento', horas: 'A pagamento, con ore gratuite', programa: 'Secondo il programma' },
    ideal: { todos: 'Tutte le età', familias: 'Famiglie', parejas: 'Coppie', arte: 'Arte', historia: 'Storia', arquitectura: 'Architettura', naturaleza: 'Natura', senderismo: 'Escursionismo', fotografia: 'Fotografia', gastronomia: 'Gastronomia', musica: 'Musica', ciencia: 'Scienza', aventura: 'Avventura' },
    momento: { primera: 'Mattina presto', manana: 'Mattina', comer: 'Ora di pranzo', tarde: 'Pomeriggio', atardecer: 'Tramonto', noche: 'Sera', cualquiera: 'A qualsiasi ora' },
    temporada: { todo: 'Tutto l’anno', primavera: 'Primavera', verano: 'Estate', otono: 'Autunno', invierno: 'Inverno' },
    entorno: { exterior: 'All’aperto', soportales: 'All’aperto, con portici', interior: 'Al coperto', mixto: 'Al coperto e all’aperto' },
  },
  pt: {
    photo: 'Foto', title: 'Num relance', note: 'Dados indicativos. Confirma horários e preços no site oficial antes de ires.', go: 'Como chegar', next: 'Completa o teu plano',
    f: { acceso: 'Preço de acesso', dura: 'Duração sugerida', ideal: 'Ideal para', momento: 'Melhor momento', temporada: 'Época', entorno: 'Ambiente' },
    dura: { medio: 'Meio dia', dia: 'Um dia', 'medio-dia': 'Meio dia ou um dia', dias: (n) => `${n} ${n === '1' ? 'dia' : 'dias'}` },
    acceso: { libre: 'Grátis', parcial: 'Grátis, com zonas pagas', exterior: 'Exterior grátis, interior pago', pago: 'Pago', horas: 'Pago, com horas grátis', programa: 'Conforme a programação' },
    ideal: { todos: 'Todas as idades', familias: 'Famílias', parejas: 'Casais', arte: 'Arte', historia: 'História', arquitectura: 'Arquitetura', naturaleza: 'Natureza', senderismo: 'Caminhadas', fotografia: 'Fotografia', gastronomia: 'Gastronomia', musica: 'Música', ciencia: 'Ciência', aventura: 'Aventura' },
    momento: { primera: 'Início da manhã', manana: 'Manhã', comer: 'Hora de almoço', tarde: 'Tarde', atardecer: 'Pôr do sol', noche: 'Noite', cualquiera: 'Qualquer hora' },
    temporada: { todo: 'Todo o ano', primavera: 'Primavera', verano: 'Verão', otono: 'Outono', invierno: 'Inverno' },
    entorno: { exterior: 'Ao ar livre', soportales: 'Ao ar livre, com arcadas', interior: 'Interior', mixto: 'Interior e exterior' },
  },
};

/** "30-60" → "30–60 min"; "60-120" → "1–2 h"; "45-90" → "45 min – 1 h 30 min"; "2-4d" → "2–4 días"; medio, dia y medio-dia, su texto. */
export function fmtDura(lang, v) {
  const D = practico[lang].dura;
  if (typeof D[v] === 'string') return D[v];
  if (v.endsWith('d')) return D.dias(v.slice(0, -1).replace('-', '–'));
  const one = (m) => (m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`);
  const [a, b] = v.split('-').map(Number);
  if (!b) return one(a);
  if (b <= 60) return `${a}–${b} min`;
  if (a % 60 === 0 && b % 60 === 0) return `${a / 60}–${b / 60} h`;
  return `${one(a)} – ${one(b)}`;
}

/** Texto de un dato práctico, o '' si la ficha no lo tiene. Las listas van separadas por comas, en minúscula salvo en alemán. */
export function practicoText(lang, datos, campo) {
  const v = datos?.[campo];
  if (!v) return '';
  if (campo === 'dura') return fmtDura(lang, v);
  return [v].flat().map((k, i) => { const s = practico[lang][campo][k]; return i && lang !== 'de' ? s.charAt(0).toLowerCase() + s.slice(1) : s; }).join(', ');
}
