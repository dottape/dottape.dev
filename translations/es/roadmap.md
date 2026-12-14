# Hoja de ruta

De M0 a M2 se cubre el trabajo local aprobado. El perfil experimental y el lector de navegador ofrecen un caso de prueba común a implementadores independientes. Los hitos posteriores son propuestas. La publicación y el despliegue requieren decisiones separadas.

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

Revisar la RFC 0002 con operadores independientes. Desconectar cada nodo por turnos e iniciar un lector nuevo solo con el identificador de edición y acceso válido. Comprobar la localización, el manifiesto completo y cada recurso necesario. Incluir un nodo de lectura del registro. Demostrar la reparación y repetir la prueba tras cambiar de alojamiento. El caso de M0 lo simula localmente. Operar servicios requiere otra decisión.

Revisar la RFC 0003 con una edición de varios autores, una copia certificada y un permiso de invitado. Comparar decisiones antes y después de la transferencia, en dos réplicas y con pruebas desactualizadas. Resolver la tensión entre revocación inmediata y escucha sin conexión antes de prometerlas.

Usar el paquete de Harbour Lights de la RFC 0004 para comparar huellas y firmas calculadas por separado. Evaluar localmente la emisión duplicada, la sustitución de metadatos y los fallos de red. Una prueba de red conforme al ADR 0003 requiere aprobación aparte.

**Criterio de cierre** — Documentar los perfiles admitidos, la respuesta a fallos y las pruebas independientes que los distinguen. Aislar las funciones experimentales.

## DotTape Studio · Crear un archivo .tape

Studio es una propuesta de herramienta de creación para artistas independientes y responsables de selección. Su objetivo es transformar una primera secuencia de un álbum conceptual o una mixtape en un archivo `.tape` portátil sin editar el manifiesto a mano.

El prototipo propuesto sigue las decisiones de duración y empaquetado de M1 y M2.

1. **Organizar ambas caras.** Elegir C30, C60 o C90. Distribuir grabaciones enteras, introducciones habladas y pausas entre las dos caras. Mostrar el tiempo restante en cada cara mientras se elige cuándo dar la vuelta al casete.
2. **Diseñar la cinta.** Componer la portada, el lomo, la contraportada y las etiquetas de ambas caras. Previsualizar la J-card desplegada y describir cada imagen.
3. **Editar el libreto.** Ordenar ilustraciones, notas, créditos y agradecimientos. Vincular las letras a sus pistas. Revisar la atribución y los permisos de cada contribución.
4. **Validar y exportar.** Señalar los recursos ausentes, los excesos de tiempo y el material privado antes de guardar localmente el archivo `.tape`. Separar la publicación y la certificación NFT de la exportación.

**Criterio de cierre** — Un artista exporta un álbum conceptual y otra persona exporta una mixtape. Un lector independiente conserva los límites de las caras, la secuencia, las pausas, los créditos y el diseño sin acceder a Studio. Un lector de pantalla puede seguir el libreto en orden.

## M3 · Estudiar una versión interoperable

Proponer una batería de pruebas de conformidad y probar con herramientas independientes. Revisar la política de compatibilidad, la gobernanza, las licencias y la autoridad para publicar. Los SDK y una CLI siguen siendo posibilidades para probar la especificación.

**Criterio de cierre** — Registrar una decisión explícita de lanzamiento con pruebas reproducibles, limitaciones conocidas y política de migración. La publicación requiere autorización aparte.
