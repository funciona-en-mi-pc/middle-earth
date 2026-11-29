import { useCallback, useEffect, useState } from 'react'

/* =========================================================
   useCarga — pedir datos al servidor y esperar la respuesta
   ---------------------------------------------------------
   En la etapa 2 los datos estaban en localStorage y se leian
   al instante:

       const productos = listarProductos()

   Ahora vienen del backend y TARDAN: la funcion devuelve una
   promesa. Un componente de React no puede "esperar" mientras
   se dibuja, asi que se hace en tres tiempos:

     1. Se dibuja sin datos (aviso de "Cargando...").
     2. useEffect lanza la peticion DESPUES de dibujar.
     3. Cuando llega la respuesta, setEstado guarda los datos
        y React vuelve a dibujar, ahora con ellos.

   Ese baile es igual en todas las paginas, por eso vive aqui
   y no repetido veintiuna veces.

   USO
     const { datos, cargando, error, recargar } =
       useCarga(() => listarProductos({ categoriaId }), [categoriaId])

     datos ...... lo que devolvio la funcion (null mientras carga)
     cargando ... true hasta la primera respuesta
     error ...... el mensaje, si la peticion fallo
     recargar ... vuelve a pedir: se llama despues de guardar,
                  borrar o comprar, para ver los datos frescos

   `dependencias` funciona como en useEffect: si cambia alguna
   (un filtro, el id de la URL), se vuelve a pedir.

   AL RECARGAR NO SE BORRA LO QUE YA HABIA
   Los datos viejos siguen en pantalla hasta que llegan los
   nuevos. Si no, cada clic haria parpadear la tabla entera.

   `vigente` evita un error clasico: si el usuario cambia de
   pagina antes de que llegue la respuesta, esa respuesta ya
   no le sirve a nadie y no debe tocar el estado.
   ========================================================= */

export function useCarga(cargar, dependencias = []) {
  const [estado, setEstado] = useState({ datos: null, cargando: true, error: null })
  const [vuelta, setVuelta] = useState(0)

  useEffect(() => {
    let vigente = true

    cargar().then(
      (datos) => { if (vigente) setEstado({ datos, cargando: false, error: null }) },
      (fallo) => { if (vigente) setEstado((previo) => ({ ...previo, cargando: false, error: fallo.message })) },
    )

    return () => { vigente = false }
    /* `cargar` es una funcion nueva en cada dibujado: si fuera
       dependencia, pediria sin parar. Mandan las dependencias
       que declara quien usa el hook. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...dependencias, vuelta])

  const recargar = useCallback(() => setVuelta((numero) => numero + 1), [])

  return { ...estado, recargar }
}
