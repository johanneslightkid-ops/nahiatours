import type { ReviewLocale, ReviewStyle } from '../../../shared/guestReview';

/**
 * Every word the guest review wizard says, in the four languages the site
 * speaks. Kept apart from the component so a wording change is one file.
 */
export interface ReviewCopy {
  open: string;
  ctaTitle: string;
  ctaText: string;
  ctaPoints: string[];
  close: string;
  confirmClose: string;
  stepOf: (n: number, total: number) => string;
  steps: [string, string, string];
  back: string;
  next: string;
  skip: string;
  retry: string;
  // Step 1
  talkTitle: string;
  ratingLabel: string;
  ratingNames: [string, string, string, string, string];
  tourLabel: string;
  tourNone: string;
  micIdle: string;
  micHint: string;
  micListening: (seconds: string) => string;
  micLive: string;
  micStop: string;
  micWorking: string;
  micUnavailable: string;
  wordsLabel: string;
  wordsPlaceholder: string;
  aiNote: string;
  articleConsent: string;
  articleConsentHint: string;
  needMore: string;
  // Step 2
  photosTitle: string;
  portraitTitle: string;
  portraitHint: string;
  takeSelfie: string;
  choosePhoto: string;
  changePhoto: string;
  removePhoto: string;
  mediaTitle: string;
  mediaHint: string;
  addMedia: string;
  useAsReviewPhoto: string;
  reviewPhotoBadge: string;
  remove: string;
  mediaConsent: string;
  mediaConsentArticle: string;
  mediaPrivate: string;
  uploading: string;
  uploadsOff: string;
  tooLarge: (mb: number) => string;
  // Step 3
  reviewTitle: string;
  styleLabel: string;
  styleHint: string;
  styles: Record<ReviewStyle, { name: string; hint: string }>;
  writing: string;
  again: string;
  edit: string;
  done: string;
  ownWords: string;
  composeFailed: string;
  previewLabel: string;
  yourName: string;
  nameLabel: string;
  namePlaceholder: string;
  emailLabel: string;
  emailHint: string;
  nameNote: string;
  nameNoteArticle: (short: string) => string;
  send: string;
  sending: string;
  pickStyleFirst: string;
  // Done
  thanks: (name: string) => string;
  pendingNote: string;
  publishedNote: string;
  articleNote: (short: string) => string;
  finish: string;
  // Errors
  sessionFailed: string;
  micDenied: string;
  micStopped: (reason: string) => string;
  micCannotStart: string;
  micCannotTranscribe: (reason: string) => string;
  micNoMicrophone: string;
}

const en: ReviewCopy = {
  open: 'Leave a review',
  ctaTitle: 'Tell us about your day — just talk',
  ctaText: 'No typing needed. Speak for a minute, add a selfie if you like, and our AI turns it into a polished review you can check before it goes up.',
  ctaPoints: ['Speak instead of typing', 'Pick a style: formal, funny or business', 'Add a selfie, photos or videos'],
  close: 'Close',
  confirmClose: 'Close without sending your review?',
  stepOf: (n, total) => `Step ${n} of ${total}`,
  steps: ['Talk', 'Photos', 'Your review'],
  back: 'Back',
  next: 'Next',
  skip: 'Skip',
  retry: 'Try again',
  talkTitle: 'How was your day with us?',
  ratingLabel: 'Your rating',
  ratingNames: ['Poor', 'Fair', 'Good', 'Great', 'Amazing'],
  tourLabel: 'Which tour? (optional)',
  tourNone: 'Choose a tour…',
  micIdle: 'Tap and just talk',
  micHint: 'Say it like you’d tell a friend: what you did, what you loved, anything we could do better. Up to 3 minutes.',
  micListening: (s) => `Listening… ${s} — tap to stop`,
  micLive: 'Listening — tap to stop',
  micStop: 'Stop',
  micWorking: 'Turning your voice into text…',
  micUnavailable: 'Your browser can’t use the microphone here — just type below.',
  wordsLabel: 'Your words',
  wordsPlaceholder: 'Or type here instead…',
  aiNote: 'Our AI will shorten, tidy up and polish what you say into a review. You’ll see it — and can change it — before anything is posted.',
  articleConsent: 'Yes, you may also turn my story into a longer blog article for future guests.',
  articleConsentHint: 'Our AI expands what you said into an article. It is signed with your first name and initial only.',
  needMore: 'Say or type a sentence or two first.',
  photosTitle: 'Add a photo (optional)',
  portraitTitle: 'Photo for your review',
  portraitHint: 'A selfie works best — it becomes the small round picture next to your review.',
  takeSelfie: 'Take a selfie',
  choosePhoto: 'Choose a photo',
  changePhoto: 'Change',
  removePhoto: 'Remove',
  mediaTitle: 'Photos or videos from your day?',
  mediaHint: 'We’d love to see them. Short video clips are welcome too.',
  addMedia: 'Add photos & videos',
  useAsReviewPhoto: 'Use for review',
  reviewPhotoBadge: 'Review photo',
  remove: 'Remove',
  mediaConsent: 'You may show my photos and videos on the website.',
  mediaConsentArticle: 'You may show my photos and videos on the website and in the blog article about my day.',
  mediaPrivate: 'Without this, only our team sees them.',
  uploading: 'Uploading…',
  uploadsOff: 'Photo uploads aren’t available right now — you can skip this step.',
  tooLarge: (mb) => `Too large — up to ${mb} MB please.`,
  reviewTitle: 'Your review',
  styleLabel: 'Pick a style',
  styleHint: 'Our AI writes your review in that style. Tap another to compare.',
  styles: {
    formal: { name: 'Formal', hint: 'Polished and courteous' },
    funny: { name: 'Funny', hint: 'Light-hearted and witty' },
    business: { name: 'Business', hint: 'Serious and to the point' },
  },
  writing: 'Writing your review…',
  again: 'Write it again',
  edit: 'Edit',
  done: 'Done',
  ownWords: 'Use my own words',
  composeFailed: 'The AI couldn’t write it just now.',
  previewLabel: 'How it will look',
  yourName: 'Your name',
  nameLabel: 'Your name',
  namePlaceholder: 'e.g. Maria Gonzalez',
  emailLabel: 'Email (optional)',
  emailHint: 'Never shown. Only if you’d like us to reply.',
  nameNote: 'Your review shows the name you enter here.',
  nameNoteArticle: (s) => `The blog article only uses your first name and initial: “${s}”.`,
  send: 'Post my review',
  sending: 'Sending…',
  pickStyleFirst: 'Pick a style above — or tap “Use my own words”.',
  thanks: (n) => (n ? `Thank you, ${n}!` : 'Thank you!'),
  pendingNote: 'Your review appears on the site as soon as our team has had a quick look.',
  publishedNote: 'Your review is live.',
  articleNote: (s) => `We’ll also turn your story into a blog article, signed “${s}”.`,
  finish: 'Close',
  sessionFailed: 'We couldn’t start your review.',
  micDenied: 'The browser isn’t allowed to use the microphone. You can type instead.',
  micStopped: (r) => `Listening stopped (${r}).`,
  micCannotStart: 'Couldn’t start listening.',
  micCannotTranscribe: (r) => `Couldn’t turn that into text: ${r}`,
  micNoMicrophone: 'Couldn’t open the microphone.',
};

const es: ReviewCopy = {
  open: 'Dejar una reseña',
  ctaTitle: 'Cuéntanos tu día — solo habla',
  ctaText: 'Sin escribir. Habla un minuto, añade una selfie si quieres y nuestra IA lo convierte en una reseña cuidada que revisas antes de publicarla.',
  ctaPoints: ['Habla en vez de escribir', 'Elige un estilo: formal, divertido o profesional', 'Añade una selfie, fotos o vídeos'],
  close: 'Cerrar',
  confirmClose: '¿Cerrar sin enviar tu reseña?',
  stepOf: (n, total) => `Paso ${n} de ${total}`,
  steps: ['Habla', 'Fotos', 'Tu reseña'],
  back: 'Atrás',
  next: 'Siguiente',
  skip: 'Saltar',
  retry: 'Reintentar',
  talkTitle: '¿Qué tal tu día con nosotros?',
  ratingLabel: 'Tu valoración',
  ratingNames: ['Mal', 'Regular', 'Bien', 'Muy bien', 'Increíble'],
  tourLabel: '¿Qué excursión? (opcional)',
  tourNone: 'Elige una excursión…',
  micIdle: 'Toca y habla',
  micHint: 'Cuéntalo como se lo contarías a un amigo: qué hiciste, qué te encantó, qué podríamos mejorar. Hasta 3 minutos.',
  micListening: (s) => `Escuchando… ${s} — toca para parar`,
  micLive: 'Escuchando — toca para parar',
  micStop: 'Parar',
  micWorking: 'Pasando tu voz a texto…',
  micUnavailable: 'Tu navegador no puede usar el micrófono aquí — escribe abajo.',
  wordsLabel: 'Tus palabras',
  wordsPlaceholder: 'O escribe aquí…',
  aiNote: 'Nuestra IA acortará, ordenará y pulirá lo que digas para hacer la reseña. La verás — y podrás cambiarla — antes de publicar nada.',
  articleConsent: 'Sí, también podéis convertir mi historia en un artículo del blog para futuros viajeros.',
  articleConsentHint: 'Nuestra IA amplía lo que contaste en un artículo. Solo aparece tu nombre y la inicial del apellido.',
  needMore: 'Di o escribe una o dos frases primero.',
  photosTitle: 'Añade una foto (opcional)',
  portraitTitle: 'Foto para tu reseña',
  portraitHint: 'Una selfie queda mejor: será la pequeña foto redonda junto a tu reseña.',
  takeSelfie: 'Hacer una selfie',
  choosePhoto: 'Elegir una foto',
  changePhoto: 'Cambiar',
  removePhoto: 'Quitar',
  mediaTitle: '¿Fotos o vídeos de tu día?',
  mediaHint: 'Nos encantaría verlos. Los vídeos cortos también son bienvenidos.',
  addMedia: 'Añadir fotos y vídeos',
  useAsReviewPhoto: 'Usar en la reseña',
  reviewPhotoBadge: 'Foto de la reseña',
  remove: 'Quitar',
  mediaConsent: 'Podéis mostrar mis fotos y vídeos en la web.',
  mediaConsentArticle: 'Podéis mostrar mis fotos y vídeos en la web y en el artículo del blog sobre mi día.',
  mediaPrivate: 'Si no, solo los verá nuestro equipo.',
  uploading: 'Subiendo…',
  uploadsOff: 'Ahora mismo no se pueden subir fotos — puedes saltar este paso.',
  tooLarge: (mb) => `Demasiado grande — hasta ${mb} MB, por favor.`,
  reviewTitle: 'Tu reseña',
  styleLabel: 'Elige un estilo',
  styleHint: 'Nuestra IA escribe tu reseña en ese estilo. Toca otro para comparar.',
  styles: {
    formal: { name: 'Formal', hint: 'Cuidada y cortés' },
    funny: { name: 'Divertido', hint: 'Desenfadada y con humor' },
    business: { name: 'Profesional', hint: 'Seria y al grano' },
  },
  writing: 'Escribiendo tu reseña…',
  again: 'Escribirla otra vez',
  edit: 'Editar',
  done: 'Listo',
  ownWords: 'Usar mis propias palabras',
  composeFailed: 'La IA no pudo escribirla ahora mismo.',
  previewLabel: 'Así se verá',
  yourName: 'Tu nombre',
  nameLabel: 'Tu nombre',
  namePlaceholder: 'p. ej. María González',
  emailLabel: 'Email (opcional)',
  emailHint: 'Nunca se muestra. Solo si quieres que te respondamos.',
  nameNote: 'Tu reseña muestra el nombre que pongas aquí.',
  nameNoteArticle: (s) => `El artículo del blog solo usa tu nombre y la inicial: «${s}».`,
  send: 'Publicar mi reseña',
  sending: 'Enviando…',
  pickStyleFirst: 'Elige un estilo arriba — o toca «Usar mis propias palabras».',
  thanks: (n) => (n ? `¡Gracias, ${n}!` : '¡Gracias!'),
  pendingNote: 'Tu reseña aparecerá en la web en cuanto nuestro equipo le eche un vistazo.',
  publishedNote: 'Tu reseña ya está publicada.',
  articleNote: (s) => `También convertiremos tu historia en un artículo del blog, firmado «${s}».`,
  finish: 'Cerrar',
  sessionFailed: 'No pudimos iniciar tu reseña.',
  micDenied: 'El navegador no tiene permiso para usar el micrófono. Puedes escribir.',
  micStopped: (r) => `Se dejó de escuchar (${r}).`,
  micCannotStart: 'No se pudo empezar a escuchar.',
  micCannotTranscribe: (r) => `No se pudo pasar a texto: ${r}`,
  micNoMicrophone: 'No se pudo abrir el micrófono.',
};

const fr: ReviewCopy = {
  open: 'Laisser un avis',
  ctaTitle: 'Racontez-nous votre journée — parlez, tout simplement',
  ctaText: 'Inutile de taper. Parlez une minute, ajoutez un selfie si vous voulez, et notre IA en fait un avis soigné que vous relisez avant publication.',
  ctaPoints: ['Parlez au lieu de taper', 'Choisissez un style : formel, drôle ou professionnel', 'Ajoutez un selfie, des photos ou des vidéos'],
  close: 'Fermer',
  confirmClose: 'Fermer sans envoyer votre avis ?',
  stepOf: (n, total) => `Étape ${n} sur ${total}`,
  steps: ['Parler', 'Photos', 'Votre avis'],
  back: 'Retour',
  next: 'Suivant',
  skip: 'Passer',
  retry: 'Réessayer',
  talkTitle: 'Comment s’est passée votre journée ?',
  ratingLabel: 'Votre note',
  ratingNames: ['Décevant', 'Moyen', 'Bien', 'Très bien', 'Génial'],
  tourLabel: 'Quelle excursion ? (facultatif)',
  tourNone: 'Choisir une excursion…',
  micIdle: 'Touchez et parlez',
  micHint: 'Racontez comme à un ami : ce que vous avez fait, ce que vous avez aimé, ce que nous pourrions améliorer. Jusqu’à 3 minutes.',
  micListening: (s) => `J’écoute… ${s} — touchez pour arrêter`,
  micLive: 'J’écoute — touchez pour arrêter',
  micStop: 'Arrêter',
  micWorking: 'Transcription de votre voix…',
  micUnavailable: 'Votre navigateur ne peut pas utiliser le micro ici — écrivez ci-dessous.',
  wordsLabel: 'Vos mots',
  wordsPlaceholder: 'Ou écrivez ici…',
  aiNote: 'Notre IA raccourcira, mettra en ordre et peaufinera vos paroles pour en faire un avis. Vous le verrez — et pourrez le modifier — avant toute publication.',
  articleConsent: 'Oui, vous pouvez aussi faire de mon récit un article de blog pour les futurs voyageurs.',
  articleConsentHint: 'Notre IA développe votre récit en article. Il n’est signé que de votre prénom et de votre initiale.',
  needMore: 'Dites ou écrivez d’abord une phrase ou deux.',
  photosTitle: 'Ajoutez une photo (facultatif)',
  portraitTitle: 'Photo de votre avis',
  portraitHint: 'Un selfie, c’est l’idéal — il devient la petite photo ronde à côté de votre avis.',
  takeSelfie: 'Prendre un selfie',
  choosePhoto: 'Choisir une photo',
  changePhoto: 'Changer',
  removePhoto: 'Retirer',
  mediaTitle: 'Des photos ou vidéos de votre journée ?',
  mediaHint: 'Nous adorerions les voir. Les courtes vidéos sont bienvenues aussi.',
  addMedia: 'Ajouter photos et vidéos',
  useAsReviewPhoto: 'Pour l’avis',
  reviewPhotoBadge: 'Photo de l’avis',
  remove: 'Retirer',
  mediaConsent: 'Vous pouvez montrer mes photos et vidéos sur le site.',
  mediaConsentArticle: 'Vous pouvez montrer mes photos et vidéos sur le site et dans l’article de blog sur ma journée.',
  mediaPrivate: 'Sinon, seule notre équipe les voit.',
  uploading: 'Envoi…',
  uploadsOff: 'L’envoi de photos n’est pas disponible pour le moment — vous pouvez passer cette étape.',
  tooLarge: (mb) => `Trop lourd — ${mb} Mo maximum, s’il vous plaît.`,
  reviewTitle: 'Votre avis',
  styleLabel: 'Choisissez un style',
  styleHint: 'Notre IA rédige votre avis dans ce style. Touchez-en un autre pour comparer.',
  styles: {
    formal: { name: 'Formel', hint: 'Soigné et courtois' },
    funny: { name: 'Drôle', hint: 'Léger et plein d’humour' },
    business: { name: 'Professionnel', hint: 'Sérieux et direct' },
  },
  writing: 'Rédaction de votre avis…',
  again: 'Le réécrire',
  edit: 'Modifier',
  done: 'OK',
  ownWords: 'Garder mes propres mots',
  composeFailed: 'L’IA n’a pas pu le rédiger pour le moment.',
  previewLabel: 'Aperçu',
  yourName: 'Votre nom',
  nameLabel: 'Votre nom',
  namePlaceholder: 'p. ex. Marie Dupont',
  emailLabel: 'E-mail (facultatif)',
  emailHint: 'Jamais affiché. Seulement si vous souhaitez une réponse.',
  nameNote: 'Votre avis affiche le nom saisi ici.',
  nameNoteArticle: (s) => `L’article de blog n’utilise que votre prénom et votre initiale : « ${s} ».`,
  send: 'Publier mon avis',
  sending: 'Envoi…',
  pickStyleFirst: 'Choisissez un style ci-dessus — ou touchez « Garder mes propres mots ».',
  thanks: (n) => (n ? `Merci, ${n} !` : 'Merci !'),
  pendingNote: 'Votre avis apparaîtra sur le site dès que notre équipe l’aura relu.',
  publishedNote: 'Votre avis est en ligne.',
  articleNote: (s) => `Nous ferons aussi de votre récit un article de blog, signé « ${s} ».`,
  finish: 'Fermer',
  sessionFailed: 'Impossible de démarrer votre avis.',
  micDenied: 'Le navigateur n’a pas accès au micro. Vous pouvez écrire.',
  micStopped: (r) => `L’écoute s’est arrêtée (${r}).`,
  micCannotStart: 'Impossible de démarrer l’écoute.',
  micCannotTranscribe: (r) => `Transcription impossible : ${r}`,
  micNoMicrophone: 'Impossible d’ouvrir le micro.',
};

const de: ReviewCopy = {
  open: 'Bewertung schreiben',
  ctaTitle: 'Erzähl uns von deinem Tag — einfach sprechen',
  ctaText: 'Kein Tippen nötig. Sprich eine Minute, füg ein Selfie hinzu, wenn du magst, und unsere KI macht daraus eine schöne Bewertung, die du vor dem Veröffentlichen prüfst.',
  ctaPoints: ['Sprechen statt tippen', 'Stil wählen: formell, witzig oder sachlich', 'Selfie, Fotos oder Videos hinzufügen'],
  close: 'Schließen',
  confirmClose: 'Schließen, ohne die Bewertung zu senden?',
  stepOf: (n, total) => `Schritt ${n} von ${total}`,
  steps: ['Sprechen', 'Fotos', 'Deine Bewertung'],
  back: 'Zurück',
  next: 'Weiter',
  skip: 'Überspringen',
  retry: 'Nochmal versuchen',
  talkTitle: 'Wie war dein Tag mit uns?',
  ratingLabel: 'Deine Bewertung',
  ratingNames: ['Schlecht', 'Mäßig', 'Gut', 'Sehr gut', 'Großartig'],
  tourLabel: 'Welcher Ausflug? (optional)',
  tourNone: 'Ausflug wählen…',
  micIdle: 'Tippen und sprechen',
  micHint: 'Erzähl es wie einem Freund: was ihr gemacht habt, was dir gefallen hat, was wir besser machen können. Bis zu 3 Minuten.',
  micListening: (s) => `Ich höre zu… ${s} — tippen zum Stoppen`,
  micLive: 'Ich höre zu — tippen zum Stoppen',
  micStop: 'Stopp',
  micWorking: 'Deine Stimme wird zu Text…',
  micUnavailable: 'Dein Browser kann hier kein Mikrofon nutzen — schreib einfach unten.',
  wordsLabel: 'Deine Worte',
  wordsPlaceholder: 'Oder hier tippen…',
  aiNote: 'Unsere KI kürzt, ordnet und poliert, was du sagst, zu einer Bewertung. Du siehst sie — und kannst sie ändern — bevor etwas veröffentlicht wird.',
  articleConsent: 'Ja, ihr dürft aus meiner Geschichte auch einen längeren Blogartikel für künftige Gäste machen.',
  articleConsentHint: 'Unsere KI baut deine Erzählung zu einem Artikel aus. Er nennt nur deinen Vornamen und die Initiale.',
  needMore: 'Sag oder schreib zuerst ein, zwei Sätze.',
  photosTitle: 'Foto hinzufügen (optional)',
  portraitTitle: 'Foto für deine Bewertung',
  portraitHint: 'Ein Selfie passt am besten — es wird das kleine runde Bild neben deiner Bewertung.',
  takeSelfie: 'Selfie aufnehmen',
  choosePhoto: 'Foto auswählen',
  changePhoto: 'Ändern',
  removePhoto: 'Entfernen',
  mediaTitle: 'Fotos oder Videos von deinem Tag?',
  mediaHint: 'Wir würden sie gern sehen. Kurze Videoclips sind auch willkommen.',
  addMedia: 'Fotos & Videos hinzufügen',
  useAsReviewPhoto: 'Für Bewertung',
  reviewPhotoBadge: 'Bewertungsfoto',
  remove: 'Entfernen',
  mediaConsent: 'Ihr dürft meine Fotos und Videos auf der Website zeigen.',
  mediaConsentArticle: 'Ihr dürft meine Fotos und Videos auf der Website und im Blogartikel über meinen Tag zeigen.',
  mediaPrivate: 'Sonst sieht sie nur unser Team.',
  uploading: 'Wird hochgeladen…',
  uploadsOff: 'Fotos hochladen geht gerade nicht — du kannst diesen Schritt überspringen.',
  tooLarge: (mb) => `Zu groß — bitte höchstens ${mb} MB.`,
  reviewTitle: 'Deine Bewertung',
  styleLabel: 'Stil wählen',
  styleHint: 'Unsere KI schreibt deine Bewertung in diesem Stil. Tipp einen anderen zum Vergleichen.',
  styles: {
    formal: { name: 'Formell', hint: 'Gepflegt und höflich' },
    funny: { name: 'Witzig', hint: 'Locker und humorvoll' },
    business: { name: 'Sachlich', hint: 'Ernst und auf den Punkt' },
  },
  writing: 'Deine Bewertung wird geschrieben…',
  again: 'Neu schreiben',
  edit: 'Bearbeiten',
  done: 'Fertig',
  ownWords: 'Meine eigenen Worte nehmen',
  composeFailed: 'Die KI konnte sie gerade nicht schreiben.',
  previewLabel: 'So sieht sie aus',
  yourName: 'Dein Name',
  nameLabel: 'Dein Name',
  namePlaceholder: 'z. B. Anna Schmidt',
  emailLabel: 'E-Mail (optional)',
  emailHint: 'Wird nie angezeigt. Nur falls du eine Antwort möchtest.',
  nameNote: 'Deine Bewertung zeigt den Namen, den du hier eingibst.',
  nameNoteArticle: (s) => `Der Blogartikel nennt nur Vornamen und Initiale: „${s}“.`,
  send: 'Bewertung veröffentlichen',
  sending: 'Wird gesendet…',
  pickStyleFirst: 'Wähl oben einen Stil — oder tippe auf „Meine eigenen Worte nehmen“.',
  thanks: (n) => (n ? `Danke, ${n}!` : 'Danke!'),
  pendingNote: 'Deine Bewertung erscheint, sobald unser Team kurz drübergeschaut hat.',
  publishedNote: 'Deine Bewertung ist online.',
  articleNote: (s) => `Wir machen aus deiner Geschichte auch einen Blogartikel, gezeichnet „${s}“.`,
  finish: 'Schließen',
  sessionFailed: 'Deine Bewertung konnte nicht gestartet werden.',
  micDenied: 'Der Browser darf das Mikrofon nicht nutzen. Du kannst auch tippen.',
  micStopped: (r) => `Zuhören beendet (${r}).`,
  micCannotStart: 'Zuhören konnte nicht starten.',
  micCannotTranscribe: (r) => `Konnte nicht in Text umwandeln: ${r}`,
  micNoMicrophone: 'Mikrofon konnte nicht geöffnet werden.',
};

const COPY: Record<ReviewLocale, ReviewCopy> = { en, es, fr, de };

export const reviewCopy = (locale: string): ReviewCopy => COPY[(locale in COPY ? locale : 'en') as ReviewLocale];
