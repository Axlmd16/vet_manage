# HU-28 – Registrar la recepción de una orden de compra

## Información general

| Campo | Información |
|---|---|
| Nombre | Registrar la recepción de una orden de compra |
| Número | HU-28 |
| Actor | Bodeguero |
| Requerimientos vinculados | RF-02, RF-03; recepción de órdenes y movimientos de entrada |
| Módulo responsable | Tienda / Inventario |
| Dependencias | HU-27 |
| Estimación | 8 puntos |

## Descripción

Como bodeguero, quiero registrar las cantidades recibidas de una orden y asociarlas con sus lotes y fechas de caducidad cuando corresponda, para actualizar las existencias y conservar la trazabilidad de la recepción.

## Criterios de aceptación (Gherkin)

**Escenario: Recibir una orden completa**

- Dado que existe una orden pendiente y el bodeguero registra las cantidades recibidas
- Cuando confirma la recepción con los datos de lote requeridos
- Entonces el sistema actualiza las existencias, registra el movimiento de entrada asociado a la orden y cambia su estado a “Recibida”.

**Escenario: Registrar una recepción parcial**

- Dado que se recibe una cantidad menor a la pendiente de uno o más productos
- Cuando el bodeguero confirma la recepción
- Entonces el sistema actualiza las existencias solo con las cantidades recibidas y cambia el estado de la orden a “Parcialmente recibida”.

**Escenario: Completar una recepción parcial**

- Dado que una orden está parcialmente recibida y aún tiene cantidades pendientes
- Cuando el bodeguero registra una nueva recepción dentro de las cantidades pendientes
- Entonces el sistema actualiza las existencias y marca la orden “Recibida” cuando ya no queden cantidades pendientes.

**Escenario: Rechazar una cantidad inválida**

- Dado que la cantidad ingresada es igual o menor que cero, o supera la cantidad pendiente
- Cuando el bodeguero intenta confirmar la recepción
- Entonces el sistema rechaza el registro e indica cuánto queda pendiente.

**Escenario: Validar los datos del lote**

- Dado que el producto requiere control por lote o fecha de caducidad
- Cuando el bodeguero registra su recepción
- Entonces el sistema exige los datos requeridos y no confirma la recepción mientras falten.