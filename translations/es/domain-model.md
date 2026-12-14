# Modelo de dominio

Este modelo conceptual explica qué entidades tienen identidad propia. Deja abiertos los identificadores, la serialización y el empaquetado.

## Seguir una grabación

Imagina una canción llamada *Low Water*. Quien la compuso creó una **obra**. La toma de estudio de la banda y una actuación en directo captada en el muelle son dos **grabaciones**. La banda incluye la toma de estudio en un **lanzamiento** llamado *Harbour Lights*.

## Dos formas de crear una cinta

**El álbum del artista.** La banda compone *Harbour Lights* como álbum conceptual. En su **edición en cinta**, *Low Water* cierra la cara A desde la perspectiva de alguien que se marcha de la ciudad. La cara B empieza en el muelle con quien se quedó. El cambio de cara forma parte de la composición.

**La mixtape de quien selecciona.** Con permiso, alguien abre la cara B de otra cinta con la toma en directo de *Low Water* y la cierra con la de estudio. Ahora el oyente escucha cómo pasó la canción de una actuación en directo a un arreglo de estudio. La toma de estudio cumple otra función en una edición distinta. Siguen importando los créditos originales y el historial de publicación.

```mermaid
%% Fig. 04 · Low Water · Una obra, dos grabaciones
%% La toma de estudio cierra la cara A del álbum y la B de la mixtape. La toma en directo abre la B de la mixtape.
flowchart TD
  focus["Low Water · obra"] --> studio["Toma de estudio"]
  focus --> live["Toma en directo"]
  studio --> album["Álbum · cierra A"]
  studio --> outro["Mixtape · cierra B"]
  live --> intro["Mixtape · abre B"]
```

| Relación | Qué conserva |
| --- | --- |
| Un lanzamiento presenta grabaciones | El contexto de publicación original de la selección |
| Una edición organiza la cara A y la cara B | La pausa prevista y el límite independiente de cada cara |
| Una cara ordena entradas | Cada aparición, incluidas las pistas repetidas y las pausas deliberadas |
| Una entrada puede usar una grabación | La diferencia entre un sonido y su lugar en la secuencia |
| Un recurso puede representar una grabación | La diferencia entre una interpretación y un archivo concreto |
| Una edición puede incluir un diseño | Las imágenes elegidas por el creador para cada superficie y el orden de lectura del libreto |
| Una copia pertenece a una edición | La secuencia compartida por los ejemplares individuales |

Una pista puede aparecer dos veces sin crear una grabación nueva. Un silencio previsto puede tener duración sin identificar ninguna grabación. La falta de audio es un problema distinto.

La edición fija la duración del casete y el orden de cada cara. El dispositivo guarda la posición de escucha asociada a la huella de la edición, fuera del archivo firmado. Dos personas pueden detenerse en puntos diferentes sin crear dos ediciones.

## Leer la edición

En una edición ilustrada, el creador asigna imágenes a la portada, el lomo, la contraportada y las etiquetas. Cada imagen tiene una descripción. Se puede reutilizar una imagen en dos superficies y acreditar una sola vez a quien la ilustró.

El libreto ordena sus páginas con independencia de la reproducción. Una página de letras puede apuntar a la pista que cierra la cara A, aunque la misma grabación aparezca en otro lugar. Una página de agradecimientos puede corresponder a toda la edición. Leerlas no consume tiempo de la cara.

El diseño acompaña a cada copia de la edición. Una dedicatoria privada para un oyente queda fuera del diseño compartido.

## Seguir una revisión

Quien preparó la mixtape la publica y regala copias a dos amigos. Después sustituye la última pista. Ese cambio crea una nueva edición de la mixtape. Las dos primeras copias siguen remitiendo al final original. El álbum de la banda no cambia.

La **versión del formato** identifica las reglas usadas para describir la cinta. La **edición** identifica el resultado creativo. Ambos finales podrían usar la misma versión del formato.

## ¿Quién la creó, quién la tiene y quién puede reproducirla?

Imagina que dos artistas firman la misma edición de *Harbour Lights*. Uno compuso la música y el otro escribió la letra. El editor emite un token no fungible (NFT) para la copia 17. Un oyente posee esa copia. El titular de los derechos también permite a un invitado escuchar el álbum en privado por internet durante un día.

| Pregunta | Pruebas para la copia 17 | Efecto de transferirla |
| --- | --- | --- |
| ¿Quién hizo la música? | Contribución verificada y firma de cada autor sobre la edición | Los créditos y las firmas permanecen en esa edición |
| ¿Quién tiene la copia certificada? | Titular registrado del NFT vinculado y prueba de control de la cuenta | El titular reconocido cambia al confirmarse la transferencia |
| ¿Quién puede reproducirla y cómo? | Autorización válida para el oyente, material, modo y condiciones | Hay que comprobarla de nuevo. Un permiso ligado al titular anterior puede caducar |

Dos nodos de almacenamiento pueden servir la misma edición sin convertirse en autores ni adquirir la copia 17. Copiar un archivo no crea otra copia certificada. Transferir un token por sí solo no borra los archivos locales del titular anterior.

## Separar la información personal

Uno de los amigos recibe una dedicatoria privada. Una propuesta asociaría el mensaje a esa copia y lo excluiría de la edición compartida. El objetivo de privacidad está decidido. Siguen abiertos el almacenamiento del mensaje, la restricción del acceso y el tratamiento del reenvío de una copia.

Una copia puede indicar qué programa recibió alguien. La posesión por sí sola no indica si tiene permiso para distribuir las grabaciones, el diseño gráfico o el mensaje.
