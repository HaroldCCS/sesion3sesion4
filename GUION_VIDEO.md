# Guion del video de comprobación — EN INGLÉS
## Ingeniería Web II · Sesiones 3 y 4

**Integrantes y reparto:**

| Bloque | Persona | Tramo | Tema |
|---|---|---|---|
| 1 | **Harold** | 00:00 – 00:58 | Por qué hace falta CORS |
| 2 | **Miguel** | 00:58 – 01:58 | Evidencia de CORS y los tres estados |
| 3 | **Andrés** | 01:58 – 03:00 | Modelo ORM, consultas y cierre |

**Duración total:** 3:00 (la guía exige mínimo 1, máximo 3)
**Idioma:** inglés (requisito de la *Actividad de Comprobación del Trabajo Autónomo*)
**Formato:** grabación de pantalla con voz en off

---

## Cómo está repartido y por qué

Cada persona habla **una sola vez, de corrido**, en un único bloque continuo. Nadie vuelve a aparecer después de otro. Eso significa que cada quien puede grabar su parte por separado, en su propio computador y a su propio ritmo, y la edición se reduce a **pegar tres clips en orden**.

El corte no es arbitrario: coincide con las fronteras temáticas de la guía.

- **Harold** explica el *concepto* — qué es un origen y por qué el navegador bloquea.
- **Miguel** muestra la *evidencia* — el contraste `curl` / navegador y los tres estados en vivo.
- **Andrés** cubre la *Sesión 4* completa — el ORM, las consultas y el párrafo de cierre.

Cada bloque abre y cierra con una frase de enlace («*Miguel will show the evidence*», «*Andrés will cover the ORM*») para que los tres clips suenen como una sola exposición y no como tres videos pegados.

---

## Antes de grabar — lista de verificación

Prepare esto **antes** de pulsar grabar; improvisarlo en cámara consume el tiempo del que no dispone. Cada integrante necesita el entorno completo funcionando, porque cada uno graba su propia pantalla.

- [ ] Backend corriendo: `cd api-sesion3-4 && npm install && npm run seed && npm start`
- [ ] Frontend corriendo: `cd frontend-sesion3-4 && npm install && npm run dev`
- [ ] Zoom del editor al 150 % — el texto debe leerse en video comprimido
- [ ] Notificaciones del sistema silenciadas
- [ ] Ensayar el bloque propio una vez con cronómetro

**Acuerdos entre los tres, para que los clips peguen sin costuras:**

- [ ] Mismo tema del editor (claro u oscuro) y mismo tamaño de fuente
- [ ] Misma resolución de grabación (1920 × 1080 recomendado)
- [ ] Grabar en un lugar silencioso; el ruido de fondo es lo que más delata el corte entre clips
- [ ] Dejar 2 segundos de silencio al inicio y al final de cada clip — da margen para cortar limpio

---

# BLOQUE 1 · HAROLD — [00:00 – 00:58]
### *Why CORS is needed*

### [00:00 – 00:20] · Presentación
**En pantalla:** la aplicación en el navegador, ya cargada y mostrando datos.

> "Hello. We are Harold, Miguel and Andrés. This is our submission for Guide two of Web Engineering Two, sessions three and four. We built an Express backend with CORS and a Sequelize ORM, and a React frontend that consumes it. I will explain why CORS is needed."

### [00:20 – 00:38] · El origen y la same-origin policy
**En pantalla:** señale la barra de direcciones (`:5173`) y luego la terminal del backend (`:3000`).

> "Our frontend runs on port five one seven three; our backend on port three thousand. An origin is scheme, host and port together, so a different port means a different origin, and the browser's same-origin policy stops our JavaScript from reading the response."

### [00:38 – 00:50] · Por qué existe esa regla
**En pantalla:** puede quedarse en la aplicación; esto es narración conceptual.

> "That rule protects users. Without it, any malicious website could call your bank's API from your own browser, with your session cookies attached, and read the answer."

### [00:50 – 00:58] · La configuración y el enlace a Miguel
**En pantalla:** abra `api-sesion3-4/src/middlewares/cors.js` y señale la lista blanca.

> "CORS is how the server explicitly authorizes that request. We used an allowlist, not the wildcard, because the specification forbids combining a wildcard origin with credentials. Miguel will show the evidence."

**Cierre el clip aquí.** No añada despedida: el video continúa.

---

# BLOQUE 2 · MIGUEL — [00:58 – 01:58]
### *CORS evidence and the three states*

### [00:58 – 01:10] · El preflight
**En pantalla:** terminal. Ejecute y deje ver la respuesta completa:

```bash
curl -i -X OPTIONS http://localhost:3000/api/comentarios \
  -H "Origin: http://localhost:5173" \
  -H "Access-Control-Request-Method: GET"
```

> "Thanks, Harold. Here is the preflight request from an authorized origin. The server answers with Access-Control-Allow-Origin set to our frontend."

### [01:10 – 01:30] · El contraste — el momento clave del video
**En pantalla:** misma terminal. Ejecute:

```bash
curl http://localhost:3000/api/comentarios -H "Origin: http://evil.example.com"
```

> "Now the important contrast. With an unauthorized origin, curl still receives a response. The browser enforces the restriction, not the server. So CORS does not protect the API from a command-line tool — it protects the user from a third-party site abusing their session."

**Cambie al navegador con la consola abierta** (pestaña *Console*), mostrando el mensaje real de bloqueo:

> "From the browser, the same request is blocked, and this is the message Chrome shows."

*No apresure este tramo. Es el argumento que demuestra comprensión real de CORS, no memorización.*

### [01:30 – 01:50] · Los tres estados
**En pantalla:** la aplicación. Recargue para que se vea el spinner, y luego los datos:

> "On the frontend we handle three states explicitly. This is loading. This is data."

**Detenga el backend con `Ctrl+C`** y recargue la página:

> "And if I stop the backend, this is the error state. The message names both possible causes — a stopped server or a CORS rejection — because from JavaScript those two look identical."

### [01:50 – 01:58] · El cleanup y el enlace a Andrés
**En pantalla:** abra `frontend-sesion3-4/src/hooks/useApiResource.js` y señale la línea `return () => controlador.abort();`.

> "The effect's cleanup aborts the in-flight request, which prevents a stale response from overwriting a newer one. Andrés will cover the ORM."

**Reinicie el backend** antes de cerrar el clip, para que Andrés grabe con todo funcionando.

---

# BLOQUE 3 · ANDRÉS — [01:58 – 03:00]
### *The ORM model, filtered queries, and closing*

### [01:58 – 02:10] · El modelo uno-a-muchos
**En pantalla:** `api-sesion3-4/src/models/index.js`, con las dos asociaciones a la vista.

> "Thanks, Miguel. Our data model is a one-to-many relationship: one user has many comments, and the foreign key lives on the many side, declared through the association."

### [02:10 – 02:22] · Las dos consultas con filtros y ordenamiento
**En pantalla:** terminal. Ejecute `npm run consultas` y deje ver la salida completa.

> "Here are our two queries. The first filters published comments rated four or higher, sorts by rating and date, and includes each author. This is the SQL Sequelize generates. The second counts each active user's comments with a correlated subquery."

### [02:22 – 03:00] · El párrafo de 100 palabras y cierre
**En pantalla:** la tabla comparativa ORM vs. SQL del informe (§6), o la salida de las consultas.

Este es el **párrafo de 100 palabras exigido por la guía**. Léalo íntegro, sin resumirlo:

> "I would prefer raw SQL whenever the abstraction costs more than it saves. Analytical reports using window functions or recursive CTEs read clearly in SQL but become unreadable through an ORM API. Bulk updates are another case: loading a million rows into memory to save them individually is impossible, while one statement solves it. I also drop to SQL when profiling shows a generated query ignoring an index, because tuning requires controlling the exact statement. Finally, engine-specific features like PostgreSQL full-text search have no portable equivalent. The sensible pattern is an ORM for routine writes and SQL where control matters."

> "Thank you for watching."

---

## Reparto en cifras

| Bloque | Persona | Duración | Palabras habladas |
|---|---|---|---|
| 1 | Harold | 58 s | 148 |
| 2 | Miguel | 60 s | 148 |
| 3 | Andrés | 62 s | 171 · de las cuales 100 son el párrafo obligatorio |

El bloque de Andrés lleva unas pocas palabras más porque el párrafo de 100 palabras es de extensión fija e indivisible: no se puede repartir entre dos personas sin incumplir el requisito. A cambio, su parte técnica es la más apoyada en pantalla —el SQL generado se lee solo—, así que el esfuerzo real de exposición queda parejo.

**Si el video se sale de los 3 minutos**, recorte en este orden:

1. La frase «*That rule protects users… read the answer*» del bloque 1 (12 s). Es la más prescindible: ilustra, no demuestra.
2. La segunda consulta del bloque 3 (5 s). Con una consulta con filtros y ordenamiento ya se cumple el criterio, aunque mostrar las dos es preferible.

**Nunca recorte** el contraste `curl` / navegador del bloque 2 ni el párrafo de 100 palabras del bloque 3: el primero es lo que distingue comprensión de memorización, y el segundo es un requisito explícito de la guía.

---

## Cómo se cubre cada criterio de evaluación

| Requisito de la guía | Bloque | Responsable |
|---|---|---|
| *A summary of why CORS is needed between frontend and backend* | 1 y 2 | Harold (concepto) · Miguel (evidencia) |
| *A demonstration of the ORM model with filtered queries, with evidence of execution* | 3 | Andrés |
| *A 100-word paragraph in English* | 3 | Andrés |
| Duración entre 1 y 3 minutos | — | 3:00 exactos |
| Idioma inglés | Todo | Los tres |

---

## Recomendaciones de grabación

**Herramientas.** En macOS, `Cmd + Shift + 5` graba pantalla con audio del micrófono sin instalar nada. OBS Studio da más control si quieren mostrar cámara y pantalla a la vez.

**Sobre el ritmo.** Hablen un poco más despacio de lo que les resulte natural. En una lengua extranjera la tendencia es acelerar, y el evaluador necesita seguir tanto la voz como lo que ocurre en pantalla.

**Sobre los errores.** No reinicien la grabación por un tropiezo menor. Una pausa breve y la frase repetida se editan después, o simplemente se dejan: la guía evalúa el contenido técnico, no la dicción.

**Sobre las frases de enlace.** «*Miguel will show the evidence*» y «*Andrés will cover the ORM*» son lo que convierte tres clips en una exposición. Si alguien cambia de bloque, hay que ajustar también el nombre mencionado en el bloque anterior.

**Sobre lo que se muestra.** Cada afirmación del guion tiene su evidencia en pantalla. Eviten hablar sobre código que no se está viendo: el criterio de evaluación pide explícitamente *evidence of execution*.
