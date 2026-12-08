// Images: cropped from the LOCAL SIMPL demo (demo data only, never production).
import bilder from "./images/bilder.jpg";
import kommentarPunkt from "./images/kommentar-punkt.jpg";
import liste from "./images/liste.jpg";
import megafonKarte from "./images/megafon-karte.jpg";
import megafonOben from "./images/megafon-oben.jpg";
import text from "./images/text.jpg";

export type TourStep = { image: string; alt: string; title: string; text: string };
export type FeatureTour = { label: string; steps: TourStep[] };

export const changelogTour: FeatureTour = {
  label: "Neu in SIMPL",
  steps: [
    {
      image: liste,
      alt: "Die Übersicht „Was ist neu“ mit den neuesten Änderungen",
      title: "Alle Änderungen an einem Ort",
      text: "Ab jetzt siehst du direkt in SIMPL, was sich geändert hat. Jede Aufgabe, die fertig wird, bekommt in „Was ist neu“ einen kurzen Eintrag – du musst nicht mehr auf eine Mail oder einen Call warten.",
    },
    {
      image: megafonOben,
      alt: "Das Megafon oben rechts, neben dem Profil, mit grünem Punkt",
      title: "Oben rechts: das Megafon",
      text: "Du findest „Was ist neu“ über das Megafon neben deinem Profil. Ein grüner Punkt heißt: Es gibt etwas Neues für dich.",
    },
    {
      image: megafonKarte,
      alt: "Eine fertige Karte mit dem kleinen Megafon neben den Initialen",
      title: "Direkt an der Karte",
      text: "Fertige Karten haben ein kleines Megafon neben den Initialen. Ein Klick zeigt dir genau die Änderung zu dieser Aufgabe.",
    },
    {
      image: bilder,
      alt: "Ein Eintrag mit markiertem Bild und Schritt-für-Schritt-Erklärung",
      title: "Mit Bildern, Schritt für Schritt",
      text: "Ändert sich etwas, das man sieht oder anklickt, zeigen markierte Bilder, wo es ist und wie es jetzt funktioniert – Schritt für Schritt.",
    },
    {
      image: text,
      alt: "Ein Eintrag als kurzer Text, ohne Bilder",
      title: "Kurz erklärt, wenn man nichts sieht",
      text: "Ändert sich eine Formel oder etwas im Hintergrund, steht dort in ein paar Sätzen, was neu ist und wie es jetzt rechnet. Schau kurz rein, wenn der grüne Punkt da ist.",
    },
    {
      image: kommentarPunkt,
      alt: "Eine Karte mit blauem Punkt an der Sprechblase für einen neuen Kommentar",
      title: "Aber warte – da ist noch mehr",
      text: "Ein blauer Punkt an der Sprechblase heißt: Jemand hat kommentiert, seit du die Karte zuletzt geöffnet hast. Öffnest du sie, ist er weg – nur bei dir. Alle anderen haben ihren eigenen Punkt.",
    },
  ],
};
