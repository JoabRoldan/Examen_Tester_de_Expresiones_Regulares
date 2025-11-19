
export function mountApp(root) {
  root.innerHTML = template();

  const regexInput = root.querySelector('#regexInput');
  const testTextInput = root.querySelector('#testText');
  const flagsContainer = root.querySelector('#flagsContainer');
  const btnProbar = root.querySelector('#btnProbar');
  const btnLimpiar = root.querySelector('#btnLimpiar');
  const resultadoBox = root.querySelector('#resultadoText');
  const desgloseBox = root.querySelector('#desgloseText');
  const historialContainer = root.querySelector('#historialList');
  const matchesCount = root.querySelector('#matchesCount');
  const isValidIndicator = root.querySelector('#isValidIndicator');
  const highlightedText = root.querySelector('#highlightedText');

  let historial = loadHistorial();

  renderHistorial();

  const flags = ['global', 'ignora mayusculas', 'multilinea', 'saltos de linea'];
  flags.forEach(flag => {
    const label = document.createElement('label');
    label.className = 'flag-checkbox';
    label.innerHTML = `
      <input type="checkbox" value="${flag}" ${flag === 'g' ? 'checked' : ''}>
      ${flag}
    `;
    flagsContainer.appendChild(label);
  });

  function getSelectedFlags() {
    const checkboxes = flagsContainer.querySelectorAll('input:checked');
    return Array.from(checkboxes).map(cb => cb.value).join('');
  }

  function validarRegex(regexStr) {
    if (!regexStr || !regexStr.trim()) {
      return { ok: false, msg: 'Expresión regular vacía' };
    }
    
    try {
      new RegExp(regexStr);
      return { ok: true };
    } catch (error) {
      return { ok: false, msg: error.message };
    }
  }

  function testRegex(regexStr, testText, flags) {
    try {
      const regex = new RegExp(regexStr, flags);
      const matches = [];
      let match;
      
      regex.lastIndex = 0;
      
      if (flags.includes('g')) {
        while ((match = regex.exec(testText)) !== null) {
          matches.push({
            text: match[0],
            index: match.index,
            groups: match.slice(1),
            input: match.input
          });
          
          // Evitar bucles infinitos
          if (match.index === regex.lastIndex) {
            regex.lastIndex++;
          }
        }
      } else {
        match = regex.exec(testText);
        if (match) {
          matches.push({
            text: match[0],
            index: match.index,
            groups: match.slice(1),
            input: match.input
          });
        }
      }
      
      return {
        success: true,
        matches: matches,
        isValid: true
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        matches: [],
        isValid: false
      };
    }
  }

  function getHighlightedText(text, matches) {
    if (!text || matches.length === 0) return text;

    let result = '';
    let lastIndex = 0;

    matches.forEach((match, index) => {
      // Texto antes del match
      result += escapeHtml(text.slice(lastIndex, match.index));
      // Texto del match resaltado
      result += `<mark class="match-highlight match-${index % 5}">${escapeHtml(match.text)}</mark>`;
      lastIndex = match.index + match.text.length;
    });

    // Texto después del último match
    result += escapeHtml(text.slice(lastIndex));

    return result;
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function probarRegex() {
    const regexStr = regexInput.value;
    const testText = testTextInput.value;
    const flags = getSelectedFlags();

    const validacion = validarRegex(regexStr);
    if (!validacion.ok) {
      resultadoBox.textContent = `Error: ${validacion.msg}`;
      desgloseBox.textContent = 'No se pudo evaluar la expresión regular';
      matchesCount.textContent = '0';
      isValidIndicator.className = 'invalid';
      isValidIndicator.textContent = 'Inválida';
      highlightedText.innerHTML = escapeHtml(testText);
      return;
    }

    const resultado = testRegex(regexStr, testText, flags);
    
    if (resultado.success) {
      matchesCount.textContent = resultado.matches.length;
      isValidIndicator.className = 'valid';
      isValidIndicator.textContent = 'Válida';
      
      // Mostrar resultados
      resultadoBox.textContent = resultado.matches.length > 0 
        ? resultado.matches.map((match, idx) => 
            `Match ${idx + 1}: "${match.text}" en posición ${match.index}`
          ).join('\n')
        : 'No se encontraron coincidencias';

      // Mostrar desglose
      let desglose = `Expresión: /${regexStr}/${flags}\n`;
      desglose += `Texto analizado: "${testText}"\n`;
      desglose += `Coincidencias encontradas: ${resultado.matches.length}\n\n`;
      
      if (resultado.matches.length > 0) {
        resultado.matches.forEach((match, idx) => {
          desglose += `Coincidencia ${idx + 1}:\n`;
          desglose += `  Texto: "${match.text}"\n`;
          desglose += `  Posición: ${match.index}\n`;
          if (match.groups.length > 0) {
            desglose += `  Grupos: ${match.groups.map((g, i) => `Grupo ${i + 1}: "${g}"`).join(', ')}\n`;
          }
          desglose += '\n';
        });
      }
      
      desgloseBox.textContent = desglose;
      
      highlightedText.innerHTML = getHighlightedText(testText, resultado.matches) || 
                                 escapeHtml(testText) || 
                                 'Ingresa texto para ver el resaltado...';

      historial.unshift({
        regex: regexStr,
        flags: flags,
        testText: testText,
        matches: resultado.matches.length,
        fecha: new Date().toLocaleString(),
      });

      saveHistorial();
      renderHistorial();
    } else {
      resultadoBox.textContent = `Error: ${resultado.error}`;
      desgloseBox.textContent = 'La expresión regular contiene errores de sintaxis';
      matchesCount.textContent = '0';
      isValidIndicator.className = 'invalid';
      isValidIndicator.textContent = 'Inválida';
      highlightedText.innerHTML = escapeHtml(testText);
    }
  }

  function limpiarCampos() {
    regexInput.value = '';
    testTextInput.value = '';
    resultadoBox.textContent = '';
    desgloseBox.textContent = '';
    matchesCount.textContent = '0';
    isValidIndicator.className = '';
    isValidIndicator.textContent = '-';
    highlightedText.innerHTML = 'Ingresa texto para ver el resaltado...';
    
    flagsContainer.querySelectorAll('input').forEach(cb => {
      cb.checked = cb.value === 'g';
    });
  }

  function renderHistorial() {
    historialContainer.innerHTML = historial.length
      ? historial
          .map(
            (item) => `
          <li class="hist-item">
            <span class="fecha">${item.fecha}</span>
            <p><strong>/${item.regex}/${item.flags}</strong></p>
            <p>Texto: "${item.testText.substring(0, 50)}${item.testText.length > 50 ? '...' : ''}"</p>
            <p>Coincidencias: ${item.matches}</p>
          </li>`
          )
          .join('')
      : '<p class="vacio">No hay pruebas en el historial.</p>';
  }

  function saveHistorial() {
    localStorage.setItem('historialRegex', JSON.stringify(historial));
  }

  function loadHistorial() {
    return JSON.parse(localStorage.getItem('historialRegex') || '[]');
  }

  btnProbar.addEventListener('click', probarRegex);
  btnLimpiar.addEventListener('click', limpiarCampos);

  // Probar automáticamente al cambiar inputs
  regexInput.addEventListener('input', probarRegex);
  testTextInput.addEventListener('input', probarRegex);
  flagsContainer.addEventListener('change', probarRegex);
}

function template() {
  return `
  <div class="container">
    <h1 class="titulo"> Tester de Expresiones Regulares</h1>
    
    <div class="calc-box">
      <label for="regexInput">Expresión Regular:</label>
      <input type="text" id="regexInput" placeholder="Ejemplo: ^[a-z]+$ o \d{3}-\d{3}" />
      
      <label>Banderas:</label>
      <div id="flagsContainer" class="flags-container"></div>

      <label for="testText">Texto de Prueba:</label>
      <textarea id="testText" placeholder="Ingresa el texto que quieres probar con la expresión regular..." rows="4"></textarea>

      <div class="stats">
        <div class="stat">
          <span class="stat-label">Coincidencias:</span>
          <span id="matchesCount" class="stat-value">0</span>
        </div>
        <div class="stat">
          <span class="stat-label">Expresión:</span>
          <span id="isValidIndicator" class="stat-value">-</span>
        </div>
      </div>

      <div class="botones">
        <button id="btnProbar" class="btn verde"> Probar Expresión</button>
        <button id="btnLimpiar" class="btn rojo"> Limpiar Todo</button>
      </div>

      <div class="resultado">
        <h3>Resultados:</h3>
        <pre id="resultadoText"></pre>
      </div>

      <div class="desglose">
        <h3>Detalles:</h3>
        <pre id="desgloseText"></pre>
      </div>

      <div class="text-preview">
        <h3>Texto Resaltado:</h3>
        <div id="highlightedText" class="highlighted-text">Ingresa texto para ver el resaltado...</div>
      </div>
    </div>

    <div class="historial">
      <h2>Historial de Pruebas</h2>
      <ul id="historialList"></ul>
    </div>
  </div>
  `;
}