# Open Analytics · Escuchas semanales

**Propuesta en debate.** Open Analytics no recopila datos de escucha ni muestra estadísticas en directo. La prueba abarcaría solo los [nodos gestionados por los operadores participantes](/rfc/0002/). Los dispositivos del público no participarían en ninguna red entre pares. Las copias privadas y las escuchas locales quedarían excluidas.

## ¿Cuándo se cuenta una escucha?

Para un casete publicado, accesible al público y autorizado para el recuento, cada reproducción de un tema cuenta una vez tras **30 segundos de reproducción efectiva**. Para temas de menos de 30 segundos se exige el **90 %** de la duración. Un tema de 20 segundos cuenta tras 18 segundos. Las descargas, las solicitudes de intervalos de bytes y los reintentos nunca cuentan.

Solo el operador en el que comenzó la reproducción la declararía, aunque una réplica hubiera servido el audio. La semana comienza el lunes a las 00:00 UTC. Los datos se agregan una vez cerrada la semana. Las escuchas no miden cuántas personas distintas escucharon ni cuántos casetes se reprodujeron hasta el final.

## Dos temas en una semana

**Ejemplo ficticio.** A1 suma 27 escuchas válidas y B1 suma 12. Al sumarlas antes del redondeo se obtienen 39 escuchas para la edición. En cada fila se omiten los totales inferiores a 20 y los demás se redondean hacia abajo a la decena más cercana.

```mermaid
%% Fig. 41 · ¿Qué cifras aparecen?
%% El informe muestra 20 escuchas para A1 y 30 para la edición. B1 contribuye al total de la edición pero su fila queda oculta.
flowchart TD
  a["A1 · 27"] --> focus["Edición · 39"]
  b["B1 · 12"] --> focus
  a --> c["A1 · 20"]
  focus --> d["Edición · 30"]
  b --> e["B1 · oculto"]
```

Cada tema se identifica por edición, cara y posición. Supongamos que Mira escribió la letra y la música de A1 con Leo y que ninguno participó en B1. Tras revisar y aprobar ambos créditos públicos, cada autor recibe 27 escuchas y se muestran 20 para cada uno. Cada autor cuenta una vez por escucha aunque tenga varios roles. Sumar los totales de los coautores duplicaría las mismas escuchas. Los créditos de una edición v0.1 no permiten deducir los de cada tema.

## ¿Qué se compartiría?

Las exportaciones sin conexión en **JSON** y **OpenMetrics 1.0** contendrían datos semanales agregados sin desglose por nodo, etiquetas sin procesar, direcciones IP ni trazas técnicas. El redondeo y las omisiones no garantizan el anonimato. Antes de publicar o corregir los datos se revisan de nuevo los permisos y los créditos. Una corrección sustituye la semana afectada sin volver a sumarla. [Comunica un problema](/privacy/) sin publicar tu historial de escucha.

El prototipo local reserva `GET /api/analytics/weekly` para JSON y `GET /api/analytics/metrics` para OpenMetrics. El resumen permanece desactivado y no devuelve datos hasta que haya lotes aprobados.

Los operadores comprobarían el funcionamiento del servicio en `/healthz`, la disponibilidad para recibir solicitudes en `/readyz` y las métricas operativas en `/metrics` (Prometheus 0.0.4, legible por un colector OpenTelemetry con receptor Prometheus). Estas comprobaciones no demuestran que alguien haya escuchado un tema.
