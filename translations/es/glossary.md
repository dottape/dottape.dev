# Glosario

Estos términos describen los conceptos del borrador. No imponen nombres de campos ni una estructura de almacenamiento.

## Música y autoría

- **Álbum conceptual** — Álbum cuyas canciones desarrollan una idea, un escenario o una historia común. El artista puede usar el cambio de cara para cambiar de narrador, retomar un tema o hacer avanzar la historia.
- **Mixtape** — Selección de grabaciones ordenadas para transmitir una idea o dirigirse a un público concreto. Puede incluir material original.
- **Selección musical** — Elección y ordenación de música para alguien o para una ocasión. Lo que se deja fuera puede dar tanta forma a la historia como lo que se incluye.
- **Secuencia** — Orden en que se escucha el material, incluidas las pausas y el cambio de cara.
- **Obra** — Composición u otra creación que puede interpretarse más de una vez.
- **Grabación** — Captura concreta de sonido. Dos interpretaciones de la misma obra pueden producir grabaciones distintas.
- **Lanzamiento** — Presentación de grabaciones como conjunto por parte de un artista o editor, por ejemplo, un sencillo o un álbum. Una mixtape puede nutrirse de varios lanzamientos.
- **Artista** — Persona o grupo que crea o interpreta la música. Un artista también puede publicar la edición.
- **Responsable de la publicación** — Artista, sello o responsable de una recopilación que ofrece la edición, documenta los permisos y acepta las condiciones del nodo de venta. Tener una copia no basta para poder publicar.
- **Crédito** — Atribución vinculada a una contribución, como escribir una obra, tocar en una grabación o diseñar una portada.
- **Procedencia** — Historia del origen del material y de la relación de una edición con las anteriores.

## La cinta

- **Cinta** — Programa de escucha organizado en dos caras finitas, A y B. La extensión prevista es `.tape`.
- **Cara** — Secuencia ordenada con su propio tiempo disponible.
- **Capacidad** — Tiempo disponible por cara. Un C30 ofrece 15 minutos por cara, un C60 ofrece 30 y un C90 ofrece 45.
- **Posición del cabezal** — Punto de la cinta en el que se interrumpió la escucha. Al dar la vuelta al casete cambia el tiempo medido desde el inicio de la cara seleccionada.
- **Reproducción al revés** — Escucha en sentido inverso del audio de la cara actual.
- **Cambio automático de cara** — Giro opcional al final físico de la cinta. La otra cara empieza en cero y se reproduce en sentido normal.
- **Entrada** — Una posición en la secuencia de una cara, por ejemplo una pista, una introducción hablada o un silencio intencionado.
- **Edición de cinta** — Versión concreta de una cinta creada por sus autores. Una vez publicada, su identidad permanece ligada a esa versión.
- **Copia** — Ejemplar individual de una edición. Varios oyentes pueden tener copias de la misma edición.
- **Copia certificada** — Copia individual vinculada a un token no fungible (NFT) autorizado y a pruebas verificables de la edición, sus autores y sus condiciones de reproducción.
- **Declaración de autoría** — Declaración firmada que identifica a un colaborador, su función y la obra, grabación o arreglo que declara haber creado.
- **Titular** — Cuenta registrada como propietaria del token designado en un estado concreto del libro mayor. El operador de transferencias o el nodo de alojamiento pueden ser distintos del titular.
- **Autorización de reproducción** — Permiso de una parte facultada para concederlo que especifica quién puede reproducir qué material, cómo y en qué condiciones.
- **J-card** — Carátula plegada de casete cuyos paneles exteriores forman la portada, el lomo y la contraportada. Al desplegarla aparece más espacio para la historia.
- **Etiqueta de cara** — Diseño gráfico que identifica una cara de la cinta. A y B pueden tener imágenes distintas.
- **Libreto** — Conjunto ordenado de páginas con ilustraciones, notas, letras, créditos y agradecimientos. Una página puede remitir a una entrada concreta de una cara.
- **Notas de la edición** — Textos que acompañan a la música, como el relato de una sesión de grabación por quien compuso la canción o la explicación de una transición por quien hizo la selección.
- **Dedicatoria** — Mensaje dirigido a alguien. Una dedicatoria privada corresponde exclusivamente a sus destinatarios.

## Federación

- **Federación** — Cooperación entre servicios de gestión independiente mediante un protocolo compartido. Una cinta también puede pasar directamente de una persona a otra.
- **Nodo** — Servicio que participa en la federación. Un colectivo de artistas, un sello independiente o un archivo comunitario podrían gestionar uno cada uno.
- **Nodo de venta** — El único nodo que elige quien publica para gestionar las ventas de una edición. El comprador puede descargarla desde cualquier nodo autorizado.
- **Tarifa del nodo** — La única tarifa que acepta quien publica para esa edición. Puede ser cero, un importe fijo por publicación aceptada o un porcentaje de cada venta neta. El nodo de venta paga a las réplicas las partes acordadas con cargo a esa comisión.
- **Registro de la federación** — Registro compartido que mantiene DotTape para coordinar los nodos. Es independiente del registro de decisiones del proyecto y de posibles listas futuras de extensiones del formato.
- **Réplica** — Reproducción verificada de los datos de la edición en otro nodo autorizado. Conserva la identidad de la edición y excluye las dedicatorias privadas. Facilitar la descarga no da derecho a una comisión adicional.
- **Dominio de fallo** — Recursos que pueden quedar indisponibles al mismo tiempo. Dos nodos que dependen del mismo origen para obtener el audio comparten un dominio de fallo para ese audio.

## Descripción y comprobación de una cinta

- **Manifiesto de archivo** — Descripción estructurada de una edición, sus caras y el material que utiliza. Su codificación sigue abierta.
- **Recurso** — Contenido multimedia, como un archivo de audio o una imagen de portada. Varios archivos pueden representar una misma grabación.
- **Perfil** — Conjunto de restricciones para un caso de uso. Los perfiles experimentales `self-contained` e `illustrated` incluyen todas las grabaciones necesarias para la reproducción. El segundo incorpora también el diseño visual de la edición.
- **Caso de prueba de conformidad** — Prueba repetible con una entrada y un resultado esperado para una regla concreta.
