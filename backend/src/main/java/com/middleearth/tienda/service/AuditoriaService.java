package com.middleearth.tienda.service;

import java.util.List;
import java.util.Objects;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.middleearth.tienda.dto.AuditoriaResponse;
import com.middleearth.tienda.entity.AuditoriaProducto;
import com.middleearth.tienda.entity.Producto;
import com.middleearth.tienda.repository.AuditoriaProductoRepository;

import lombok.RequiredArgsConstructor;

/* =========================================================
   AuditoriaService — el rastro de los cambios
   ---------------------------------------------------------
   Es el trigger TR_AUDITAR_PRODUCTO del script de Oracle:

     AFTER UPDATE OF precio, estado ON PRODUCTO

   REGLA 10: todo cambio de precio o de estado de un producto
   queda registrado, con el valor anterior, el nuevo, la fecha
   y quien lo hizo.

   Quien llama a registrarCambio es ProductoService.actualizar,
   no el controlador: asi cualquier parte del sistema que
   cambie un producto deja su rastro, sin tener que acordarse.
   ========================================================= */
@Service
@RequiredArgsConstructor
public class AuditoriaService {

    private final AuditoriaProductoRepository auditoriaRepository;

    /* Si el valor quedo igual, no se anota nada. Es el
       IF NVL(:OLD.precio,-1) <> NVL(:NEW.precio,-1) del trigger. */
    @Transactional
    public void registrarCambio(Producto producto, String campo, Object antes, Object despues, String quien) {
        if (Objects.equals(antes, despues)) return;

        AuditoriaProducto fila = new AuditoriaProducto();
        fila.setProducto(producto);
        fila.setUsuarioBd(quien);
        fila.setCampoModificado(campo);
        fila.setValorAnterior(String.valueOf(antes));
        fila.setValorNuevo(String.valueOf(despues));
        auditoriaRepository.save(fila);
    }

    @Transactional(readOnly = true)
    public List<AuditoriaResponse> listar(Long productoId, String campo) {
        return auditoriaRepository.findAllByOrderByAuditoriaIdAsc().stream()
                .filter(a -> productoId == null || a.getProducto().getProductoId().equals(productoId))
                .filter(a -> campo == null || campo.isBlank() || a.getCampoModificado().equalsIgnoreCase(campo))
                .map(AuditoriaResponse::de)
                .toList();
    }
}
