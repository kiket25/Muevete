(function () {
  "use strict";

  // Datos de la app: ejercicios, rutinas y textos. Todo editable aquí.
  // kg: true = se apunta peso. unit: "reps" | "seg" | "min".
  // min/max = rango objetivo. inc = cuánto subir/bajar (kg). perSide = por lado.

  var exercises = [
    // ---------------- PIERNAS ----------------
    {
      id: "goblet-squat", name: "Sentadilla goblet", group: "piernas",
      equip: "Mancuerna o kettlebell", muscles: "Cuádriceps, glúteos y abdomen",
      kg: true, unit: "reps", min: 10, max: 12, inc: 2,
      start: "Empieza con una mancuerna de 6–10 kg.",
      steps: [
        "Sujeta una mancuerna en vertical pegada al pecho, con los codos apuntando al suelo.",
        "Pies a la anchura de los hombros y puntas un poco hacia fuera.",
        "Baja como si te sentaras en una silla: cadera atrás y rodillas en la misma dirección que los pies.",
        "Baja hasta donde puedas mantener la espalda recta (lo ideal: muslos paralelos al suelo).",
        "Empuja el suelo con todo el pie y sube soltando el aire."
      ],
      mistakes: ["Rodillas que se meten hacia dentro.", "Levantar los talones.", "Redondear la espalda al bajar."],
      tip: "Mira al frente y piensa en «abrir el suelo» con los pies.",
      alts: ["bw-squat", "leg-press"]
    },
    {
      id: "bw-squat", name: "Sentadilla a una silla", group: "piernas",
      equip: "Sin material (una silla o banco)", muscles: "Cuádriceps y glúteos",
      kg: false, unit: "reps", min: 12, max: 15, inc: 0,
      start: "Solo tu peso. Si es fácil, pasa a la sentadilla goblet.",
      steps: [
        "Colócate delante de un banco o silla, pies a la anchura de los hombros.",
        "Lleva la cadera atrás y baja despacio hasta rozar el asiento.",
        "Sin dejarte caer, empuja con los talones y sube."
      ],
      mistakes: ["Dejarse caer en el asiento.", "Rodillas hacia dentro."],
      tip: "Estira los brazos al frente para equilibrarte.",
      alts: ["goblet-squat", "leg-press"]
    },
    {
      id: "leg-press", name: "Prensa de piernas", group: "piernas",
      equip: "Máquina de prensa", muscles: "Cuádriceps, glúteos e isquios",
      kg: true, unit: "reps", min: 10, max: 15, inc: 5,
      start: "Empieza con 20–40 kg (o solo la máquina si eres nuevo).",
      steps: [
        "Siéntate con la espalda y la cadera bien apoyadas en el respaldo.",
        "Pon los pies en el centro de la plataforma, a la anchura de los hombros.",
        "Quita los seguros y baja controlando hasta que las rodillas formen unos 90°.",
        "Empuja con todo el pie sin bloquear del todo las rodillas arriba."
      ],
      mistakes: ["Despegar la cadera del asiento por bajar demasiado.", "Bloquear las rodillas arriba.", "Empujar solo con las puntas."],
      tip: "Baja en 2–3 segundos y sube con decisión.",
      alts: ["goblet-squat", "bw-squat"]
    },
    {
      id: "rdl", name: "Peso muerto rumano", group: "piernas",
      equip: "Dos mancuernas", muscles: "Parte de atrás del muslo, glúteos y espalda baja",
      kg: true, unit: "reps", min: 10, max: 12, inc: 2,
      start: "Dos mancuernas de 6–12 kg cada una.",
      steps: [
        "De pie, con las mancuernas delante de los muslos y las rodillas un poco flexionadas.",
        "Lleva la cadera hacia atrás (como si cerraras una puerta con el culo); las mancuernas bajan rozando las piernas.",
        "Baja hasta notar estiramiento detrás de los muslos, normalmente a media espinilla, con la espalda recta.",
        "Sube empujando la cadera hacia delante y apretando los glúteos."
      ],
      mistakes: ["Redondear la espalda.", "Doblar mucho las rodillas (se convierte en sentadilla).", "Separar las mancuernas del cuerpo."],
      tip: "No se trata de bajar mucho, sino de mantener la espalda recta.",
      alts: ["glute-bridge", "leg-curl", "hip-thrust"]
    },
    {
      id: "lunge", name: "Zancada hacia atrás", group: "piernas",
      equip: "Mancuernas (opcional)", muscles: "Cuádriceps, glúteos y equilibrio",
      kg: true, unit: "reps", min: 8, max: 10, inc: 2, perSide: true,
      start: "Empieza sin peso (pon 0) o con 4–6 kg por mano.",
      steps: [
        "De pie, con una mancuerna en cada mano y los brazos relajados.",
        "Da un paso largo hacia atrás y baja la rodilla de atrás hacia el suelo sin tocarlo.",
        "El peso va sobre el talón de la pierna de delante.",
        "Empuja con la pierna de delante para volver arriba. Haz todas las de un lado y cambia."
      ],
      mistakes: ["Paso demasiado corto.", "Rodilla de delante hacia dentro.", "Inclinar mucho el tronco."],
      tip: "Si pierdes el equilibrio, apóyate con una mano en una pared o máquina.",
      alts: ["step-up", "bw-squat"]
    },
    {
      id: "step-up", name: "Subida al banco", group: "piernas",
      equip: "Banco o cajón (mancuernas opcional)", muscles: "Cuádriceps, glúteos y equilibrio",
      kg: true, unit: "reps", min: 8, max: 10, inc: 2, perSide: true,
      start: "Empieza sin peso (pon 0) y con un banco a la altura de la rodilla o más bajo.",
      steps: [
        "Pon un pie entero sobre el banco.",
        "Empuja con esa pierna para subir (sin impulsarte con la de abajo).",
        "Baja despacio y repite con la misma pierna. Luego cambia."
      ],
      mistakes: ["Impulsarse con la pierna de abajo.", "Rodilla hacia dentro al subir."],
      tip: "Cuanto más bajo el banco, más fácil.",
      alts: ["lunge", "bw-squat"]
    },
    {
      id: "hip-thrust", name: "Hip thrust (empuje de cadera)", group: "piernas",
      equip: "Barra con almohadilla y banco, o máquina", muscles: "Glúteos e isquios",
      kg: true, unit: "reps", min: 10, max: 12, inc: 5,
      start: "Barra sola (20 kg) con almohadilla, o 10–20 kg en máquina.",
      steps: [
        "Apoya la parte alta de la espalda en un banco y coloca la barra sobre la cadera con una almohadilla.",
        "Pies apoyados a la anchura de la cadera; arriba las rodillas deben quedar a unos 90°.",
        "Empuja con los talones y sube la cadera hasta que tronco y muslos queden en línea.",
        "Aprieta los glúteos un segundo arriba y baja controlando."
      ],
      mistakes: ["Arquear la zona lumbar arriba.", "Pies muy lejos o muy cerca.", "Echar la cabeza atrás: mira al frente."],
      tip: "Si la barra te molesta, empieza con el puente de glúteo en el suelo.",
      alts: ["glute-bridge", "rdl"]
    },
    {
      id: "glute-bridge", name: "Puente de glúteo", group: "piernas",
      equip: "Esterilla", muscles: "Glúteos e isquios",
      kg: false, unit: "reps", min: 12, max: 15, inc: 0,
      start: "Solo tu peso. Para hacerlo más duro, pon una mancuerna sobre la cadera.",
      steps: [
        "Túmbate boca arriba con las rodillas dobladas y los pies apoyados.",
        "Empuja con los talones y sube la cadera hasta formar una línea recta de rodillas a hombros.",
        "Aprieta glúteos 1 segundo y baja despacio."
      ],
      mistakes: ["Arquear la espalda en vez de subir con el glúteo.", "Apoyar solo las puntas."],
      tip: "Piensa en subir la cadera, no en levantar la barriga.",
      alts: ["hip-thrust", "rdl"]
    },
    {
      id: "leg-curl", name: "Curl femoral en máquina", group: "piernas",
      equip: "Máquina de curl femoral", muscles: "Parte de atrás del muslo",
      kg: true, unit: "reps", min: 10, max: 12, inc: 5,
      start: "Empieza con 15–25 kg.",
      steps: [
        "Ajusta la máquina para que el rodillo quede justo encima de los talones.",
        "Dobla las rodillas llevando los talones hacia los glúteos.",
        "Vuelve despacio sin dejar caer el peso."
      ],
      mistakes: ["Levantar la cadera del asiento.", "Soltar el peso de golpe."],
      tip: "Controla la bajada: ahí está la mitad del trabajo.",
      alts: ["rdl", "glute-bridge"]
    },

    // ---------------- EMPUJE ----------------
    {
      id: "db-bench", name: "Press de banca con mancuernas", group: "empuje",
      equip: "Banco y dos mancuernas", muscles: "Pecho, hombros y tríceps",
      kg: true, unit: "reps", min: 10, max: 12, inc: 2,
      start: "Dos mancuernas de 6–12 kg.",
      steps: [
        "Túmbate en el banco con los pies firmes en el suelo y las mancuernas a la altura del pecho.",
        "Codos a unos 45° del cuerpo (no abiertos en cruz).",
        "Empuja hacia arriba hasta casi estirar los brazos.",
        "Baja en 2–3 segundos hasta que los codos queden un poco por debajo del banco."
      ],
      mistakes: ["Codos totalmente abiertos (molesta el hombro).", "Bajar sin control o rebotar.", "Levantar la cadera del banco."],
      tip: "Junta un poco los omóplatos, como si sujetaras un lápiz entre ellos.",
      alts: ["chest-press", "pushup", "incline-pushup"]
    },
    {
      id: "chest-press", name: "Press de pecho en máquina", group: "empuje",
      equip: "Máquina de press de pecho", muscles: "Pecho, hombros y tríceps",
      kg: true, unit: "reps", min: 10, max: 12, inc: 5,
      start: "Empieza con 15–30 kg.",
      steps: [
        "Ajusta el asiento para que las asas queden a la altura del pecho.",
        "Espalda apoyada y pies en el suelo.",
        "Empuja hasta casi estirar los brazos y vuelve despacio."
      ],
      mistakes: ["Asiento demasiado alto o bajo.", "Despegar la espalda del respaldo."],
      tip: "Es una opción muy segura si vas solo y sin ayuda.",
      alts: ["db-bench", "pushup"]
    },
    {
      id: "pushup", name: "Flexiones", group: "empuje",
      equip: "Sin material", muscles: "Pecho, hombros, tríceps y abdomen",
      kg: false, unit: "reps", min: 8, max: 15, inc: 0,
      start: "Si no llegas a 8, haz flexiones inclinadas con las manos en un banco.",
      steps: [
        "Manos algo más abiertas que los hombros, cuerpo recto de cabeza a talones.",
        "Aprieta abdomen y glúteos.",
        "Baja el pecho hacia el suelo con los codos a unos 45°.",
        "Empuja el suelo para subir."
      ],
      mistakes: ["Cadera caída (espalda en «U»).", "Codos completamente abiertos.", "Bajar solo la cabeza."],
      tip: "Mejor 8 bien hechas que 15 a medias.",
      alts: ["incline-pushup", "db-bench", "chest-press"]
    },
    {
      id: "incline-pushup", name: "Flexiones inclinadas", group: "empuje",
      equip: "Banco, barra o pared", muscles: "Pecho, hombros y tríceps",
      kg: false, unit: "reps", min: 10, max: 15, inc: 0,
      start: "Cuanto más alto apoyes las manos, más fácil.",
      steps: [
        "Apoya las manos en un banco o barra, cuerpo recto.",
        "Baja el pecho hacia el apoyo con los codos a 45°.",
        "Empuja para volver."
      ],
      mistakes: ["Cadera caída.", "Mirar hacia arriba."],
      tip: "Cuando hagas 15 fácil, baja la altura del apoyo.",
      alts: ["pushup", "chest-press"]
    },
    {
      id: "db-shoulder", name: "Press de hombros sentado", group: "empuje",
      equip: "Banco con respaldo y mancuernas", muscles: "Hombros y tríceps",
      kg: true, unit: "reps", min: 10, max: 12, inc: 2,
      start: "Dos mancuernas de 4–8 kg.",
      steps: [
        "Siéntate con la espalda apoyada y las mancuernas a la altura de las orejas.",
        "Empuja hacia arriba hasta casi juntar las mancuernas sobre la cabeza.",
        "Baja despacio hasta la altura de las orejas."
      ],
      mistakes: ["Arquear mucho la espalda.", "Bajar las mancuernas demasiado rápido."],
      tip: "Abdomen apretado y espalda pegada al respaldo.",
      alts: ["incline-pushup", "chest-press"]
    },
    {
      id: "triceps-pushdown", name: "Extensión de tríceps en polea", group: "empuje",
      equip: "Polea con cuerda o barra", muscles: "Tríceps",
      kg: true, unit: "reps", min: 12, max: 15, inc: 2.5,
      start: "Empieza con 10–15 kg.",
      steps: [
        "De pie frente a la polea, codos pegados a los costados.",
        "Estira los brazos hacia abajo moviendo solo los antebrazos.",
        "Vuelve despacio hasta que los antebrazos queden paralelos al suelo."
      ],
      mistakes: ["Mover los codos adelante y atrás.", "Echar el cuerpo encima para empujar."],
      tip: "Imagina que los codos están atornillados a tu cintura.",
      alts: ["pushup"]
    },

    // ---------------- TIRÓN ----------------
    {
      id: "lat-pulldown", name: "Jalón al pecho", group: "tiron",
      equip: "Máquina de jalón (polea alta)", muscles: "Espalda (dorsales) y bíceps",
      kg: true, unit: "reps", min: 10, max: 12, inc: 5,
      start: "Empieza con 20–35 kg.",
      steps: [
        "Ajusta el rodillo para que sujete bien los muslos.",
        "Agarra la barra algo más abierta que los hombros.",
        "Saca un poco el pecho e inclínate ligeramente hacia atrás.",
        "Tira de la barra hacia la parte alta del pecho llevando los codos abajo y atrás.",
        "Sube controlando hasta estirar los brazos."
      ],
      mistakes: ["Tirar por detrás de la nuca.", "Balancearse para mover más peso.", "Subir los hombros hacia las orejas."],
      tip: "Piensa en meter los codos en los bolsillos de atrás.",
      alts: ["cable-row", "db-row"]
    },
    {
      id: "db-row", name: "Remo con mancuerna", group: "tiron",
      equip: "Banco y una mancuerna", muscles: "Espalda y bíceps",
      kg: true, unit: "reps", min: 10, max: 12, inc: 2, perSide: true,
      start: "Una mancuerna de 8–14 kg.",
      steps: [
        "Apoya rodilla y mano del mismo lado en un banco, espalda recta y paralela al suelo.",
        "Con la otra mano sujeta la mancuerna con el brazo estirado.",
        "Tira llevando el codo hacia la cadera (no hacia arriba).",
        "Baja despacio hasta estirar el brazo."
      ],
      mistakes: ["Girar el tronco para subir.", "Tirar solo con el bíceps.", "Redondear la espalda."],
      tip: "Imagina que arrancas un cortacésped, pero despacio.",
      alts: ["cable-row", "lat-pulldown"]
    },
    {
      id: "cable-row", name: "Remo sentado en polea", group: "tiron",
      equip: "Polea baja o máquina de remo", muscles: "Espalda media y bíceps",
      kg: true, unit: "reps", min: 10, max: 12, inc: 5,
      start: "Empieza con 20–30 kg.",
      steps: [
        "Siéntate con las rodillas un poco flexionadas y la espalda recta.",
        "Tira del agarre hacia el ombligo juntando los omóplatos.",
        "Vuelve estirando los brazos sin encorvarte."
      ],
      mistakes: ["Balancear el tronco adelante y atrás.", "Encoger los hombros."],
      tip: "Pecho fuera al tirar, como si quisieras enseñar la camiseta.",
      alts: ["db-row", "lat-pulldown"]
    },
    {
      id: "face-pull", name: "Face pull con cuerda", group: "tiron",
      equip: "Polea alta con cuerda", muscles: "Parte de atrás del hombro y postura",
      kg: true, unit: "reps", min: 12, max: 15, inc: 2.5,
      start: "Empieza con 10–20 kg. Aquí manda la técnica, no el peso.",
      steps: [
        "Pon la polea a la altura de la cara y agarra la cuerda con las palmas hacia dentro.",
        "Tira hacia la cara separando las manos a los lados de las orejas.",
        "Codos altos; aguanta 1 segundo y vuelve despacio."
      ],
      mistakes: ["Usar demasiado peso y echar el cuerpo atrás.", "Bajar los codos."],
      tip: "Ideal si pasas muchas horas sentado: mejora la postura.",
      alts: ["cable-row"]
    },
    {
      id: "db-curl", name: "Curl de bíceps", group: "tiron",
      equip: "Dos mancuernas", muscles: "Bíceps",
      kg: true, unit: "reps", min: 10, max: 12, inc: 2,
      start: "Dos mancuernas de 4–8 kg.",
      steps: [
        "De pie, brazos estirados y palmas mirando al frente.",
        "Dobla los codos subiendo las mancuernas sin mover los codos de sitio.",
        "Baja despacio hasta estirar."
      ],
      mistakes: ["Balancear el cuerpo.", "Adelantar los codos."],
      tip: "Baja más lento de lo que subes.",
      alts: ["cable-row"]
    },

    // ---------------- CORE ----------------
    {
      id: "plank", name: "Plancha", group: "core",
      equip: "Esterilla", muscles: "Abdomen y zona media",
      kg: false, unit: "seg", min: 30, max: 45, inc: 0,
      start: "Si no aguantas 30 s, apoya las rodillas.",
      steps: [
        "Apoya antebrazos y puntas de los pies, codos bajo los hombros.",
        "Cuerpo recto de cabeza a talones.",
        "Aprieta abdomen y glúteos y respira con normalidad."
      ],
      mistakes: ["Cadera caída o demasiado alta.", "Aguantar la respiración."],
      tip: "Mejor 30 s perfectos que 60 s mal hechos.",
      alts: ["dead-bug"]
    },
    {
      id: "dead-bug", name: "Dead bug (bicho muerto)", group: "core",
      equip: "Esterilla", muscles: "Abdomen profundo y coordinación",
      kg: false, unit: "reps", min: 8, max: 10, inc: 0, perSide: true,
      start: "Solo tu peso. Muy bueno para cuidar la espalda.",
      steps: [
        "Túmbate boca arriba, brazos hacia el techo y rodillas dobladas a 90° en el aire.",
        "Pega la zona lumbar al suelo.",
        "Estira a la vez el brazo derecho hacia atrás y la pierna izquierda hacia delante, sin despegar la espalda.",
        "Vuelve y cambia de lado."
      ],
      mistakes: ["Despegar la zona lumbar del suelo.", "Hacerlo rápido."],
      tip: "Suelta el aire mientras estiras brazo y pierna.",
      alts: ["plank"]
    },
    {
      id: "farmer", name: "Paseo del granjero", group: "core",
      equip: "Dos mancuernas pesadas", muscles: "Agarre, hombros, abdomen y piernas",
      kg: true, unit: "seg", min: 30, max: 40, inc: 2,
      start: "Dos mancuernas de 10–16 kg cada una.",
      steps: [
        "Coge una mancuerna pesada en cada mano.",
        "Camina erguido, con pasos cortos y hombros hacia atrás.",
        "Aguanta el tiempo marcado y deja las mancuernas con cuidado."
      ],
      mistakes: ["Encorvarse.", "Dejar caer las mancuernas al suelo."],
      tip: "Es uno de los ejercicios más útiles para el día a día: llevar la compra.",
      alts: ["plank"]
    },

    // ---------------- CARDIO ----------------
    {
      id: "bike", name: "Bici estática o elíptica", group: "cardio",
      equip: "Bici, elíptica o cinta", muscles: "Corazón y piernas",
      kg: false, unit: "min", min: 8, max: 12, inc: 0,
      start: "Ritmo en el que puedas hablar pero no cantar.",
      steps: [
        "Ajusta el sillín a la altura de la cadera.",
        "Pedalea a un ritmo cómodo pero que te haga respirar más fuerte.",
        "Termina los 2 últimos minutos más suave."
      ],
      mistakes: ["Ir a tope desde el primer minuto."],
      tip: "Perfecto para terminar el entreno y ganar fondo para hacer deporte.",
      alts: []
    }
  ];

  // extra: true → solo en la versión de 60 min
  var routines = {
    A: {
      name: "Día A", subtitle: "Cuerpo completo · sentadilla y empuje",
      items: [
        { id: "goblet-squat", sets: 3 },
        { id: "db-bench", sets: 3 },
        { id: "db-row", sets: 3 },
        { id: "rdl", sets: 3 },
        { id: "db-shoulder", sets: 2 },
        { id: "plank", sets: 2 },
        { id: "lunge", sets: 2, extra: true },
        { id: "face-pull", sets: 2, extra: true },
        { id: "farmer", sets: 2, extra: true }
      ]
    },
    B: {
      name: "Día B", subtitle: "Cuerpo completo · cadera y tirón",
      items: [
        { id: "leg-press", sets: 3 },
        { id: "lat-pulldown", sets: 3 },
        { id: "pushup", sets: 3 },
        { id: "hip-thrust", sets: 3 },
        { id: "cable-row", sets: 2 },
        { id: "dead-bug", sets: 2 },
        { id: "step-up", sets: 2, extra: true },
        { id: "db-curl", sets: 2, extra: true },
        { id: "triceps-pushdown", sets: 2, extra: true },
        { id: "bike", sets: 1, extra: true }
      ]
    }
  };

  var warmup = [
    "3 min de bici o elíptica suave",
    "10 círculos de brazos hacia delante y 10 hacia atrás",
    "10 sentadillas sin peso",
    "10 puentes de glúteo",
    "5 zancadas hacia atrás por pierna",
    "1 serie ligera del primer ejercicio (la mitad de peso)"
  ];

  var cooldown = [
    "Estira cuádriceps: 30 s por pierna",
    "Estira la parte de atrás del muslo: 30 s por pierna",
    "Estira pecho en una pared: 30 s por lado",
    "Respira hondo 1 minuto"
  ];

  window.__BRAND__ = {
    name: "Muévete",
    tagline: "Tu entreno fácil para estar en forma",
    groups: { piernas: "Piernas", empuje: "Empuje", tiron: "Tirón", core: "Abdomen", cardio: "Cardio" },
    exercises: exercises,
    routines: routines,
    warmup: warmup,
    cooldown: cooldown
  };
})();
