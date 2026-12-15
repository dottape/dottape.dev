# Open Analytics Live · Escuchas y descargas

[Ver los gráficos en directo](https://stats.dottape.dev/es/)

Los totales públicos son exactos desde la primera escucha válida y la primera descarga completa. Mientras la página esté visible, los totales se actualizan cada 30 segundos y los detalles cada minuto. La [red](https://network.dottape.dev/es/) comprueba el estado de los nodos cada cinco minutos.

**El recuento de escuchas está desactivado por defecto.** En unstream.app eliges si quieres contar tus escuchas al insertar la primera cinta pública reconocida. Este navegador guarda tu respuesta en el dispositivo, incluso si rechazas el recuento. Si aceptas, el recuento es automático para las cintas públicas verificadas, incluidas las copias locales. Puedes desactivarlo en Opciones en cualquier momento para detener futuros envíos. Al borrar los datos del sitio se restablece la elección. Si el almacenamiento está bloqueado, solo se aplica a la página abierta.

Los reproductores integrados ofrecen una elección independiente en Opciones para cada cinta que se carga. No usan la preferencia guardada. Puedes escuchar en ambos casos.

Solo se admiten las demos públicas aprobadas. Cuando abres un archivo local o lo pasas a Unstream, el reproductor compara en tu dispositivo el SHA-256 del archivo completo con la lista aprobada y el catálogo público. Nunca envía el archivo, su nombre ni una huella desconocida para las estadísticas. Se excluyen las copias privadas y las vistas previas de Studio y del Playground.

## ¿Cuándo se cuenta una escucha?

Para un casete publicado, accesible al público y autorizado para el recuento, cada reproducción de un tema cuenta una vez tras **30 segundos de reproducción efectiva**. Para temas de menos de 30 segundos se exige el **90 %** de la duración. Un tema de 20 segundos cuenta tras 18 segundos. Las descargas, las solicitudes de intervalos de bytes y los reintentos nunca cuentan como escuchas.

Con tu consentimiento y una coincidencia exacta con la demo pública, Unstream envía a dottape.dev solo la huella del archivo, la cara y la posición del tema, una vez por escucha válida. El recuento no utiliza cookies ni identificadores de oyentes. Cloudflare recibe datos de conexión para la entrega y la seguridad. DotTape actualiza de inmediato los totales en UTC sin guardar informes individuales ni historiales de escucha.

Los dos [nodos públicos](/rfc/0002/) cuentan por separado las respuestas que sirven un archivo público completo, por edición, al margen de los ajustes del reproductor. Se excluyen las solicitudes HEAD, los intervalos de bytes y las comprobaciones técnicas. La entrega no demuestra que alguien guardara el archivo o lo escuchara. Una descarga repetida puede volver a contar.

## Descargas y escuchas

**Ejemplo.** Una persona descarga un casete y escucha A1 dos veces con el recuento activado. Otra escucha B1 una vez. La edición registra tres escuchas y una descarga.

```mermaid
%% Fig. 41 · Dos temas, una descarga
%% Dos escuchas de A1 y una de B1 suman tres escuchas de la edición. La entrega del archivo completo se cuenta por separado.
flowchart TD
  a["A1 · 2"] --> focus["Edición · 3 escuchas"]
  b["B1 · 1"] --> focus
  c["Archivo completo"] --> d["1 descarga"]
```

La edición, la cara y la posición identifican el tema. Si Mira y Leo escribieron A1 juntos, cada uno suma dos escuchas, aunque Mira haya escrito tanto la letra como la música. Sumar sus totales contaría dos veces las mismas escuchas. Solo se incluyen los perfiles públicos aprobados de autores que figuran expresamente en los créditos del tema. Un crédito de la edición por sí solo no basta.

## Elegir el periodo

Todos los periodos usan UTC. **Últimas 24 h** abarca 24 intervalos horarios, incluida la hora actual. **Hoy** empieza a medianoche. **7 días** y **30 días** incluyen hoy. **12 meses** incluye el mes en curso. **Siempre** comienza cuando se activó el recuento. Los recuentos del 15 de diciembre de 2026 previos al seguimiento por horas figuran en los totales del día, del mes y del histórico. No podemos asignarlos a una hora concreta.

**En alza** muestra los aumentos de escuchas en los últimos siete días naturales, incluido hoy, frente a los siete anteriores. Pasar de dos a cinco escuchas se muestra como +3.

## ¿Qué datos publicamos?

[Open Analytics Live](https://stats.dottape.dev/es/) publica totales agregados exactos desde la primera escucha válida y la primera descarga pública completa. No publicamos identificadores de oyentes ni la hora exacta de cada evento. Cuando hay poca actividad, alguien que sepa cuándo escuchabas música podría deducir qué tema elegiste al observar cómo cambian las cifras. Los totales no miden oyentes únicos.

[Escuchas por reproductor](https://stats.dottape.dev/es/#players) muestra las escuchas válidas del periodo elegido, incluidas las de copias locales reconocidas. Hoy solo participa Unstream Web. La futura aplicación de escritorio de Unstream y cada reproductor de terceros necesitarán una autorización independiente. Los totales por reproductor se mantienen separados de los totales por nodo y edición. El reproductor no envía campos adicionales ni identificadores del dispositivo. El origen declarado no autentica a la aplicación ni a quien escucha.

[Descargas por nodo](https://stats.dottape.dev/es/#nodes) muestra cuántas descargas públicas completas ha servido cada nodo autorizado y su porcentaje del total del periodo elegido. No atribuimos las escuchas a los nodos de distribución, incluso cuando un archivo local coincide con una edición pública. Si hay poca actividad, alguien que sepa cuándo descargaste un archivo podría deducir qué nodo lo proporcionó.

Conservamos los recuentos horarios durante 32 días, los diarios durante 13 meses y los semanales durante un máximo de 52 semanas completas además de la actual. Conservamos los totales mensuales mientras la edición esté autorizada para el recuento a fin de mostrar el total histórico.

## Exportaciones públicas

El [informe JSON en directo](https://stats.dottape.dev/api/analytics/live) admite los siguientes periodos. El valor predeterminado es `live`.

`GET /api/analytics/live?period=live` · `today` · `7d` · `30d` · `12m` · `all`

Para el periodo elegido, la lista `deliveries` indica el identificador público (`id`) y el número de descargas (`downloads`) de cada nodo autorizado. Estos recuentos por nodo no se desglosan por edición, pista ni oyente.

La lista `players` indica el identificador público de cada reproductor autorizado (`id`, actualmente `unstream-web`) y el número de escuchas (`listens`) del mismo periodo.

El [JSON semanal](https://stats.dottape.dev/api/analytics/weekly) incluye las semanas cerradas que empiezan el lunes a las 00:00 UTC. [OpenMetrics 1.0](https://stats.dottape.dev/api/analytics/metrics) muestra los totales históricos. Los datos se agregan sin desglose por nodo ni por oyente. Consulta el [aviso de privacidad](/privacy/).
