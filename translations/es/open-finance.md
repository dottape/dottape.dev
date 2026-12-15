# Open Finance · Gastos y previsiones

**DotTape propone cubrir las comisiones de acuñación de las primeras 100.000 copias certificadas de cintas.** A un coste de entre 0,001 € y 0,003 € por copia, el total sería de **100 € a 300 €**. Artistas y oyentes pagarían 0 € por la acuñación patrocinada. Los artistas siguen fijando el precio de su música.

**14 de diciembre de 2026 · Previsión inicial.** En esa fecha, el límite de gasto propuesto de 500 € seguía pendiente de aprobación. Las cifras anteriores corresponden a la previsión. El informe siguiente muestra los gastos reales.

**Las ventas son independientes de los gastos del proyecto.** El nodo de DotTape es gratuito. Si quien publica elige un nodo de venta de pago, [una sola comisión cubre las partes acordadas con las réplicas](/rfc/0002/). Estas partes no reducen el presupuesto de acuñación. El informe excluye las ventas individuales, la identidad de los compradores y los pagos privados entre operadores.

## Copias patrocinadas y comisiones pagadas

<!-- finance-summary -->

El informe automático indica hasta qué fecha están completos los datos y cuántas copias se han emitido de las 100.000 previstas. Las cifras siguen sin estar disponibles hasta que se configure la fuente correspondiente. El saldo del presupuesto solo se muestra tras su aprobación expresa.

En Base Mainnet, el informe cuenta cada token ERC-721 patrocinado una sola vez tras la confirmación definitiva. Por cada transacción de acuñación enviada directamente por el patrocinador y completada con éxito, se contabiliza una sola vez la comisión real en ETH, aunque se creen varias copias. El equivalente en euros se estima a partir del precio de cierre ETH/EUR de Coinbase Exchange del minuto UTC en que se produjo la acuñación.

Los gastos de Cloudflare pagados y atribuibles a DotTape se muestran por separado en sus monedas originales. Los costes compartidos o sin verificar quedan pendientes de revisión. Publicamos cifras agregadas y mantenemos en privado las facturas y las direcciones de las carteras.

## Registro histórico de gastos · 14 de diciembre de 2026

<!-- expense-ledger -->

[Descargar el registro histórico en CSV](https://dottape.dev/open-finance.csv)

Este registro elaborado a mano distingue los pagos documentados de las partidas pendientes de verificación. Una raya indica que falta un dato o que no procede. Cuando se dispone de ellos, indicamos la fecha de pago, la categoría, el importe en euros y una referencia al justificante. Los recibos y los datos personales se mantienen en privado. Para evitar duplicidades, mantén este registro separado de los totales automáticos.

## ¿Qué cuenta como una cinta?

Cada copia numerada de una edición se cuenta una sola vez, cuando alguien la solicita y se confirma la acuñación. Una tirada de 10.000 copias con 350 solicitudes ocuparía 350 plazas y tendría un coste estimado de entre 0,35 € y 1,05 €. Las copias que nadie solicita no generan comisiones de acuñación.

Una C30, una C60 y una C90 requieren un certificado cada una. El audio y el libreto se mantienen fuera de la cadena de bloques. Si una copia incluye las dos versiones, [FLAC y Opus](/rfc/0005/), descargar ambas sigue contando como una sola copia. Ni la reproducción ni el inicio de sesión con una cartera requieren acuñación.

## Comisiones de red estimadas

Multiplica el número de copias confirmadas por la comisión de cada acuñación. Estos escenarios suponen una transacción por copia en Base Mainnet.

| Copias | 0,001 € por copia | 0,002 € por copia | 0,003 € por copia |
| ---: | ---: | ---: | ---: |
| 1.000 | 1 € | 2 € | 3 € |
| 10.000 | 10 € | 20 € | 30 € |
| 50.000 | 50 € | 100 € | 150 € |
| 100.000 | 100 € | 200 € | 300 € |

A 0,005 € por copia, las 100.000 copias agotarían los 500 € previstos. A 0,006 €, la misma tirada costaría 600 €. Proponemos suspender la emisión patrocinada antes de que la siguiente acuñación supere el límite y publicar después una estimación revisada. El objetivo está sujeto a ese límite.

## Cómo estimamos la comisión

El 14 de diciembre de 2026, [una acuñación de un token ERC-721 realizada por un tercero en Base](https://basescan.org/tx/0x8d14c2095aa7dc10a60b3a314fe2b71b474f69d52ce993adbe84c6856855eebb) consumió 157.698 unidades de gas a 0,006 gwei por unidad, más 4.008.244.855 wei por los datos en Ethereum. El total fue de 0,000000950196244855 ETH. Al [tipo de cambio ETH/EUR de Coinbase](https://api.exchange.coinbase.com/products/ETH-EUR/ticker) que registramos a las 22:00 UTC (1.325,08 € por ETH), equivalía a unos 0,00126 €. El enlace muestra la cotización más reciente.

Una sola transacción sirve como referencia. El intervalo anterior es una hipótesis de planificación. El 14 de diciembre de 2026, DotTape aún no había desplegado ningún contrato de acuñación. Antes de comprometer fondos, hay que medir el coste del contrato real y comprobar las [comisiones de red](https://docs.base.org/specifications/transactions/network-fees) y el tipo de cambio. [Base Sepolia es la red de pruebas](/adr/0003/). Cuando se elaboró la estimación, la elección de la red de producción seguía abierta.

## Qué queda fuera de la estimación

El despliegue, el registro de la edición, las transacciones fallidas, las tarifas del servicio de patrocinio, las transferencias posteriores, el almacenamiento y la entrega de archivos y las regalías son costes aparte. El patrocinio no otorga a DotTape ningún derecho sobre las grabaciones. El [certificado](/rfc/0004/) identifica una copia. Los [permisos](/rfc/0006/) regulan su uso.

## DotTape Network

La [prueba de DotTracks](/rfc/0015/) prevé publicar cifras agregadas de horas de almacenamiento verificadas, bytes útiles entregados, puntos obtenidos, retenciones y anulaciones. Las [reglas de revisión](/rfc/0018/) protegen los datos personales. Los DTK carecen de valor monetario. La simulación mantiene intactos el número de copias patrocinadas y el presupuesto de acuñación. Registrar los gastos operativos documentados por separado en su moneda original.
