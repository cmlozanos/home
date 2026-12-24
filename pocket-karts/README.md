# Mini Karts 4.2.0 · Family V2

[Jugar](https://cmlozanos.github.io/home/pocket-karts/) · [Licencias](THIRD_PARTY.md) · [Pictogramas](READING_ASSETS.md)

Elige un vehículo, un circuito, la modalidad y las ayudas. Toca directamente uno de los ocho karts y uno de los doce circuitos. En pantallas compactas la cabecera de cada grupo indica el nombre elegido. Cada miniatura combina la carrocería o el trazado real con un elemento distintivo del escenario. Sigue las marcas amarillas: tu kart permanece centrado en la parte inferior, visto desde atrás. El minimapa sitúa al resto de pilotos.

## Rendimiento 4.2

En **Adultos → Calidad gráfica**, Automática inicia en Ligero si el navegador indica Galaxy Tab 4 SM-T530/531, Android 4/5 o hasta 1 GB; con hasta 2 GB o dos procesadores lógicos, en Equilibrado; en otro caso, en Ultra. Son pistas locales y opcionales, no una identificación fiable. El juego no transmite estos datos. Se puede fijar la calidad durante la sesión. Tras jugar se muestra la última muestra de carrera (perfil, motor, resolución interna y FPS); no se miden los menús.

Ligero, Equilibrado, Alto y Ultra usan respectivamente 60, 75, 90 y 100 % de cada dimensión CSS en carrera. Los controles y el texto HTML se mantienen a tamaño nativo. Las mallas y el decorado se preparan por circuito y perfil; se recortan sectores fuera de cámara. Sin WebGL se reutiliza el paisaje Canvas precalculado. Dos muestras consecutivas de menos de 27 FPS reducen un nivel; cuatro por encima de 50 lo suben. Cada muestra necesita al menos 2 s y 4 cuadros. Si Ligero sigue lento, se usa Canvas hasta la siguiente carrera o selección manual. Tras pausas no se recupera tiempo inactivo. El acumulador limita cada intervalo activo a 400 ms para acotar bloqueos extremos.

Desde `home`: `node_modules/.bin/playwright test tests/karts-performance.spec.cjs --project=tablet`. Compara detección simulada, panel adulto, reloj a 3–60 FPS y geometría de los doce circuitos; no mide una GPU Android real.

## Circuitos 4.1

Los doce trazados enlazan rectas y curvas progresivas mediante splines cúbicas cerradas, remuestreadas en 120 puntos por distancia. Calzada de 90 unidades (antes 78). La cámara anticipa las curvas en Aprendiz y Piloto sin girar el horizonte. Los límites de referencia son 65 % en Aprendiz, 85 % en Piloto y 100 % en Experto, antes de turbo, rebufo y bandas. El ritmo de los rivales depende del nivel y en Aprendiz aumenta con la pista.

Objetivos de primera vuelta con Fresa sin turbo: 45–60 s, 35–45 s y 25–35 s respectivamente. `make check` valida estos intervalos con gas continuo, volante asistido en Aprendiz y dirección proporcional en los otros niveles. No son límites de tiempo. Los récords anteriores se conservan en el dispositivo y no compiten con los de las nuevas pistas.

## Conducción

- Gira el aro con un dedo, desliza desde el centro o toca un lado para corregir. Suelta para centrar la entrada manual o pulsa ← → (A/D). Gas: ↑/W. Freno y marcha atrás: ↓/S. Turbo: espacio. Derrape: Mayús mientras giras. Escape pausa y continúa. Inicio vuelve al garaje; volver a jugar desde allí inicia una prueba o copa nueva.
- Aprendiz acelera automáticamente y ayuda a girar, frenar y derrapar. No hace falta mantener Gas. A los seis segundos sin tocar ningún mando aparece un aviso; a los ocho empieza a frenar. Gira o toca Gas para seguir. También cuentan Turbo y Derrape. Los golpes laterales son más suaves y la ayuda de dirección aumenta cerca del borde. Los primeros circuitos permiten más errores que los últimos. Piloto corrige parcialmente las salidas y permite desactivar la aceleración automática desde Adultos. Experto requiere conducción manual. En los tres niveles el rebufo aumenta la velocidad y recarga el turbo o reduce su consumo. Derrapar también recarga al soltar el turbo.
- Fresa es equilibrado, Limón rápido, Menta tiene más agarre, Tormenta acelera mejor, Volcán pierde menos velocidad fuera, Nebulosa ahorra turbo, Pantera gira más al derrapar y Cometa combina agarre y velocidad.
- Doce circuitos con paletas y decorados de día y noche. Menos agarre en Montaña nevada, salto en Espacio, mayor resistencia fuera del asfalto en Selva y tramo rápido en Fábrica. Cada vuelta exige doce controles ordenados hacia delante.

## Dirección y velocidad

El aro muestra la dirección aplicada, incluidas las correcciones de Aprendiz. En Experto se puede girar el volante parado sin que rote el kart. La dirección tiene recorrido progresivo, y al retroceder se invierte el giro. Mantén Freno hasta detenerte para pasar a marcha atrás. La salida del turbo conserva inercia. Los neumáticos traseros se animan según el avance longitudinal con signo; las luces indican frenado y el humo sigue el deslizamiento sin deformar el kart ni al piloto. Las estelas se desactivan con movimiento reducido. El motor varía con velocidad y carga solo si se activa el sonido en Adultos.

Modelo arcade de bicicleta con distancia entre ejes, límite de giro por adherencia y relajación lateral a paso fijo. No es un simulador de neumáticos calibrado con un kart real. El velocímetro representa la escala del juego. Los rivales siguen trazadas guiadas, no el modelo completo del jugador.

## Modalidades

Carrera rápida: dos vueltas con cinco adversarios locales que siguen trayectorias de ritmo, contacto lateral con el jugador y clasificación. Campeonato: cuatro carreras consecutivas desde el circuito elegido; 10/7/5/3/2/1 puntos. Repetir sustituye el resultado de esa ronda. La copa dura la sesión de juego. Contrarreloj conserva el mejor tiempo por pista y ayuda en el dispositivo. Conducción libre no tiene meta final. Derrapes mide el deslizamiento y Estrellas coloca doce objetos en la pista.

Letras, Palabras, Matemáticas y Memoria paran la simulación tres veces. La dificultad depende del nivel. Se puede repetir sin penalización. El reto familiar de entrada y cada diez minutos es independiente de estas paradas y de la pausa manual. El audio empieza apagado. No hay cuentas, telemetría ni compras.

## Arte, rendimiento y pruebas

Carretera y pilotos en Canvas 2D con perspectiva trasera, horizonte fijo y sin zoom por velocidad. En carrera se proyectan los bordes de los mismos 120 puntos físicos. Se suaviza el rumbo por el arco corto incluso con movimiento reducido; no hay balanceo de la pantalla. El salto solo eleva al kart. El minimapa permanece orientado al circuito. `art.js` dibuja los karts y fondos originales, `view.js` conserva una textura del escenario activo y los sprites. El perfil adapta el buffer de carrera sin cambiar el campo de visión. `core.js` avanza a 120 pasos por segundo. El kit Family V2 conserva su versión 2.0.0 y Playwrite ES. La caché del juego `pocket-karts-4.2.0` es independiente; completar la primera carga con red.

Desde `pocket-karts/`, `make check` comprueba sintaxis y modelo (96 combinaciones base y 288 competitivas, recuperación, atajos, turbo y recogida). Desde `home/`, con el entorno Playwright existente, `npx --no-install playwright test tests/mini-karts.spec.cjs tests/new-racing.spec.cjs tests/racing-finish.spec.cjs tests/v2/fit.spec.cjs --project=tablet -g pocket-karts`. `?test=1` expone una instantánea de lectura, no permite desbloqueo ni modificar la carrera. Emular no certifica Android físico.

## Referencias consultadas

[SuperTuxKart](https://supertuxkart.net/Discover): copas, carreras contra la máquina y contrarreloj. [Beach Buggy Racing 2](https://www.vectorunit.com/beach-buggy-racing-2): variedad temática y garaje en móvil. [Mario Kart 8 Deluxe](https://www.nintendo.com/us/store/products/mario-kart-8-deluxe-switch/): carreras arcade accesibles. No se han extraído pistas, personajes, código ni gráficos de esos juegos. El antecedente MIT del movimiento se acredita en THIRD_PARTY.md.


### Lectura del circuito y controles · 3.3

El [índice de circuitos de la saga](https://www.mariowiki.com/Course_(Mario_Kart_series)) reúne las entregas principales desde Super Mario Kart hasta World, circuitos recuperados, variantes de Tour, arenas, arcade y Live. [Nintendo](https://mariokart8.nintendo.com/booster-course-pass/) confirma las 48 pistas adicionales de 8 Deluxe. Revisión del inventario y de sus familias de diseño, no una partida ni una inspección visual de cada variante. Los recorridos por secciones de 7 y 8 y las variantes de Tour y World muestran por qué un paisaje por sí solo no basta para indicar el camino.

Aplicación original: la miniatura muestra el trazado y un hito del entorno. En carrera, flechas en el exterior de las curvas pronunciadas, asfalto por ambiente y pórtico de meta a cuadros. Desde 4.0.2 los dos postes se proyectan sobre los márgenes de la línea de meta con su propia profundidad. El pórtico se desvanece al pasar. En 3.3 no se cambiaron los 120 puntos de cada circuito, clasificación, récords ni ayudas: en las pruebas de trazados más cerrados había combinaciones que no llegaban a meta. No se copiaron mapas ni imágenes. Los cuatro pedales usan SVG locales con texto; la barra inferior de Turbo muestra su carga. El garaje reutiliza sus veinte miniaturas sin regenerarlas al seleccionar.


### Escenarios 4.0

La URL pública sigue la rama principal. Para probar en local, ejecutar `node tools/game-server.mjs` desde `home` y abrir `http://127.0.0.1:4177/pocket-karts/`. Probar Laguna y Volcán con WebGL y con WebGL deshabilitado. El segundo caso usa el paisaje Canvas previo. No hay descarga de modelos ni dependencias externas.

`scenery.js` genera la geometría original de cada mundo con semilla propia. Se sube un lote por circuito, no por fotograma. El cielo es un degradado CSS; el paisaje usa profundidad WebGL 1 y la cámara de `view.js`. El circuito y las acciones se superponen para mantener su lectura. La altura del decorado no crea pendientes, obstáculos ni atajos. Al perder el contexto se usa Canvas. `tests/mini-karts.spec.cjs` cubre ambas cámaras, cambio de escenarios, orientación y pérdida de contexto en Chromium con WebGL. Pendiente de evaluación en las tablets físicas.

### Traseras 4.0.1

`art.js` comparte los anclajes de escape y las ópticas con `view.js`. La luz sigue el frenado de cada piloto, también el asistido. El turbo usa una textura local por salida y su longitud responde a la velocidad. El encendido y apagado visual usan el reloj de simulación, no cambian la reserva ni el empuje. Con movimiento reducido se elimina la pulsación y se indica directamente el estado activo. Los rivales no reciben turbo adicional.
