/* =========================================================
   RutaViva - Interacciones compartidas (Segmentos 1, 2 y 3)
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  initSharedModal();
  initSegment1();
  initSegment2();
  initSegment3();
});

/* ================= Utilidades compartidas ================= */
let pendingConfirmAction = null;

function initSharedModal() {
  const modal = document.getElementById("confirm-modal");
  const yesBtn = document.getElementById("confirm-yes");
  const noBtn = document.getElementById("confirm-no");
  if (!modal || !yesBtn || !noBtn) return;

  yesBtn.addEventListener("click", () => {
    modal.classList.add("hidden");
    if (typeof pendingConfirmAction === "function") {
      const action = pendingConfirmAction;
      pendingConfirmAction = null;
      action();
    }
  });

  noBtn.addEventListener("click", () => {
    modal.classList.add("hidden");
    pendingConfirmAction = null;
    showToast("Acción cancelada. No se realizaron cambios.");
  });

  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      modal.classList.add("hidden");
      pendingConfirmAction = null;
    }
  });
}

function askConfirmation(title, message, onConfirm) {
  const modal = document.getElementById("confirm-modal");
  const titleEl = document.getElementById("confirm-title");
  const msgEl = document.getElementById("confirm-message");
  if (!modal || !titleEl || !msgEl) {
    onConfirm();
    return;
  }
  titleEl.textContent = title;
  msgEl.textContent = message;
  pendingConfirmAction = onConfirm;
  modal.classList.remove("hidden");
}

function showToast(message) {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3600);
}

function updateStatus(elementId, text) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.innerHTML = `<span class="status-dot"></span><span>${text}</span>`;
}

/* =========================================================
   SEGMENTO 1: Rutina diaria + IA de transporte + Chat público
   ========================================================= */
function initSegment1() {
  const routesGrid = document.getElementById("s1-routes-grid");
  if (!routesGrid) return;

  const routesData = [
    {
      id: "r1",
      type: "corredor",
      label: "Corredor",
      name: "Corredor Azul 301 + caminata corta",
      cost: "S/ 2.20",
      time: "24 min",
      effort: "Bajo",
      effortPct: 25,
      details: "Subes en Paradero Risso (carril exclusivo) y caminas 350 m planos hasta destino."
    },
    {
      id: "r2",
      type: "ciclovia",
      label: "Ciclovía",
      name: "Ciclovía Av. Arequipa continua",
      cost: "S/ 0.00",
      time: "19 min",
      effort: "Medio-Alto",
      effortPct: 72,
      details: "4.6 km por ciclovía segregada con semáforos exclusivos y parqueo de bicicletas al llegar."
    },
    {
      id: "r3",
      type: "vecinal",
      label: "Transporte vecinal",
      name: "Bus Vecinal Integrado + 1 transbordo",
      cost: "S/ 1.50",
      time: "31 min",
      effort: "Bajo",
      effortPct: 30,
      details: "Ruta barrial con menor congestión y pago con tarjeta o efectivo exacto."
    }
  ];

  let activeFilter = "todos";
  let currentRecommendation = "Corredor Azul 301 + caminata corta (S/ 2.20 · Esfuerzo bajo)";
  let activeRouteText = "";

  const activeBanner = document.getElementById("s1-active-banner");
  const activeTextEl = document.getElementById("s1-active-text");

  function setS1ActiveRoute(label) {
    activeRouteText = label;
    activeTextEl.textContent = `Trayecto activo: ${label}`;
    activeBanner.classList.remove("hidden");
    updateStatus("system-status-s1", `Ruta activa confirmada: ${label}`);
  }

  document.getElementById("s1-cancel-active").addEventListener("click", () => {
    askConfirmation(
      "Cancelar trayecto activo",
      `¿Deseas cancelar "${activeRouteText}"?`,
      () => {
        activeRouteText = "";
        activeBanner.classList.add("hidden");
        updateStatus("system-status-s1", "Trayecto cancelado. Listo para elegir otra ruta.");
        showToast("Trayecto activo cancelado.");
      }
    );
  });

  function renderRoutes() {
    const filtered = activeFilter === "todos"
      ? routesData
      : routesData.filter((r) => r.type === activeFilter);

    routesGrid.innerHTML = filtered.map((route) => `
      <article class="route-card">
        <div>
          <span class="badge badge-sky">${route.label}</span>
          <h3>${route.name}</h3>
          <ul class="metric-list">
            <li><strong>Costo:</strong> ${route.cost}</li>
            <li><strong>Tiempo estimado:</strong> ${route.time}</li>
            <li>
              <strong>Esfuerzo físico:</strong> ${route.effort}
              <div class="effort-bar" aria-hidden="true">
                <div class="effort-fill ${route.effortPct > 60 ? "alto" : ""}" style="width: ${route.effortPct}%"></div>
              </div>
            </li>
          </ul>
          <details class="route-details">
            <summary>Ver detalles del recorrido</summary>
            <p>${route.details}</p>
          </details>
        </div>
        <button type="button" class="btn btn-accent full-width s1-pick-route" data-route="${route.name} (${route.cost})">
          Elegir esta ruta
        </button>
      </article>
    `).join("");

    routesGrid.querySelectorAll(".s1-pick-route").forEach((btn) => {
      btn.addEventListener("click", () => {
        const chosen = btn.dataset.route;
        askConfirmation(
          "Confirmar inicio de trayecto",
          `¿Deseas activar "${chosen}" como tu ruta para hoy?`,
          () => {
            setS1ActiveRoute(chosen);
            showToast(`Trayecto iniciado: ${chosen}`);
          }
        );
      });
    });
  }

  renderRoutes();

  // Filtros de rutas
  document.querySelectorAll("[data-filter-s1]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-filter-s1]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeFilter = btn.dataset.filterS1;
      renderRoutes();
    });
  });

  // Formulario de rutina + Simulación IA
  const routineForm = document.getElementById("routine-form");
  const aiOutput = document.getElementById("ai-s1-output");

  function setAiS1Html(title, reason) {
    aiOutput.innerHTML = `
      <button type="button" id="ai-s1-x-cancel" class="dismiss-x" aria-label="Descartar recomendación" title="Descartar recomendación">&times;</button>
      <p><strong>${title}</strong></p>
      <p class="muted">${reason}</p>
    `;
    bindAiS1CancelX();
  }

  function discardAiS1() {
    aiOutput.innerHTML = `
      <p><strong>Recomendación descartada.</strong> Puedes elegir manualmente cualquier ruta alternativa en la sección inferior o volver a calcular.</p>
    `;
    updateStatus("system-status-s1", "Recomendación de IA descartada por el usuario.");
    showToast("Sugerencia descartada.");
  }

  function bindAiS1CancelX() {
    const xBtn = document.getElementById("ai-s1-x-cancel");
    if (xBtn) xBtn.addEventListener("click", discardAiS1);
  }
  bindAiS1CancelX();

  routineForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const origen = document.getElementById("s1-origen").value.trim();
    const destino = document.getElementById("s1-destino").value.trim();
    const prioridad = document.getElementById("s1-prioridad").value;
    const horario = document.getElementById("s1-horario").value;

    const mapPriority = {
      equilibrio: {
        title: "Corredor Azul 301 + caminata corta",
        reason: `Para salir desde ${origen} hacia ${destino} en ${horario.replace("-", " ")}, ofrece el mejor balance: S/ 2.20, 24 min y esfuerzo físico bajo.`
      },
      ahorro: {
        title: "Ciclovía Av. Arequipa (S/ 0.00) o Bus Vecinal (S/ 1.50)",
        reason: `Reduce al máximo tu gasto diario entre ${origen} y ${destino}. Si deseas evitar esfuerzo físico, elige el Bus Vecinal.`
      },
      "bajo-esfuerzo": {
        title: "Bus Vecinal Integrado",
        reason: `Minimiza caminatas y trasbordos largos desde ${origen}. Costo S/ 1.50 y esfuerzo físico bajo.`
      },
      activo: {
        title: "Ciclovía Av. Arequipa continua",
        reason: `Aprovecha 4.6 km de carril exclusivo hacia ${destino}, costo S/ 0.00 y 19 min con esfuerzo medio-alto.`
      }
    };

    const rec = mapPriority[prioridad];
    currentRecommendation = rec.title;
    setAiS1Html(`Sugerencia principal: ${rec.title}`, rec.reason);
    updateStatus("system-status-s1", `IA simulada actualizó tu recomendación para ${destino}.`);
    showToast("Recomendación de transporte actualizada.");
  });

  document.getElementById("s1-reset-btn").addEventListener("click", () => {
    document.getElementById("s1-origen").value = "Av. Arequipa cdra. 18 (Lince)";
    document.getElementById("s1-destino").value = "Centro Empresarial San Isidro";
    document.getElementById("s1-horario").value = "punta-manana";
    document.getElementById("s1-prioridad").value = "equilibrio";
    updateStatus("system-status-s1", "Opciones restablecidas a tu rutina habitual.");
    showToast("Formulario restablecido.");
  });

  // Controles Humano-IA: Aceptar, Corregir, Descartar
  const editBox = document.getElementById("ai-s1-edit-box");
  document.getElementById("ai-s1-edit-toggle").addEventListener("click", () => {
    editBox.classList.toggle("hidden");
  });
  document.getElementById("ai-s1-edit-close").addEventListener("click", () => {
    editBox.classList.add("hidden");
  });

  document.getElementById("ai-s1-recalc").addEventListener("click", () => {
    const note = document.getElementById("s1-ai-note").value;
    const adjusted = {
      lluvia: ["Corredor Azul 301 (paraderos cubiertos)", "Se descartó la ciclovía por llovizna. Esfuerzo bajo y S/ 2.20."],
      bulto: ["Bus Vecinal directo", "Mayor espacio para equipaje y menos caminata. Costo S/ 1.50."],
      rapido: ["Corredor Azul 301 Expreso", "Ahorra hasta 8 minutos en carril exclusivo. Costo S/ 2.20."],
      "cero-costo": ["Ciclovía Av. Arequipa", "Costo S/ 0.00 y llegada estimada en 19 minutos."]
    };
    const [title, reason] = adjusted[note];
    currentRecommendation = title;
    setAiS1Html(`Sugerencia corregida por ti: ${title}`, reason);
    editBox.classList.add("hidden");
    showToast("Recomendación ajustada según tu corrección.");
  });

  document.getElementById("ai-s1-accept").addEventListener("click", () => {
    askConfirmation(
      "Aceptar recomendación de IA",
      `¿Confirmas iniciar tu desplazamiento con "${currentRecommendation}"?`,
      () => {
        setS1ActiveRoute(currentRecommendation);
        showToast("Recomendación aceptada correctamente.");
      }
    );
  });

  document.getElementById("ai-s1-discard").addEventListener("click", discardAiS1);

  // Chat Público Flotante (parte derecha inferior)
  const chatFab = document.getElementById("chat-fab");
  const chatPanel = document.getElementById("public-chat-panel");
  const chatClose = document.getElementById("chat-close");
  const chatMessages = document.getElementById("chat-messages");
  const chatUnread = document.getElementById("chat-unread-count");
  const chatForm = document.getElementById("chat-form");

  const messages = [
    { user: "Carlos R.", time: "07:42", text: "El Corredor Azul pasa cada 4 minutos en Risso, fluye rápido.", own: false },
    { user: "Lucía V.", time: "07:46", text: "Ciclovía de Arequipa despejada, solo hay algo de tránsito en cruce Javier Prado.", own: false },
    { user: "Mateo P.", time: "07:50", text: "El bus vecinal acaba de salir del Parque Central con asientos libres.", own: false }
  ];

  function renderChat() {
    chatMessages.innerHTML = messages.map((m) => `
      <div class="chat-msg ${m.own ? "own" : ""}">
        <div class="chat-meta"><strong>${m.user}</strong><span>${m.time}</span></div>
        <div>${m.text}</div>
      </div>
    `).join("");
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  renderChat();

  function toggleChat(forceClose = false) {
    const isHidden = chatPanel.classList.contains("hidden");
    const shouldOpen = forceClose ? false : isHidden;
    chatPanel.classList.toggle("hidden", !shouldOpen);
    chatFab.setAttribute("aria-expanded", String(shouldOpen));
    if (shouldOpen) {
      chatUnread.classList.add("hidden");
    }
  }

  chatFab.addEventListener("click", () => toggleChat());
  chatClose.addEventListener("click", () => toggleChat(true));

  chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const alias = document.getElementById("chat-alias").value.trim() || "Viajero";
    const input = document.getElementById("chat-input");
    const text = input.value.trim();
    if (!text) return;

    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    messages.push({ user: alias, time: `${hh}:${mm}`, text, own: true });
    input.value = "";
    renderChat();
    showToast("Mensaje publicado en el chat público.");
  });
}

/* =========================================================
   SEGMENTO 2: Ciudadanos mayores
   ========================================================= */
function initSegment2() {
  const locationCards = document.querySelectorAll("[data-location-mode]");
  if (!locationCards.length) return;

  let locationMode = "nunca";
  let activeTrip = "";
  let currentTermKey = "";

  const modeLabels = {
    nunca: "Ubicación NO compartida",
    busqueda: "Ubicación compartida SOLO al buscar ruta",
    viaje: "Ubicación compartida SOLO durante el viaje activo"
  };

  const locBanner = document.getElementById("s2-location-active-banner");
  const locText = document.getElementById("s2-location-active-text");

  function refreshS2Status() {
    const tripPart = activeTrip ? `Viaje confirmado: ${activeTrip}` : "Sin viaje activo";
    updateStatus("system-status-s2", `Estado actual: ${modeLabels[locationMode]} · ${tripPart}.`);

    if (locationMode !== "nunca") {
      locText.textContent = `Permiso activo: ${modeLabels[locationMode]}.`;
      locBanner.classList.remove("hidden");
    } else {
      locBanner.classList.add("hidden");
    }
  }

  function turnOffLocation() {
    askConfirmation(
      "Apagar ubicación ahora",
      "¿Desea dejar de compartir su ubicación inmediatamente?",
      () => {
        locationMode = "nunca";
        locationCards.forEach((c) => {
          c.classList.toggle("active", c.dataset.locationMode === "nunca");
        });
        refreshS2Status();
        showToast("Ubicación apagada por completo.");
      }
    );
  }

  // Elegir cuándo compartir ubicación (con confirmación previa)
  locationCards.forEach((card) => {
    card.addEventListener("click", () => {
      const nextMode = card.dataset.locationMode;
      if (nextMode === locationMode) return;

      askConfirmation(
        "Confirmar cambio de ubicación",
        `¿Desea cambiar su preferencia a "${modeLabels[nextMode]}"?`,
        () => {
          locationMode = nextMode;
          locationCards.forEach((c) => c.classList.remove("active"));
          card.classList.add("active");
          refreshS2Status();
          showToast(`Preferencia guardada: ${modeLabels[locationMode]}.`);
        }
      );
    });
  });

  document.getElementById("s2-stop-location").addEventListener("click", turnOffLocation);
  document.getElementById("s2-location-x-cancel").addEventListener("click", turnOffLocation);

  // Explicación con IA simulada de términos difíciles
  const dictionary = {
    corredor: {
      normal: "Un corredor complementario es un autobús urbano con paraderos fijos y carriles ordenados que evita paradas informales.",
      simple: "En palabras simples: es un bus grande y ordenado que solo para en paraderos señalizados y avanza más rápido."
    },
    transbordo: {
      normal: "Transbordo integrado significa cambiar de un bus a otro usando la misma tarjeta sin tener que pagar el pasaje completo dos veces.",
      simple: "En palabras simples: si toma dos buses seguidos para llegar, paga menos porque el sistema reconoce su viaje."
    },
    geolocalizacion: {
      normal: "Geolocalización es la función que permite al teléfono saber en qué calle se encuentra para mostrarle el paradero más cercano.",
      simple: "En palabras simples: es como un mapa que sabe en qué esquina está usted, solo si usted le da permiso."
    },
    tarifa: {
      normal: "Tarifa diferenciada es un precio especial más económico según el horario, distancia o condición de adulto mayor.",
      simple: "En palabras simples: es un descuento en el pasaje para que usted pague menos."
    },
    "hora-punta": {
      normal: "Hora punta son las horas del día con más personas viajando al trabajo o estudio, por lo que hay más tráfico.",
      simple: "En palabras simples: son las horas más llenas del día (mañana temprano y final de la tarde). Mejor viajar fuera de ellas."
    }
  };

  const aiS2OutputText = document.getElementById("ai-s2-output-text");
  const aiS2Controls = document.getElementById("ai-s2-controls");
  const aiS2XCancel = document.getElementById("ai-s2-x-cancel");

  function showTermExplanation(key, customText = "") {
    currentTermKey = key;
    const entry = dictionary[key];
    if (entry) {
      aiS2OutputText.innerHTML = `<strong>Explicación clara:</strong> ${entry.normal}`;
    } else {
      aiS2OutputText.innerHTML = `<strong>Explicación para "${customText}":</strong> Es un término usado en transporte público para describir un servicio o indicación del recorrido. Si lo ve en un paradero, significa una guía para subir o bajar con seguridad.`;
    }
    aiS2Controls.classList.remove("hidden");
    aiS2XCancel.classList.remove("hidden");
  }

  function closeAiS2() {
    aiS2OutputText.innerHTML = `<strong>Explicación cerrada.</strong> Puede consultar otra palabra cuando lo necesite.`;
    aiS2Controls.classList.add("hidden");
    aiS2XCancel.classList.add("hidden");
  }

  document.querySelectorAll(".term-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      showTermExplanation(btn.dataset.term);
    });
  });

  document.getElementById("s2-term-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("s2-term-input");
    const raw = input.value.trim();
    if (!raw) return;
    const lower = raw.toLowerCase();
    const matchedKey = Object.keys(dictionary).find((k) => lower.includes(k.replace("-", " ")) || lower.includes(k));
    showTermExplanation(matchedKey || "custom", raw);
    input.value = "";
  });

  document.getElementById("ai-s2-simpler").addEventListener("click", () => {
    const entry = dictionary[currentTermKey];
    const text = entry
      ? entry.simple
      : "En palabras aún más simples: es una indicación práctica del bus para ayudarle a llegar sin perderse.";
    aiS2OutputText.innerHTML = `<strong>Versión aún más sencilla:</strong> ${text}`;
    showToast("Explicación simplificada.");
  });

  document.getElementById("ai-s2-accept").addEventListener("click", () => {
    showToast("Ayuda marcada como entendida y guardada en esta sesión.");
    aiS2Controls.classList.add("hidden");
  });

  document.getElementById("ai-s2-discard").addEventListener("click", closeAiS2);
  aiS2XCancel.addEventListener("click", closeAiS2);

  // Selección de viaje con confirmación clara y cancelación con X
  const tripBanner = document.getElementById("s2-active-trip-banner");
  const tripText = document.getElementById("s2-active-trip-text");

  function cancelS2Trip() {
    askConfirmation(
      "Cancelar viaje elegido",
      `¿Desea cancelar su selección actual (${activeTrip})?`,
      () => {
        activeTrip = "";
        tripBanner.classList.add("hidden");
        refreshS2Status();
        showToast("Viaje cancelado.");
      }
    );
  }

  document.querySelectorAll(".s2-confirm-trip").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tripName = btn.dataset.trip;
      askConfirmation(
        "Confirmar elección de transporte",
        `¿Está seguro de que desea seleccionar "${tripName}" para su viaje?`,
        () => {
          activeTrip = tripName;
          tripText.textContent = `Viaje confirmado: ${tripName}. Puede cancelarlo en cualquier momento.`;
          tripBanner.classList.remove("hidden");
          refreshS2Status();
          showToast("Transporte confirmado correctamente.");
        }
      );
    });
  });

  document.getElementById("s2-cancel-trip").addEventListener("click", cancelS2Trip);
  document.getElementById("s2-trip-x-cancel").addEventListener("click", cancelS2Trip);
}

/* =========================================================
   SEGMENTO 3: Condiciones físicas + IA preventiva + Lector de voz
   ========================================================= */
function initSegment3() {
  const obstructionsList = document.getElementById("s3-obstructions-list");
  if (!obstructionsList) return;

  let activeProfile = "Silla de ruedas";
  const obstructions = [
    {
      id: "o1",
      type: "Desnivel pronunciado",
      place: "Cruce Av. Arequipa con Jr. Risso (pendiente > 10%)",
      severity: "Alta",
      avoided: false
    },
    {
      id: "o2",
      type: "Escalera mecánica inoperativa",
      place: "Estación Javier Prado – acceso oeste",
      severity: "Alta",
      avoided: false
    },
    {
      id: "o3",
      type: "Rampa parcialmente obstruida",
      place: "Paradero Las Begonias (obra temporal)",
      severity: "Media",
      avoided: false
    }
  ];

  const defaultSteps = [
    {
      cue: "Avanzar recto · 80 m",
      text: "Paso 1: Avanza 80 metros por la vereda plana de Calle Los Laureles hasta la rampa señalizada."
    },
    {
      cue: "Abordar bus accesible",
      text: "Paso 2: Aborda el Bus Vecinal con plataforma hidráulica en el Paradero Seguro Norte."
    },
    {
      cue: "Descender sin escaleras",
      text: "Paso 3: Desciende en Paradero Parque Central (sin escaleras ni desniveles pronunciados)."
    },
    {
      cue: "Girar a la derecha · 60 m",
      text: "Paso 4: Gira a la derecha y continúa 60 metros por piso táctil nivelado hasta tu destino."
    }
  ];

  let routeSteps = defaultSteps.map((s) => ({ ...s }));
  let currentStepIndex = 0;
  let autoPlayTimer = null;

  const detourBanner = document.getElementById("s3-active-detour-banner");
  const detourText = document.getElementById("s3-active-detour-text");

  document.getElementById("s3-cancel-detour").addEventListener("click", () => {
    askConfirmation(
      "Cancelar desvío preventivo",
      "¿Deseas volver a tu trayecto accesible original?",
      () => {
        routeSteps = defaultSteps.map((s) => ({ ...s }));
        currentStepIndex = 0;
        detourBanner.classList.add("hidden");
        renderStepsPreview();
        updateStatus("system-status-s3", `Desvío cancelado · Perfil ${activeProfile}.`);
        showToast("Volviste al trayecto original.");
      }
    );
  });

  function renderObstructions() {
    if (!obstructions.length) {
      obstructionsList.innerHTML = `<p class="muted">No hay obstrucciones activas en tu lista.</p>`;
      return;
    }

    obstructionsList.innerHTML = obstructions.map((obs) => `
      <article class="route-card dismissible-box">
        <button type="button" class="dismiss-x s3-remove-obs" data-obs-id="${obs.id}" aria-label="Quitar alerta de ${obs.type}" title="Quitar alerta">&times;</button>
        <div>
          <span class="badge ${obs.avoided ? "badge-sky" : "badge-danger"}">
            ${obs.avoided ? "Evitada en tu ruta" : `Alerta · Severidad ${obs.severity}`}
          </span>
          <h3>${obs.type}</h3>
          <p class="muted">${obs.place}</p>
        </div>
        <button type="button" class="btn ${obs.avoided ? "btn-outline" : "btn-sky"} full-width s3-avoid-btn" data-obs-id="${obs.id}">
          ${obs.avoided ? "Volver a monitorear" : "Evitar esta obstrucción"}
        </button>
      </article>
    `).join("");

    obstructionsList.querySelectorAll(".s3-avoid-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const obs = obstructions.find((o) => o.id === btn.dataset.obsId);
        if (!obs) return;
        obs.avoided = !obs.avoided;
        renderObstructions();
        showToast(obs.avoided
          ? `Ruta ajustada para evitar: ${obs.type}.`
          : `Obstrucción nuevamente en monitoreo.`);
      });
    });

    obstructionsList.querySelectorAll(".s3-remove-obs").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = obstructions.findIndex((o) => o.id === btn.dataset.obsId);
        if (idx === -1) return;
        const removed = obstructions.splice(idx, 1)[0];
        renderObstructions();
        updateStatus("system-status-s3", `Perfil ${activeProfile} · ${obstructions.length} obstrucciones monitoreadas.`);
        showToast(`Alerta descartada: ${removed.type}.`);
      });
    });
  }

  function renderStepsPreview() {
    const list = document.getElementById("s3-steps-preview");
    list.innerHTML = routeSteps.map((step, idx) => `
      <li class="${idx === currentStepIndex ? "active-step" : ""}" data-step-idx="${idx}">
        <strong>[${step.cue}]</strong> ${step.text}
      </li>
    `).join("");

    list.querySelectorAll("li").forEach((li) => {
      li.addEventListener("click", () => {
        currentStepIndex = Number(li.dataset.stepIdx);
        openReaderPanel();
        renderStepsPreview();
        speakCurrentStep();
      });
    });

    updateReaderDisplay();
  }

  renderObstructions();
  renderStepsPreview();

  // Selector de perfil de movilidad
  document.querySelectorAll("[data-mobility-profile]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-mobility-profile]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeProfile = btn.textContent.split("(")[0].trim();
      updateStatus("system-status-s3", `Estado de ruta accesible: Perfil ${activeProfile} · ${obstructions.length} obstrucciones monitoreadas.`);
      showToast(`Perfil actualizado a: ${activeProfile}`);
    });
  });

  // Reportar nueva obstrucción con confirmación
  document.getElementById("s3-report-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const type = document.getElementById("s3-obs-type").value;
    const placeInput = document.getElementById("s3-obs-place");
    const place = placeInput.value.trim();
    if (!place) return;

    askConfirmation(
      "Confirmar reporte de obstrucción",
      `¿Deseas publicar "${type}" en "${place}" para alertar a otros viajeros?`,
      () => {
        obstructions.unshift({
          id: `o${Date.now()}`,
          type,
          place,
          severity: "Alta",
          avoided: false
        });
        placeInput.value = "";
        renderObstructions();
        updateStatus("system-status-s3", `Nueva alerta publicada · ${obstructions.length} obstrucciones monitoreadas.`);
        showToast("Obstrucción reportada a la comunidad.");
      }
    );
  });

  // IA preventiva de obstrucciones
  const aiS3Output = document.getElementById("ai-s3-output");
  const scenarios = {
    lluvia: {
      risk: "Por lluvia intensa, las rampas de concreto liso y cruces en pendiente pueden volverse resbaladizos en los próximos 30 min.",
      detour: "Desvío por Av. Las Begonias con paradero techado y bus de piso bajo (+4 min, 0 desniveles).",
      stepCue: "Desvío techado · Lluvia",
      stepText: "Paso 2 (Preventivo): Aborda el Bus Vecinal techado en Paradero Las Begonias evitando rampas húmedas."
    },
    calor: {
      risk: "Ola de calor detectada: el tramo habitual tiene 400 m sin sombra ni bancos de descanso.",
      detour: "Ruta arbolada por Parque El Olivar + Corredor con aire acondicionado (+3 min).",
      stepCue: "Ruta con sombra",
      stepText: "Paso 2 (Preventivo): Cruza por el corredor arbolado de Parque El Olivar hacia el paradero con sombra."
    },
    obras: {
      risk: "Obras municipales programadas pueden reducir el ancho de vereda a menos de 90 cm.",
      detour: "Desvío paralelo por Calle Los Pinos con vereda ancha y rampas renovadas (+5 min).",
      stepCue: "Desvío sin obras",
      stepText: "Paso 2 (Preventivo): Toma el desvío por Calle Los Pinos con vereda ancha libre de obras."
    },
    "falla-elevador": {
      risk: "Alta congestión prevista en el ascensor principal de la estación troncal.",
      detour: "Acceso por rampa lateral nivelada en puerta sur y abordaje directo a bus vecinal.",
      stepCue: "Rampa lateral sur",
      stepText: "Paso 2 (Preventivo): Ingresa por la rampa lateral sur sin depender del ascensor."
    }
  };

  let currentScenarioKey = "lluvia";

  function discardAiS3() {
    aiS3Output.innerHTML = `<p><strong>Alerta preventiva descartada.</strong> Mantienes tu trayecto accesible actual.</p>`;
    showToast("Alerta preventiva descartada.");
  }

  function bindAiS3CancelX() {
    const xBtn = document.getElementById("ai-s3-x-cancel");
    if (xBtn) xBtn.addEventListener("click", discardAiS3);
  }
  bindAiS3CancelX();

  function setAiS3Html(primary, secondary) {
    aiS3Output.innerHTML = `
      <button type="button" id="ai-s3-x-cancel" class="dismiss-x" aria-label="Descartar alerta preventiva" title="Descartar alerta preventiva">&times;</button>
      <p>${primary}</p>
      <p class="muted">${secondary}</p>
    `;
    bindAiS3CancelX();
  }

  document.getElementById("ai-s3-analyze").addEventListener("click", () => {
    currentScenarioKey = document.getElementById("s3-scenario-select").value;
    const sc = scenarios[currentScenarioKey];
    setAiS3Html(
      `<strong>Riesgo anticipado (${activeProfile}):</strong> ${sc.risk}`,
      `<strong>Desvío accesible sugerido:</strong> ${sc.detour}`
    );
    showToast("Análisis preventivo de IA actualizado.");
  });

  const editBoxS3 = document.getElementById("ai-s3-edit-box");
  document.getElementById("ai-s3-edit-toggle").addEventListener("click", () => {
    editBoxS3.classList.toggle("hidden");
  });
  document.getElementById("ai-s3-edit-close").addEventListener("click", () => {
    editBoxS3.classList.add("hidden");
  });

  document.getElementById("ai-s3-recalc").addEventListener("click", () => {
    const adjust = document.getElementById("s3-ai-adjust").value;
    const extraText = {
      "cero-pendiente": "Ruta recalculada con 0% pendientes pronunciadas verificadas.",
      techo: "Ruta recalculada priorizando 100% paraderos techados.",
      "min-transbordo": "Ruta recalculada en un solo vehículo directo sin transbordos."
    };
    setAiS3Html(
      `<strong>Desvío ajustado a tu criterio:</strong> ${extraText[adjust]}`,
      scenarios[currentScenarioKey].detour
    );
    editBoxS3.classList.add("hidden");
    showToast("Preferencia preventiva aplicada.");
  });

  document.getElementById("ai-s3-accept").addEventListener("click", () => {
    const sc = scenarios[currentScenarioKey];
    askConfirmation(
      "Confirmar desvío preventivo",
      `¿Deseas aplicar este desvío accesible y actualizar el lector de indicaciones?\n\n${sc.detour}`,
      () => {
        routeSteps[1] = { cue: sc.stepCue, text: sc.stepText };
        currentStepIndex = 0;
        detourText.textContent = `Desvío preventivo activo: ${sc.detour}`;
        detourBanner.classList.remove("hidden");
        renderStepsPreview();
        updateStatus("system-status-s3", `Desvío preventivo activo (${activeProfile}). Lector de voz actualizado.`);
        showToast("Desvío preventivo aplicado a tus indicaciones.");
      }
    );
  });

  document.getElementById("ai-s3-discard").addEventListener("click", discardAiS3);

  // Lector de Indicaciones Flotante (parte derecha inferior)
  const readerFab = document.getElementById("reader-fab");
  const readerPanel = document.getElementById("route-reader-panel");
  const readerClose = document.getElementById("reader-close");
  const readerStepBox = document.getElementById("reader-current-step");
  const readerStatus = document.getElementById("reader-status-text");
  const readerRate = document.getElementById("reader-rate");
  const readerProgressFill = document.getElementById("reader-progress-fill");
  const readerDirectionBadge = document.getElementById("reader-direction-badge");
  const readerWave = document.getElementById("reader-wave");

  function setWavePlaying(isPlaying) {
    if (!readerWave) return;
    readerWave.classList.toggle("playing", isPlaying);
  }

  function updateReaderDisplay(stateLabel = "Listo") {
    if (!readerStepBox || !readerStatus) return;
    const step = routeSteps[currentStepIndex];
    readerStepBox.textContent = step.text;
    readerStatus.textContent = `${stateLabel} · Paso ${currentStepIndex + 1} de ${routeSteps.length}`;
    if (readerDirectionBadge) {
      readerDirectionBadge.textContent = step.cue;
    }
    if (readerProgressFill) {
      const pct = Math.round(((currentStepIndex + 1) / routeSteps.length) * 100);
      readerProgressFill.style.width = `${pct}%`;
    }
  }

  function openReaderPanel() {
    readerPanel.classList.remove("hidden");
    readerFab.setAttribute("aria-expanded", "true");
    updateReaderDisplay("Listo");
  }

  function stopSpeech() {
    if (autoPlayTimer) {
      clearTimeout(autoPlayTimer);
      autoPlayTimer = null;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setWavePlaying(false);
    updateReaderDisplay("Detenido");
  }

  function speakCurrentStep(onComplete = null) {
    setWavePlaying(true);
    updateReaderDisplay("Leyendo indicación");

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(routeSteps[currentStepIndex].text);
      utterance.lang = "es-PE";
      utterance.rate = parseFloat(readerRate.value) || 1;
      utterance.onend = () => {
        setWavePlaying(false);
        updateReaderDisplay("Lectura finalizada");
        if (typeof onComplete === "function") onComplete();
      };
      utterance.onerror = () => {
        setWavePlaying(false);
        updateReaderDisplay("Mostrando en pantalla");
        if (typeof onComplete === "function") onComplete();
      };
      window.speechSynthesis.speak(utterance);
    } else {
      showToast("Modo visual activo: sigue la indicación resaltada.");
      autoPlayTimer = setTimeout(() => {
        setWavePlaying(false);
        updateReaderDisplay("Lectura finalizada");
        if (typeof onComplete === "function") onComplete();
      }, 2800);
    }
  }

  function startAutoGuidedTour() {
    stopSpeech();
    showToast("Guiado automático iniciado.");

    function playNext() {
      renderStepsPreview();
      speakCurrentStep(() => {
        if (currentStepIndex < routeSteps.length - 1) {
          autoPlayTimer = setTimeout(() => {
            currentStepIndex += 1;
            playNext();
          }, 900);
        } else {
          updateReaderDisplay("Trayecto completado");
          showToast("Has llegado al final de las indicaciones.");
        }
      });
    }

    playNext();
  }

  readerFab.addEventListener("click", () => {
    const isHidden = readerPanel.classList.contains("hidden");
    if (isHidden) {
      openReaderPanel();
    } else {
      stopSpeech();
      readerPanel.classList.add("hidden");
      readerFab.setAttribute("aria-expanded", "false");
    }
  });

  readerClose.addEventListener("click", () => {
    stopSpeech();
    readerPanel.classList.add("hidden");
    readerFab.setAttribute("aria-expanded", "false");
  });

  document.getElementById("reader-play").addEventListener("click", () => {
    stopSpeech();
    speakCurrentStep();
  });

  document.getElementById("reader-autoplay").addEventListener("click", startAutoGuidedTour);
  document.getElementById("reader-stop").addEventListener("click", () => {
    stopSpeech();
    showToast("Lectura detenida.");
  });

  document.getElementById("reader-prev").addEventListener("click", () => {
    stopSpeech();
    currentStepIndex = (currentStepIndex - 1 + routeSteps.length) % routeSteps.length;
    renderStepsPreview();
    speakCurrentStep();
  });

  document.getElementById("reader-next").addEventListener("click", () => {
    stopSpeech();
    currentStepIndex = (currentStepIndex + 1) % routeSteps.length;
    renderStepsPreview();
    speakCurrentStep();
  });

  updateReaderDisplay("Listo");
}