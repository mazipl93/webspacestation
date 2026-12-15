const messages:Record<string,string>={
 "Nieprawidłowy obiekt.":"Invalid object.",
 "Nieprawidłowy identyfikator obiektu.":"Invalid object identifier.",
 "Podaj nazwę (do 120 znaków).":"Enter a name (up to 120 characters).",
 "Opis może mieć do 1000 znaków.":"The description can contain up to 1000 characters.",
 "Nieprawidłowa jasność.":"Invalid magnitude.",
 "Nieprawidłowy typ obiektu.":"Invalid object type.",
 "Rektascensja musi należeć do zakresu 0–360° (bez 360°).":"Right ascension must be at least 0° and less than 360°.",
 "Deklinacja musi należeć do zakresu −90–90°.":"Declination must be between −90° and 90°.",
 "Plik przekracza 512 KiB.":"File exceeds 512 KiB.",
 "Nieprawidłowy format lub limit 200 obiektów.":"Invalid format or the 200-object limit was exceeded.",
 "Powtórzony identyfikator.":"Duplicate identifier.",
 "Konflikt identyfikatora. Import nie nadpisuje istniejących obiektów.":"Identifier conflict. Import does not overwrite existing objects.",
 "Limit 200 obiektów.":"Limit of 200 objects.",
 "Brak elementów orbity.":"Missing orbital elements.",
 "Nieprawidłowe elementy orbity: epoka JD TDB, q w au, e oraz kąty w stopniach.":"Invalid orbital elements: epoch JD TDB, q in au, e and angles in degrees.",
 "Nieprawidłowe a, e lub M.":"Invalid a, e or M.",
 "Wymagane dwie linie TLE.":"Two TLE lines are required.",
 "TLE: wymagane dwie 69-znakowe linie, ten sam numer NORAD i poprawne sumy kontrolne.":"TLE: two 69-character lines, matching NORAD identifiers and valid checksums are required.",
 "Nieprawidłowa epoka lub parametry orbitalne TLE.":"Invalid TLE epoch or orbital parameters.",
 "Nieprawidłowa orbita SGP4.":"Invalid SGP4 orbit.",
 "Nie można propagować TLE w epoce.":"Unable to propagate the TLE at its epoch."
};
export function userTargetError(error:Error,language:"pl"|"en"){
 const message=error.message;
 if(Object.hasOwn(messages,message))return language==="pl"?message:messages[message];
 return language==="pl"?"Nieprawidłowe dane obiektu. Sprawdź format i wartości.":"Invalid object data. Check the format and values.";
}
