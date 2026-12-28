# Hoja de ruta

Consulta la [hoja de ruta de DotTape](https://community.dottape.dev/roadmap?board=dottape) para ver las novedades, las pruebas en curso y los planes para el formato, Studio y Playground.

El [borrador de trabajo v0.2](/spec/v0.2/) está abierto a la [revisión de la comunidad](/open-questions/). Los hitos M0 a M2 documentan el trabajo previo sobre las cintas WAV de la v0.1 y el reproductor del navegador. La publicación y el despliegue requieren decisiones separadas.

## Portal para desarrolladores · 21 de diciembre de 2026

En el [portal para desarrolladores](https://developers.dottape.dev/es/) puedes consultar las [guías de los kits](https://developers.dottape.dev/es/guides/) y usar el [playground de la API](https://developers.dottape.dev/es/playground/) generado a partir de OpenAPI sin iniciar sesión. Para [registrar una aplicación](https://developers.dottape.dev/es/apps/), inicia sesión con tu cuenta .tape. El entorno de pruebas está disponible de inmediato para ti y para las personas que añadas como probadores. El acceso a producción requiere aprobación manual.

**Datos y permisos** — Antes de autorizar el acceso puedes ver para qué se usarán los datos y quién los recibirá. Puedes compartir solo un identificador específico de la aplicación y del entorno, añadir tu alias si se solicita o denegar el acceso. Los permisos son de solo lectura. La aplicación no puede modificar datos ni publicar en tu nombre. Puedes revocar el acceso en cualquier momento en Aplicaciones conectadas.

Sigue la [conversación sobre el portal para desarrolladores](https://community.dottape.dev/p/61) en inglés o consulta las [novedades de DotTape](/changelog/).

## Open Analytics · 20 de diciembre de 2026

Con tu permiso, Studio comunica las exportaciones correctas y Playground los resultados de las verificaciones. Puedes consultar y borrar el [registro local de envíos](/privacy/). El principal indicador de escucha en [Open Analytics](/open-analytics/) es el número de cintas completadas. Unstream Web cuenta juntas las cintas públicas y privadas sin identificarlas. Cada cara reproducible debe terminar de forma natural tras reproducirse al menos el 90 % de su contenido. El envío es opcional e independiente del formato.

**Próximas comprobaciones** — Verificar que las primeras estimaciones diarias respeten el mínimo de diez muestras por grupo. Revisar el recuento diario de miembros de Openheard e investigar las lagunas en las mediciones del navegador. Parte de la actividad sin conexión puede quedar sin registrar. Sigue las actualizaciones en el [registro de novedades de la comunidad](https://community.dottape.dev/changelog).

## M0 · Base documental

Preparar un borrador v0.1 independiente, manifiesto, principios de diseño, terminología, modelo de dominio y propuesta de gobernanza. Registrar las decisiones y cuestiones abiertas. Presentar el texto canónico y un ejemplo con dos pruebas de duración en un sitio estático de documentación.

**Criterio de cierre** — Una instalación local con versiones fijadas permite comprobar el borrador y los casos de prueba, generar el sitio y recorrer sus enlaces internos. El resultado permite revisar aparte el alojamiento. M0 no autoriza publicar ni desplegar.

## M1 · Definir el archivo experimental

La especificación v0.1 define el perfil `self-contained` y el perfil experimental `illustrated`. Los formatos C30, C60 y C90 ofrecen 15, 30 y 45 minutos por cara respectivamente. Se comprueba cada cara por separado. Cada pista e introducción hablada remite a un WAV local. El silencio ocupa tiempo sin grabación. La huella de edición cubre secuencia, créditos, política y compromisos criptográficos sobre los contenidos, incluido el diseño si existe.

**Criterio de cierre** — Analizar el archivo *Harbour Lights* según las reglas escritas. Reproducir su huella y firmas de autor. Aceptar una duración exacta y rechazar un exceso de un milisegundo aunque sobre tiempo en la otra cara.

## M2 · Inspeccionar y validar un archivo

El entorno de pruebas abre el ejemplo o un archivo `.tape` local. Comprueba el contenedor, las duraciones, el audio y las firmas de autor que haya. Permite inspeccionar el manifiesto y los créditos sin iniciar la reproducción. Una vista previa de audio opcional ayuda a probar la secuencia, las pausas deliberadas y el cambio de cara. La experiencia completa de escucha corresponde a otra aplicación.

**Criterio de cierre** — Pausar un C60 en 10:00 de la cara A. Volver a abrirlo en ese punto, darle la vuelta a 20:00 de la cara B y volver a 10:00 de la cara A. Probar por separado el avance rápido, el rebobinado, el audio al revés y un solo cambio automático al final físico de la cara. Inspeccionar una edición ilustrada con el audio en pausa. Comprobar el diseño, las descripciones de las imágenes, el orden de las páginas y las referencias a pistas. Rechazar un archivo dañado sin reproducirlo. Volver a abrir el ejemplo original. Sin cuentas, subidas, registro ni cadena de bloques.

## Revisión propuesta · Reproducción multiplataforma

Los objetivos obligatorios son Android, dispositivos Apple, ordenadores y un reproductor web con WebAssembly. La RFC 0005 propone archivos de prueba comunes para FLAC y Ogg Opus. Comparar duraciones, avance y rebobinado rápidos, reproducción al revés e integridad entre decodificadores nativos y WebAssembly. Mantener aparte el desarrollo de aplicaciones.

**Criterio de cierre** — Registrar resultados en dispositivos y navegadores para ambas representaciones, incluidas interrupciones, cambios de cara y ediciones largas. Verificar que la memoria se mantenga acotada antes de ampliar el límite experimental del archivo. Resolver cómo se vincula cada codificación con la edición firmada.

## Revisión propuesta · Lectores independientes y servicios de red

Pedir a artistas y responsables de selección que comparen la misma secuencia en reproductores independientes. Revisar la reproducción accesible, precisión temporal, exportación privada, otros códecs y recursos por referencia. Decidir si aporta valor un esquema legible por máquina.

Probar la opción [Solo DotTape](/rfc/0002/) prevista para las entregas privadas en el lanzamiento. Conservar el original en el dispositivo, advertir del riesgo de interrupciones y exigir el consentimiento expreso antes de subir los datos. Obtener una nueva autorización antes de copiarlos a otro operador. Para probar la federación, desconectar cada nodo por turnos, incluido uno de lectura del registro. Con solo el identificador de la edición y un permiso válido, comprobar que se pueda localizar y recuperar la edición completa y acceder a las claves sin depender del nodo ausente. Repetir la prueba tras la reparación. Las simulaciones locales no demuestran la disponibilidad en producción.

Comprobar la [tarifa del nodo](/glossary/#term-node-fee) cuando dos nodos comunican la misma venta. Descargar desde otra [réplica](/glossary/#term-replica) sin cambiar el reparto acordado. Tras un reembolso parcial, verificar solo la diferencia con el porcentaje original y conservar las pruebas en privado para posibles disputas.

Usar la [RFC 0003](/rfc/0003/) para probar una edición con varios autores, un permiso de invitado y una transferencia. Comprobar que la dedicatoria siga en manos del destinatario original y que el comprador no reciba el historial de escucha ni los permisos anteriores. Rechazar las pruebas caducadas y hacer que los permisos sin conexión vinculados al titular caduquen en las 24 horas siguientes a su emisión o antes si termina la autorización en la que se basan.

Usar el paquete de Harbour Lights de la [RFC 0004](/rfc/0004/) para comparar huellas y firmas calculadas por separado. Evaluar localmente la emisión duplicada, la sustitución de metadatos y los fallos de red. Una prueba de red conforme al [ADR 0003](/adr/0003/) requiere aprobación aparte.

**Criterio de cierre** — Documentar los perfiles admitidos, la respuesta a fallos y las pruebas independientes que los distinguen. Aislar las funciones experimentales.

## DotTape Network · Prueba propuesta

Quien escucha música puede ayudar a conservar una edición rara desde su ordenador. La prueba no tiene fecha de lanzamiento. Se mantienen la reproducción local, el formato de archivo y las obligaciones de los [nodos federados](/rfc/0002/).

```mermaid
%% Fig. 20 · De la prueba de escritorio a la revisión pública
%% Empezar con archivos públicos en el ordenador. Tras comprobar las entregas, las pruebas móviles y la simulación de puntos pasan a una revisión independiente.
flowchart TD
  rights["Derechos de distribución"] --> focus["Prueba de escritorio"]
  focus --> proof["Verificar entregas"]
  proof --> mobile["Pruebas móviles"]
  proof --> credits["Simular DTK"]
  mobile --> review["Revisión pública"]
  credits --> review
```

| Etapa | Resultados para el debate |
| --- | --- |
| 1 · Escritorio | En Windows, macOS y Linux ofrecer [tres plazas](/rfc/0014/) y empezar con [archivos públicos autorizados](/rfc/0017/). Probar la pausa, la salida, la retirada y el rechazo de un cuarto archivo. Comparar espacio ocupado y datos enviados con los límites elegidos. |
| 2 · Recuperación | Desconectar un [par](/rfc/0013/) a mitad de una transferencia. Recuperar solo los bloques que faltan, comparar la huella final y medir los bytes aportados por el nodo. Repetir sin pares. Rechazar bloques alterados y [recibos](/rfc/0016/) ya usados. |
| 3 · Dispositivos | Probar Android en carga con Wi-Fi sin límite de datos, iOS durante el uso y navegadores con la página abierta. Medir batería y tráfico. Suspender cada aplicación y comprobar que la red puede prescindir de ese par. Evaluar los NAS más adelante. |
| 4 · Puntos | Simular los [DotTracks](/rfc/0015/) en varios dispositivos. Comparar cintas raras y comunes, verificar solicitudes duplicadas y publicar resultados agregados en [Open Finance](/open-finance/). Sin saldo canjeable. |

**Antes de abrir una red de pruebas pública**, revisar derechos, privacidad, prevención de abusos, costes y financiación según la [RFC 0018](/rfc/0018/). Publicar las observaciones y las objeciones pendientes. Cualquier ensayo con tokens en Base Sepolia requerirá una decisión aparte. Se puede contribuir sin cartera.

## DotTape Studio · Crear un archivo .tape

Con [Studio](https://studio.dottape.dev/es/) puedes preparar un álbum o una mixtape y exportar un archivo portátil `.tape` v0.2 en el navegador, sin cuenta.

**Proyectos privados · Piloto.** Con una cuenta .tape opcional puedes guardar perfiles de creador, retomar un borrador en otro dispositivo y confirmar la transferencia de los archivos originales adjuntos. Un asistente conectado mediante MCP necesita una autorización independiente para listar los proyectos, leer su contenido o crear otros nuevos. No puede acceder a los originales ni editar proyectos existentes. Consulta el [aviso de privacidad](/privacy/). Conecta un asistente compatible a `https://api.dottape.dev/mcp`.

**DotTape Publishing · Pendiente de lanzamiento.** Quien cree la cinta revisará los créditos y los permisos y preparará los archivos Opus y FLAC de la misma edición. La descarga y el streaming requieren permisos independientes. Un revisor deberá comprobar cada archivo y su autorización para cada nodo. Ni la exportación ni el acceso del asistente publican la cinta.

1. **Organizar ambas caras.** Elegir C30, C60 o C90. Distribuir grabaciones enteras, introducciones habladas y pausas entre las dos caras. Mostrar el tiempo restante en cada cara mientras se elige cuándo dar la vuelta al casete.
2. **Diseñar la cinta.** Componer la portada, el lomo, la contraportada y las etiquetas de ambas caras. Previsualizar la J-card desplegada y describir cada imagen.
3. **Editar el libreto.** Ordenar ilustraciones, notas, créditos y agradecimientos. Vincular las letras a sus pistas. Revisar la atribución y los permisos de cada contribución.
4. **Validar y exportar.** Señalar los recursos ausentes, los excesos de tiempo y el material privado antes de guardar localmente el archivo `.tape`. Separar la publicación y la certificación NFT de la exportación.

**Criterio de cierre** — Un artista exporta un álbum conceptual y otra persona exporta una mixtape. Un lector independiente conserva los límites de las caras, la secuencia, las pausas, los créditos y el diseño sin acceder a Studio. Un lector de pantalla puede seguir el libreto en orden.

## M3 · Estudiar una versión interoperable

Proponer una batería de pruebas de conformidad y probar con herramientas independientes. Revisar la política de compatibilidad, la gobernanza, las licencias y la autoridad para publicar. Usa los [lectores TapeKit](/listen/#tapekit) para comparar el mismo archivo local en varias plataformas.

**Criterio de cierre** — Registrar una decisión explícita de lanzamiento con pruebas reproducibles, limitaciones conocidas y política de migración. La publicación requiere autorización aparte.

## Revisión de la v0.2

Comparar primero [pruebas de identidad](/rfc/0007/) y [duraciones exactas](/rfc/0008/) en dos lectores. Probar después una C90 ilustrada en dispositivos reales, un permiso omitido y una recuperación privada con un nodo desconectado. Publicar los resultados y [límites de compatibilidad](/rfc/0012/) antes de elegir un perfil de lanzamiento.

[Revisión de la v0.2](/open-questions/). [Explora los debates](https://community.dottape.dev/).
