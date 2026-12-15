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

## Observatorio del ecosistema

La [vista general](https://stats.dottape.dev/es/?section=overview) compara fuentes independientes. La [música](https://stats.dottape.dev/es/?section=music) conserva las reglas de consentimiento, las exportaciones y el historial descritos más arriba. Para los demás gráficos, un Worker consulta periódicamente informes públicos o datos agregados autorizados, los filtra antes de guardarlos y crea series temporales en UTC. Las muestras que faltan o llegan tarde dejan huecos. Una fuente no disponible no implica que la actividad sea nula.

- La [red](https://stats.dottape.dev/es/?section=network) comprueba los nodos registrados cada cinco minutos. La disponibilidad es el porcentaje de comprobaciones completadas que encontraron un nodo listo. La latencia p95 indica el límite superior del intervalo de duración que contiene el percentil 95.
- Para la [infraestructura](https://stats.dottape.dev/es/?section=infrastructure) consultamos las páginas de estado de GitHub y Cloudflare cada cinco minutos. Que un incidente coincida con una comprobación fallida de DotTape no demuestra que sea la causa.
- La sección de [código abierto](https://stats.dottape.dev/es/?section=github) consulta los recuentos públicos de los repositorios de GitHub cada seis horas. Los suscriptores reciben notificaciones, mientras que las estrellas indican favoritos. Con acceso al tráfico, cada consulta vuelve a leer los últimos 14 días y sustituye los recuentos diarios. Los visitantes únicos y los autores distintos de clonaciones corresponden a un día. Las clasificaciones de rutas y sitios de referencia cubren 14 días y se publican como máximo una vez cada dos semanas.
- La [web](https://stats.dottape.dev/es/?section=web) y los Workers usan los datos agregados de Cloudflare cada 15 minutos cuando tienen autorización. Las solicitudes incluyen bots. El muestreo puede producir totales aproximados. Para calcular las tasas de error HTTP dividimos las respuestas de cada clase de error entre las solicitudes. Para los Workers dividimos las ejecuciones fallidas entre las invocaciones.
- Los totales por dominio incluyen todos los subdominios. La comparación distingue los sitios aprobados, entre ellos [community.dottape.dev](https://stats.dottape.dev/es/?section=web&property=community-site). En la comunidad medimos el tráfico sin recopilar las rutas de páginas individuales. Las [ejecuciones del Worker](https://stats.dottape.dev/es/?section=infrastructure&property=service-community-site) y la [actividad de los debates](https://stats.dottape.dev/es/?section=community) tienen informes independientes.

Las actualizaciones automáticas de las estadísticas de Cloudflare y del tráfico de GitHub requieren permisos independientes. Los datos importados una sola vez pueden seguir visibles sin actualizaciones automáticas. Consulta el [estado de las fuentes](https://stats.dottape.dev/es/?section=transparency) para comprobar la cobertura.

### Cómo leer el panel web

Empieza por los gráficos, compara sitios o repositorios y abre una métrica para consultar los valores exactos y su cobertura.

- **Audiencia.** Cloudflare estima las direcciones IP distintas del último día UTC completo disponible para un dominio y todos sus subdominios, incluidos los bots. Varias personas pueden compartir una IP. Nunca sumes cifras entre días o dominios. Las páginas vistas también abarcan días completos y todo el dominio. Las visitas cuentan entradas a un sitio concreto desde otro sitio o un enlace directo.
- **Procedencia.** El mapa por país muestra solicitudes y puede usar datos muestreados. La clasificación de páginas solo incluye rutas públicas autorizadas con al menos 10 solicitudes GET HTML correctas por cuarto de hora. La de procedencias incluye dominios externos autorizados con al menos 10 entradas válidas a dottape.dev por día UTC completo. Ambas pueden omitir tráfico.
- **Reproductor integrado.** Las solicitudes GET HTML correctas (2xx) a `unstream.app/embed/v1/` ya forman parte del total. Incluyen aperturas directas y bots. No identifican el sitio que integra el reproductor ni acreditan una escucha válida.

### Cómo leer las series

El [catálogo de métricas](https://stats.dottape.dev/api/analytics/v1/metrics) indica la fuente, la unidad, la calidad y el cálculo de cada serie. Sumamos los recuentos de intervalos separados, conservamos el último valor instantáneo o de ventana móvil, elegimos el valor más alto para los máximos y ponderamos las medias por el número de muestras. Sumar los visitantes únicos diarios no permite calcular los de un periodo más largo.

Conservamos los datos de cinco y quince minutos durante 7 días, los horarios durante 90 días y los diarios durante 731 días. El tráfico diario de GitHub, los agregados mensuales y el historial de incidentes de los proveedores no tienen una fecha de caducidad prevista.

### API pública

[OpenAPI](https://stats.dottape.dev/api/analytics/v1/openapi.json) describe los endpoints de solo lectura bajo `/api/analytics/v1/`. Consulta `overview`, `properties`, `sources`, `metrics`, `methodology` e `incidents`. Para las series, elige `music`, `web`, `github`, `network` o `infrastructure`.

[Ejemplo de consulta](https://stats.dottape.dev/api/analytics/v1/network?period=7d&granularity=day) · Filtra por `property` y `metric`. Elige `period` (24h, 7d, 30d, 90d, 1y, all), `granularity` (auto, hour, day, month) y `format` (json, csv, openmetrics).

## Actividad de la comunidad

La sección [Comunidad](https://stats.dottape.dev/es/?section=community) muestra las publicaciones públicas actuales por sección y estado, los comentarios públicos, los votos a favor y en contra y las novedades publicadas. Los totales incluyen las RFC. Los votos expresan interés, sin contar participantes únicos ni decidir la especificación. Se excluyen las publicaciones fusionadas, los contenidos pendientes de aprobación, las notas internas, los textos y los datos de las cuentas. [Descarga los datos actuales](https://stats.dottape.dev/api/analytics/v1/community) en JSON o añade `?format=csv` o `?format=openmetrics`. Si la fuente no está disponible, el informe no muestra valores.
