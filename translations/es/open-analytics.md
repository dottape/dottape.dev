# Open Analytics · Escuchas semanales

[Ver los gráficos semanales](https://stats.dottape.dev/es/)

**El recuento de escuchas está desactivado por defecto.** Puedes activarlo en los ajustes del reproductor Unstream, independiente o integrado. La elección se aplica al casete actual de esa pestaña y se reinicia al cambiar de archivo o recargar la página. Desactívalo en cualquier momento para detener futuros envíos. Puedes escuchar en ambos casos.

Solo se admiten las demos públicas aprobadas. Cuando abres un archivo local o lo pasas a Unstream, el reproductor compara en tu dispositivo el SHA-256 del archivo completo con la lista aprobada y el catálogo público. Nunca envía el archivo, su nombre ni una huella desconocida para las estadísticas. Se excluyen las copias privadas y las vistas previas de Studio y del Playground.

## ¿Cuándo se cuenta una escucha?

Para un casete publicado, accesible al público y autorizado para el recuento, cada reproducción de un tema cuenta una vez tras **30 segundos de reproducción efectiva**. Para temas de menos de 30 segundos se exige el **90 %** de la duración. Un tema de 20 segundos cuenta tras 18 segundos. Las descargas, las solicitudes de intervalos de bytes y los reintentos nunca cuentan.

Con tu consentimiento y una coincidencia exacta con la demo pública, Unstream envía a dottape.dev solo la huella del archivo, la cara y la posición del tema, una vez por escucha válida. El recuento no utiliza cookies ni identificadores de oyentes. Cloudflare recibe datos de conexión para la entrega y la seguridad. DotTape actualiza de inmediato los totales semanales UTC sin guardar informes individuales ni historiales de escucha.

Los dos [nodos públicos](/rfc/0002/) cuentan por separado las respuestas que sirven un archivo público completo, por edición, al margen de los ajustes del reproductor. Se excluyen las solicitudes HEAD, los intervalos de bytes y las comprobaciones técnicas. La entrega no demuestra que alguien guardara el archivo o lo escuchara. Una descarga repetida puede volver a contar.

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

## ¿Qué datos publicamos?

La semana empieza el lunes a las 00:00 UTC. Conservamos los recuentos de la semana actual y hasta 52 semanas completas. Al cerrar cada semana sumamos los datos de ambos nodos, omitimos cada total inferior a 20 y redondeamos los demás hacia abajo a la decena. Los datos no miden oyentes únicos ni casetes escuchados por completo. Excluimos de los totales por autor los créditos sin verificar o atribuidos solo a la edición. Estas precauciones no garantizan el anonimato.

Las exportaciones semanales **JSON** y **OpenMetrics 1.0** ofrecen datos agregados sin desglose por nodo ni por oyente. Consulta el [aviso de privacidad](/privacy/) para contactar con nosotros.

`GET /api/analytics/weekly` · `GET /api/analytics/metrics`

Los operadores comprobarían el funcionamiento del servicio en `/healthz`, la disponibilidad para recibir solicitudes en `/readyz` y las métricas operativas en `/metrics` (Prometheus 0.0.4, legible por un colector OpenTelemetry con receptor Prometheus). Estas comprobaciones no demuestran que alguien haya escuchado un tema.
