/* =========================================================
   razas.js — El retrato y el lema de cada raza
   ---------------------------------------------------------
   La tabla RAZA solo trae id y nombre: el SQL manda en los
   datos. El retrato y el lema son decoracion del frontend,
   por eso viven aqui y se buscan por razaId. Una raza nueva
   sin entrada en LEMAS simplemente no muestra lema.

   Los retratos estan en public/img/razas/{razaId}.jpg, en
   vitral como los objetos. Son cuadrados, de cuerpo entero y
   con el personaje al centro (hechos en Leonardo).
   ========================================================= */

const LEMAS = {
  1: 'Pequeño, valiente y de buen comer.',
  2: 'Vista aguda y arco certero.',
  3: 'Hacha firme y barba larga.',
  4: 'Nacido para la espada y el mando.',
  5: 'Guarda el fuego de los Istari.',
}

export function imagenRaza(razaId) {
  return razaId ? `/img/razas/${razaId}.jpg` : ''
}

export function lemaRaza(razaId) {
  return LEMAS[razaId] ?? ''
}
