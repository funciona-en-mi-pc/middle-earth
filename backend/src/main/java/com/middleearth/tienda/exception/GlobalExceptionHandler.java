package com.middleearth.tienda.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import jakarta.servlet.http.HttpServletRequest;

/* =========================================================
   GlobalExceptionHandler — un solo lugar para los errores
   ---------------------------------------------------------
   Los servicios lanzan excepciones y NO saben nada de HTTP.
   Esta clase las atrapa y decide el codigo de respuesta:

     RecursoNoEncontradoException ..... 404
     ReglaNegocioException ............ 409
     CredencialesInvalidasException ... 401
     datos mal formados ............... 400
     sin permiso ...................... 403

   Asi ningun controlador necesita try/catch, y todos los
   errores salen con la misma forma (ErrorResponse).
   ========================================================= */
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(RecursoNoEncontradoException.class)
    public ResponseEntity<ErrorResponse> noEncontrado(RecursoNoEncontradoException e, HttpServletRequest peticion) {
        return responder(HttpStatus.NOT_FOUND, e.getMessage(), peticion);
    }

    @ExceptionHandler(ReglaNegocioException.class)
    public ResponseEntity<ErrorResponse> reglaDeNegocio(ReglaNegocioException e, HttpServletRequest peticion) {
        return responder(HttpStatus.CONFLICT, e.getMessage(), peticion);
    }

    @ExceptionHandler(CredencialesInvalidasException.class)
    public ResponseEntity<ErrorResponse> credenciales(CredencialesInvalidasException e, HttpServletRequest peticion) {
        return responder(HttpStatus.UNAUTHORIZED, e.getMessage(), peticion);
    }

    /* Fallo un @NotBlank, @Min, @Email... de un DTO. Se devuelve
       el mensaje del primer campo que no paso. */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> datosInvalidos(MethodArgumentNotValidException e, HttpServletRequest peticion) {
        String mensaje = e.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(error -> error.getDefaultMessage())
                .orElse("Datos invalidos.");
        return responder(HttpStatus.BAD_REQUEST, mensaje, peticion);
    }

    /* El JSON no se pudo leer, o un id de la URL no es un numero. */
    @ExceptionHandler({ HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class })
    public ResponseEntity<ErrorResponse> peticionMalFormada(Exception e, HttpServletRequest peticion) {
        return responder(HttpStatus.BAD_REQUEST, "La petición no tiene el formato esperado.", peticion);
    }

    /* El token es valido pero el rol no alcanza (@PreAuthorize). */
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorResponse> sinPermiso(AccessDeniedException e, HttpServletRequest peticion) {
        return responder(HttpStatus.FORBIDDEN, "No tienes permiso para hacer esto.", peticion);
    }

    private ResponseEntity<ErrorResponse> responder(HttpStatus estado, String mensaje, HttpServletRequest peticion) {
        return ResponseEntity.status(estado)
                .body(new ErrorResponse(estado.value(), mensaje, peticion.getRequestURI()));
    }
}
